
import { supabase, showMessage } from './supabase-client.js';

const form = document.getElementById('mfaVerifyForm');
const notice = document.getElementById('mfaNotice');
const codeInput = document.getElementById('mfaCode');
const button = document.getElementById('verifyMfaButton');

let factorId = null;
let ready = false;

async function initializeVerification() {
    try {
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            location.href = 'login.html';
            return;
        }

        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        if (levelData.currentLevel === 'aal2') {
            location.href = 'home.html';
            return;
        }

        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactors = (factorsData?.totp || [])
            .filter(factor => factor.status === 'verified');

        if (verifiedFactors.length === 0) {
            location.href = 'mfa-setup.html';
            return;
        }

        const requestedFactorId =
            new URLSearchParams(location.search).get('factorId');

        const selectedFactor = verifiedFactors.find(
            factor => factor.id === requestedFactorId
        );

        factorId = selectedFactor
            ? selectedFactor.id
            : verifiedFactors[0].id;

        const recoverLink =
            document.getElementById('recoverMfaLink');

        if (recoverLink) {
            recoverLink.href =
                `mfa-recovery.html?factorId=${encodeURIComponent(factorId)}&returnTo=home`;
        }

        ready = true;
        codeInput.focus();

    } catch (error) {
        showMessage(notice, error.message, 'error');
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!ready || !factorId) {
        showMessage(
            notice,
            'Verification is not ready. Please refresh the page.',
            'error'
        );
        return;
    }

    const code = codeInput.value.trim();

    if (!/^\d{6}$/.test(code)) {
        showMessage(
            notice,
            'Please enter a valid 6-digit code.',
            'error'
        );
        codeInput.focus();
        return;
    }

    button.disabled = true;
    button.textContent = 'Verifying...';

    try {
        const { data: challengeData, error: challengeError } =
            await supabase.auth.mfa.challenge({ factorId });

        if (challengeError) throw challengeError;

        const { error: verifyError } =
            await supabase.auth.mfa.verify({
                factorId,
                challengeId: challengeData.id,
                code
            });

        if (verifyError) throw verifyError;

        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        if (levelData.currentLevel !== 'aal2') {
            throw new Error(
                'Two-factor verification was not completed. Please try again.'
            );
        }

        showMessage(
            notice,
            'Identity verified successfully. Opening your account...',
            'success'
        );

        button.textContent = 'Verified';

        setTimeout(() => {
            location.href = 'home.html';
        }, 800);

    } catch (error) {
        showMessage(notice, error.message, 'error');

        codeInput.value = '';
        button.disabled = false;
        button.textContent = 'Verify & Continue';
        codeInput.focus();
    }
});

initializeVerification();
