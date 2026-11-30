
import { supabase } from './supabase-client.js';

const notice = document.getElementById('recoveryNotice');
const loading = document.getElementById('recoveryLoading');
const content = document.getElementById('recoveryContent');
const codeInput = document.getElementById('recoveryCode');
const button = document.getElementById('confirmRecoveryButton');

const params = new URLSearchParams(window.location.search);
const oldFactorId = params.get('factorId');

let sessionId = null;
let recoveryToken = null;
let stage = 'requesting';
let busy = false;

function showNotice(message, type = 'info') {
    if (!notice) return;

    notice.textContent = message;
    notice.className = `notice ${type}`;
    notice.hidden = false;
}

function setBusy(value) {
    busy = value;
    button.disabled = value;
}

function showOtpForm() {
    loading.hidden = true;
    content.hidden = false;

    // The existing input is now used for the email OTP.
    codeInput.value = '';
    codeInput.type = 'text';
    codeInput.inputMode = 'numeric';
    codeInput.autocomplete = 'one-time-code';
    codeInput.maxLength = 6;
    codeInput.placeholder = 'Enter 6-digit email code';

    button.textContent = 'Verify Email Code';

    showNotice(
        'A 6-digit recovery code has been sent to your registered email.',
        'success'
    );

    codeInput.focus();
}

async function callRecoveryFunction(payload) {
    const { data, error } = await supabase.functions.invoke(
        'mfa-account-recovery',
        { body: payload }
    );

    if (error) {
        let message = error.message || 'Recovery request failed.';

        // Try to read the actual Edge Function error response.
        if (error.context && typeof error.context.json === 'function') {
            try {
                const details = await error.context.json();
                if (details?.error) message = details.error;
            } catch {
                // Keep the original error message.
            }
        }

        throw new Error(message);
    }

    if (!data) {
        throw new Error('No response received from recovery service.');
    }

    if (data.error) {
        throw new Error(data.error);
    }

    return data;
}

async function initializeRecovery() {
    try {
        loading.hidden = false;
        content.hidden = true;

        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData?.user) {
            throw new Error(
                'Your session has expired. Please sign in again.'
            );
        }

        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactors = (factorsData?.totp || [])
            .filter(factor => factor.status === 'verified');

        if (verifiedFactors.length === 0) {
            throw new Error(
                'No verified authenticator was found on this account.'
            );
        }

        let selectedFactor = null;

        if (oldFactorId) {
            selectedFactor = verifiedFactors.find(
                factor => factor.id === oldFactorId
            );
        } else if (verifiedFactors.length === 1) {
            selectedFactor = verifiedFactors[0];
        }

        if (!selectedFactor) {
            throw new Error(
                'Could not identify the old authenticator. Please restart recovery.'
            );
        }

        showNotice('Sending your recovery code...', 'info');

        const result = await callRecoveryFunction({
            action: 'request_otp',
            factor_id: selectedFactor.id
        });

        if (!result.success || !result.session_id) {
            throw new Error(
                result.message || 'Could not send the recovery code.'
            );
        }

        sessionId = result.session_id;
        stage = 'verify';

        showOtpForm();

    } catch (error) {
        loading.hidden = true;
        content.hidden = true;
        showNotice(error.message, 'error');
    }
}

async function handleRecovery() {
    if (busy) return;

    if (stage !== 'verify' || !sessionId) {
        showNotice(
            'Recovery is not ready. Refresh the page and try again.',
            'error'
        );
        return;
    }

    const otp = codeInput.value.trim();

    if (!/^\d{6}$/.test(otp)) {
        showNotice(
            'Enter the 6-digit code sent to your email.',
            'error'
        );
        codeInput.focus();
        return;
    }

    setBusy(true);
    button.textContent = 'Verifying code...';

    try {
        // STEP 1: Verify email OTP.
        const verification = await callRecoveryFunction({
            action: 'verify_otp',
            session_id: sessionId,
            otp
        });

        if (!verification.success || !verification.recovery_token) {
            throw new Error(
                verification.message || 'Email verification failed.'
            );
        }

        recoveryToken = verification.recovery_token;

        showNotice(
            'Email verified. Removing your old authenticator...',
            'info'
        );

        button.textContent = 'Completing recovery...';

        // STEP 2: Complete recovery and remove the old factor.
        const completion = await callRecoveryFunction({
            action: 'complete_recovery',
            session_id: sessionId,
            recovery_token: recoveryToken
        });

        if (!completion.success) {
            throw new Error(
                completion.message || 'Could not complete account recovery.'
            );
        }

        stage = 'complete';
        codeInput.disabled = true;

        button.disabled = true;
        button.textContent = 'Recovery Complete';

        showNotice(
            'Your old authenticator has been removed. All sessions may be signed out. Please sign in again and set up a new authenticator.',
            'success'
        );

        // Return to the website. The user must sign in again.
        setTimeout(() => {
            window.location.replace('index.html');
        }, 4000);

    } catch (error) {
        showNotice(error.message, 'error');

        codeInput.value = '';
        codeInput.focus();

        button.textContent = 'Verify Email Code';
        setBusy(false);
    }
}

button.addEventListener('click', handleRecovery);

codeInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        handleRecovery();
    }
});

initializeRecovery();
