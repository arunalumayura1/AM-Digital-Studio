
import { supabase } from './supabase-client.js';

document.addEventListener('DOMContentLoaded', initWelcomeGreeting);

async function initWelcomeGreeting() {
    const welcomeSection = document.getElementById('personalWelcome');
    const welcomeTitle = document.getElementById('welcomeTitle');
    const welcomeMessage = document.getElementById('welcomeMessage');
    const welcomeDate = document.getElementById('welcomeDate');

    if (!welcomeSection || !welcomeTitle || !welcomeMessage) return;

    try {
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) return;

        const metadata = user.user_metadata || {};

        const fullName =
            metadata.full_name ||
            metadata.name ||
            metadata.given_name ||
            user.email?.split('@')[0] ||
            'there';

        const firstName = fullName.trim().split(/\s+/)[0];

        const hour = new Date().getHours();

        let greeting;

        if (hour >= 5 && hour < 12) {
            greeting = 'Good Morning';
        } else if (hour >= 12 && hour < 17) {
            greeting = 'Good Afternoon';
        } else {
            greeting = 'Good Evening';
        }

        const today = new Date();

        const formattedDate = today.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric'
        });

        welcomeTitle.textContent = `${greeting}, ${firstName}! 👋`;

        welcomeMessage.textContent =
            'Welcome back to AM Digital Studio. Ready to create something amazing?';

        if (welcomeDate) {
            welcomeDate.textContent = formattedDate;
        }

        welcomeSection.hidden = false;

    } catch (error) {
        console.error('Welcome greeting error:', error);
    }
}
