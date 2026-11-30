
import { supabase } from './supabase-client.js';

document.addEventListener('DOMContentLoaded', initWelcomeGreeting);

async function initWelcomeGreeting() {
    const welcomeSection = document.getElementById('personalWelcome');
    const welcomeTitle = document.getElementById('welcomeTitle');
    const welcomeMessage = document.getElementById('welcomeMessage');
    const welcomeDate = document.getElementById('welcomeDate');

    if (!welcomeSection || !welcomeTitle || !welcomeMessage) return;

    try {
        const { data: { user }, error: authError } =
            await supabase.auth.getUser();

        if (authError || !user) return;

        // Get the actual name entered on the website
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .maybeSingle();

        if (profileError) {
            console.error('Profile name error:', profileError);
        }

        const fullName =
            profile?.full_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.user_metadata?.given_name ||
            'there';

        const hour = new Date().getHours();

        let greeting;

        if (hour >= 5 && hour < 12) {
            greeting = 'Good Morning';
        } else if (hour >= 12 && hour < 17) {
            greeting = 'Good Afternoon';
        } else {
            greeting = 'Good Evening';
        }

        welcomeTitle.textContent = `${greeting}, ${fullName}! 👋`;

        welcomeMessage.textContent =
            'Welcome back to AM Digital Studio. Ready to create something amazing?';

        if (welcomeDate) {
            welcomeDate.textContent = new Date().toLocaleDateString(
                'en-US',
                {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                }
            );
        }

        welcomeSection.hidden = false;

    } catch (error) {
        console.error('Welcome greeting error:', error);
    }
}
