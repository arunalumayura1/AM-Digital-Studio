
import { supabase, showMessage } from './supabase-client.js';

const form = document.getElementById('signupForm');
const notice = document.getElementById('signupNotice');
const button = document.getElementById('signupButton');

const googleButton = document.getElementById('googleSignupButton');
const linkedinButton = document.getElementById('linkedinSignupButton');

// Google Sign Up
if (googleButton) {
    googleButton.addEventListener('click', async () => {
        googleButton.disabled = true;
        googleButton.querySelector('span').textContent =
            'Connecting to Google...';

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/my-orders.html`
                }
            });

            if (error) throw error;

        } catch (error) {
            showMessage(notice, error.message, 'error');
            googleButton.disabled = false;
            googleButton.querySelector('span').textContent =
                'Continue with Google';
        }
    });
}

// LinkedIn Sign Up
if (linkedinButton) {
    linkedinButton.addEventListener('click', async () => {
        linkedinButton.disabled = true;
        linkedinButton.querySelector('span').textContent =
            'Connecting to LinkedIn...';

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'linkedin_oidc',
                options: {
                    scopes: 'openid profile email',
                    redirectTo: `${window.location.origin}/my-orders.html`
                }
            });

            if (error) throw error;

        } catch (error) {
            showMessage(notice, error.message, 'error');
            linkedinButton.disabled = false;
            linkedinButton.querySelector('span').textContent =
                'Continue with LinkedIn';
        }
    });
}

// Email and Password Sign Up
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (password !== confirm) {
        showMessage(notice, 'Passwords do not match.', 'error');
        return;
    }

    button.disabled = true;
    button.textContent = 'Creating account…';

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: fullName }
            }
        });

        if (error) throw error;

        if (data.session) {
            showMessage(
                notice,
                'Account created successfully. Opening your orders…',
                'success'
            );

            setTimeout(() => {
                location.href = 'my-orders.html';
            }, 800);

        } else {
            showMessage(
                notice,
                'Account created. Check your email for the confirmation link, then sign in.',
                'success'
            );

            button.disabled = false;
            button.textContent = 'Create Account';
        }

    } catch (error) {
        showMessage(notice, error.message, 'error');
        button.disabled = false;
        button.textContent = 'Create Account';
    }
});
