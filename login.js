
import { supabase, showMessage } from './supabase-client.js';

const form = document.getElementById('loginForm');
const notice = document.getElementById('loginNotice');
const button = document.getElementById('loginButton');

const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const forgotLink = document.getElementById('forgotPasswordLink');

// NORMAL LOGIN + MFA CHECK
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    button.disabled = true;
    button.textContent = 'Signing in…';

    try {
        const { error: loginError } =
            await supabase.auth.signInWithPassword({
                email: emailInput.value.trim(),
                password: passwordInput.value
            });

        if (loginError) throw loginError;

        // Check enrolled MFA factors
        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactors = (factorsData?.totp || [])
            .filter(factor => factor.status === 'verified');

        // No verified authenticator yet: go to setup
        if (verifiedFactors.length === 0) {
            location.href = 'mfa-setup.html';
            return;
        }

        // Authenticator already enrolled: request 6-digit code
        const factorId = verifiedFactors[0].id;

        location.href =
            `mfa-verify.html?factorId=${encodeURIComponent(factorId)}`;

    } catch (error) {
        showMessage(notice, error.message, 'error');
        button.disabled = false;
        button.textContent = 'Sign In';
    }
});


// FORGOT PASSWORD
forgotLink.addEventListener('click', async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();

    if (!email || !emailInput.validity.valid) {
        showMessage(
            notice,
            'Please enter your valid email address first.',
            'error'
        );

        emailInput.focus();
        return;
    }

    forgotLink.style.pointerEvents = 'none';
    forgotLink.textContent = 'Sending reset email…';

    try {
        const { error } = await supabase.auth.resetPasswordForEmail(
            email,
            {
                redirectTo:
                    'https://www.amdigitalstudio.site/reset-password.html'
            }
        );

        if (error) throw error;

        showMessage(
            notice,
            'Password reset link sent! Please check your email inbox.',
            'success'
        );

    } catch (error) {
        showMessage(notice, error.message, 'error');

    } finally {
        forgotLink.textContent = 'Forgot Password?';
        forgotLink.style.pointerEvents = 'auto';
    }
});
