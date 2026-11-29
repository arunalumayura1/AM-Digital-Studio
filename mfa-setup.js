
import { supabase, showMessage } from './supabase-client.js';

const notice = document.getElementById('mfaNotice');
const loading = document.getElementById('mfaLoading');
const content = document.getElementById('mfaContent');
const qrImage = document.getElementById('mfaQrCode');
const secretText = document.getElementById('mfaSecret');
const codeInput = document.getElementById('mfaCode');
const verifyButton = document.getElementById('verifyMfaButton');

let factorId = null;

// Prepare MFA enrollment
async function initializeMFA() {
    try {
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            location.href = 'login.html';
            return;
        }

        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactor = (factorsData?.totp || [])
            .find(factor => factor.status === 'verified');

        if (verifiedFactor) {
            location.href =
                `mfa-verify.html?factorId=${encodeURIComponent(verifiedFactor.id)}`;
            return;
        }

        // Remove an unfinished previous setup, if one exists.
        const unverifiedFactors = (factorsData?.all || [])
            .filter(factor =>
                factor.factor_type === 'totp' &&
                factor.status === 'unverified'
            );

        for (const factor of unverifiedFactors) {
            const { error } = await supabase.auth.mfa.unenroll({
                factorId: factor.id
            });

            if (error) throw error;
        }

        // Create a new authenticator factor.
        const { data, error } = await supabase.auth.mfa.enroll({
            factorType: 'totp',
            friendlyName: 'AM Digital Studio Authenticator'
        });

        if (error) throw error;

        factorId = data.id;

        qrImage.src = data.totp.qr_code;
        secretText.textContent = data.totp.secret;

        loading.hidden = true;
        content.hidden = false;

    } catch (error) {
        loading.hidden = true;
        showMessage(notice, error.message, 'error');
    }
}

// Verify authenticator code and enable MFA
verifyButton.addEventListener('click', async () => {
    const code = codeInput.value.trim();

    if (!/^\d{6}$/.test(code)) {
        showMessage(
            notice,
            'Please enter a valid 6-digit authenticator code.',
            'error'
        );
        codeInput.focus();
        return;
    }

    if (!factorId) {
        showMessage(
            notice,
            'Authenticator setup is not ready. Please refresh the page.',
            'error'
        );
        return;
    }

    verifyButton.disabled = true;
    verifyButton.textContent = 'Verifying...';

    try {
        const { data: challengeData, error: challengeError } =
            await supabase.auth.mfa.challenge({
                factorId
            });

        if (challengeError) throw challengeError;

        const { error: verifyError } =
            await supabase.auth.mfa.verify({
                factorId,
                challengeId: challengeData.id,
                code
            });

        if (verifyError) throw verifyError;

        showMessage(
            notice,
            'Two-factor authentication enabled successfully!',
            'success'
        );

        verifyButton.textContent = '2FA Enabled';

        setTimeout(() => {
            location.href = 'home.html';
        }, 1200);

    } catch (error) {
        showMessage(notice, error.message, 'error');
        verifyButton.disabled = false;
        verifyButton.textContent = 'Verify & Enable 2FA';
        codeInput.value = '';
        codeInput.focus();
    }
});

initializeMFA();
