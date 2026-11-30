
import { supabase } from './supabase-client.js';

const notice = document.getElementById('resetNotice');
const form = document.getElementById('resetPasswordForm');

let recoverySession = null;
let verifiedFactorId = null;
let initializing = false;

function showNotice(message, type = 'info') {
    notice.textContent = message;
    notice.className = `notice ${type}`;
    notice.hidden = false;
}

// Create MFA verification interface
function createMFAInterface(factor) {
    let panel = document.getElementById('resetMfaPanel');

    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'resetMfaPanel';

        panel.style.cssText = `
            margin: 20px 0;
            padding: 20px;
            background: #f0f6ff;
            border: 1px solid #d8e7ff;
            border-radius: 16px;
        `;

        panel.innerHTML = `
            <h3 style="margin-top:0">Authenticator Verification</h3>

            <p>
                Open your authenticator app and enter your
                6-digit verification code.
            </p>

            <input
                id="resetMfaCode"
                type="text"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
                placeholder="000000"
                style="
                    width:100%;
                    padding:14px;
                    box-sizing:border-box;
                    border:1px solid #d5deeb;
                    border-radius:10px;
                    font-size:20px;
                    letter-spacing:6px;
                    text-align:center;
                "
            >

            <button
                id="recoverResetMfa"
                type="button"
                style="
                    width:100%;
                    margin-top:10px;
                    padding:12px;
                    background:transparent;
                    color:#1677ff;
                    border:1px solid #1677ff;
                    border-radius:10px;
                    font-weight:600;
                    cursor:pointer;
                "
            >
                Can't access it? Set up a new authenticator
            </button>

            <button
                id="verifyResetMfa"
                type="button"
                style="
                    width:100%;
                    margin-top:12px;
                    padding:14px;
                    background:#1677ff;
                    color:white;
                    border:0;
                    border-radius:10px;
                    font-weight:600;
                    cursor:pointer;
                "
            >
                Verify Code
            </button>
        `;

        form.parentNode.insertBefore(panel, form);
    }

    panel.hidden = false;
    form.hidden = true;

    const codeInput = panel.querySelector('#resetMfaCode');
    const verifyButton = panel.querySelector('#verifyResetMfa');
    const recoverButton = panel.querySelector('#recoverResetMfa');

    recoverButton.onclick = () => {
        const params = new URLSearchParams({
            factorId: factor.id,
            returnTo: 'reset-password'
        });

        window.location.href =
            `mfa-recovery.html?${params.toString()}`;
    };

    verifyButton.onclick = async () => {
        const code = codeInput.value.trim();

        if (!/^\d{6}$/.test(code)) {
            showNotice('Please enter a valid 6-digit code.', 'error');
            return;
        }

        verifyButton.disabled = true;
        verifyButton.textContent = 'Verifying...';

        try {
            const { error } =
                await supabase.auth.mfa.challengeAndVerify({
                    factorId: factor.id,
                    code
                });

            if (error) throw error;

            const { data: levelData, error: levelError } =
                await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

            if (levelError) throw levelError;

            if (levelData.currentLevel !== 'aal2') {
                throw new Error(
                    'MFA verification did not reach the required security level. Please try again.'
                );
            }

            verifiedFactorId = factor.id;

            panel.hidden = true;
            form.hidden = false;

            showNotice(
                'Authenticator verified successfully! You can now reset your password.',
                'success'
            );

        } catch (error) {
            showNotice(error.message, 'error');
            codeInput.value = '';
            codeInput.focus();

        } finally {
            verifyButton.disabled = false;
            verifyButton.textContent = 'Verify Code';
        }
    };
}

// Check recovery session and MFA level
async function initialize() {
    if (initializing) return;
    initializing = true;

    form.hidden = true;

    try {
        const { data, error } =
            await supabase.auth.getSession();

        if (error) throw error;

        recoverySession = data.session;

        if (!recoverySession) {
            showNotice(
                'Invalid or expired reset link. Please request a new password reset email.',
                'error'
            );
            return;
        }

        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        if (levelData.currentLevel === 'aal2') {
            form.hidden = false;

            showNotice(
                'Recovery link verified. Enter your new password.',
                'success'
            );

            return;
        }

        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const factor = (factorsData?.totp || [])
            .find(item => item.status === 'verified');

        if (!factor) {
            showNotice(
                'No verified authenticator was found. Please contact AM Digital Studio support.',
                'error'
            );
            return;
        }

        createMFAInterface(factor);

        showNotice(
            'Please verify your authenticator before resetting your password.',
            'info'
        );

    } catch (error) {
        showNotice(error.message, 'error');

    } finally {
        initializing = false;
    }
}

// Listen for password recovery event
supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && session) {
        recoverySession = session;
        initialize();
    }
});

await initialize();

// Update password
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!recoverySession) {
        showNotice(
            'Your reset session is invalid. Please request a new reset email.',
            'error'
        );
        return;
    }

    const newPassword =
        document.getElementById('newPassword').value;

    const confirmPassword =
        document.getElementById('confirmPassword').value;

    if (newPassword.length < 8) {
        showNotice(
            'Password must contain at least 8 characters.',
            'error'
        );
        return;
    }

    if (newPassword !== confirmPassword) {
        showNotice('Passwords do not match.', 'error');
        return;
    }

    const button = form.querySelector('button[type="submit"]');

    button.disabled = true;
    button.textContent = 'Updating...';

    try {
        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        if (levelData.currentLevel !== 'aal2') {
            throw new Error(
                'Please complete authenticator verification first.'
            );
        }

        const { error } = await supabase.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;

        form.reset();
        form.hidden = true;

        showNotice(
            'Your password has been changed successfully! Redirecting to login...',
            'success'
        );

        await supabase.auth.signOut();

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2500);

    } catch (error) {
        showNotice(error.message, 'error');

    } finally {
        button.disabled = false;
        button.textContent = 'Update Password';
    }
});
