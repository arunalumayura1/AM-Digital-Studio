
import { supabase } from './supabase-client.js';

const notice = document.getElementById('recoveryNotice');
const loading = document.getElementById('recoveryLoading');
const content = document.getElementById('recoveryContent');
const qr = document.getElementById('recoveryQr');
const secret = document.getElementById('recoverySecret');
const codeInput = document.getElementById('recoveryCode');
const button = document.getElementById('confirmRecoveryButton');

const params = new URLSearchParams(window.location.search);
const oldFactorId = params.get('factorId');
const requestedReturn = params.get('returnTo');

const returnTo = requestedReturn === 'reset-password'
    ? 'reset-password.html'
    : 'home.html';

let userId = null;
let newFactorId = null;
let initialized = false;

function showNotice(message, type = 'info') {
    notice.textContent = message;
    notice.className = `notice ${type}`;
    notice.hidden = false;
}

async function initializeRecovery() {
    if (initialized) return;
    initialized = true;

    try {
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData?.user) {
            throw new Error(
                'Your session has expired. Please sign in again.'
            );
        }

        userId = userData.user.id;

        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactors = (factorsData?.totp || [])
            .filter(factor => factor.status === 'verified');

        const oldFactor = verifiedFactors.find(
            factor => factor.id === oldFactorId
        );

        if (!oldFactor) {
            throw new Error(
                'The original authenticator could not be confirmed.'
            );
        }

        // Keep old factor until new one is verified.
        const { data: enrollData, error: enrollError } =
            await supabase.auth.mfa.enroll({
                factorType: 'totp',
                friendlyName:
                    `AM Digital Studio Replacement ${new Date()
                    .toISOString().slice(0, 10)}`
            });

        if (enrollError) throw enrollError;

        newFactorId = enrollData.id;

        qr.src = enrollData.totp.qr_code;
        secret.textContent = enrollData.totp.secret;

        loading.hidden = true;
        content.hidden = false;

        codeInput.focus();

    } catch (error) {
        loading.hidden = true;
        showNotice(error.message, 'error');
    }
}

button.addEventListener('click', async () => {
    const code = codeInput.value.trim();

    if (!/^\d{6}$/.test(code)) {
        showNotice(
            'Enter the current 6-digit code from your NEW authenticator app.',
            'error'
        );
        codeInput.focus();
        return;
    }

    if (!newFactorId || !oldFactorId || !userId) {
        showNotice(
            'Authenticator recovery is not ready. Refresh and try again.',
            'error'
        );
        return;
    }

    button.disabled = true;
    button.textContent = 'Verifying new authenticator...';

    try {
        const { data: challengeData, error: challengeError } =
            await supabase.auth.mfa.challenge({
                factorId: newFactorId
            });

        if (challengeError) throw challengeError;

        const { error: verifyError } =
            await supabase.auth.mfa.verify({
                factorId: newFactorId,
                challengeId: challengeData.id,
                code
            });

        if (verifyError) throw verifyError;

        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        if (levelData.currentLevel !== 'aal2') {
            throw new Error(
                'The new authenticator was not fully verified.'
            );
        }

        // Remove old factor only after new factor is verified.
        const { error: removeError } =
            await supabase.auth.mfa.unenroll({
                factorId: oldFactorId
            });

        if (removeError) {
            showNotice(
                'New authenticator is verified, but the old one could not be removed. ' +
                removeError.message,
                'error'
            );

            button.textContent = 'New Authenticator Verified';
            return;
        }

        showNotice(
            'Authenticator recovered successfully.',
            'success'
        );

        button.textContent = 'Recovery Complete';

        setTimeout(() => {
            window.location.href = returnTo;
        }, 1200);

    } catch (error) {
        showNotice(error.message, 'error');

        codeInput.value = '';
        codeInput.focus();

        button.disabled = false;
        button.textContent = 'Verify New Authenticator';
    }
});

initializeRecovery();
