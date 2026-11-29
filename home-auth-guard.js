
import { supabase } from './supabase-client.js';

async function protectHomePage() {
    try {
        // Check whether the customer is signed in.
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            location.replace('login.html');
            return;
        }

        // Check the current authentication assurance level.
        const { data: levelData, error: levelError } =
            await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        // AAL2 means the second factor has been verified.
        if (levelData.currentLevel === 'aal2') {
            document.documentElement.dataset.authVerified = 'true';
            return;
        }

        // Check whether the user has an enrolled authenticator.
        const { data: factorsData, error: factorsError } =
            await supabase.auth.mfa.listFactors();

        if (factorsError) throw factorsError;

        const verifiedFactors = (factorsData?.totp || [])
            .filter(factor => factor.status === 'verified');

        if (verifiedFactors.length > 0) {
            const factorId = verifiedFactors[0].id;

            location.replace(
                `mfa-verify.html?factorId=${encodeURIComponent(factorId)}`
            );
            return;
        }

        // No authenticator enrolled yet.
        location.replace('mfa-setup.html');

    } catch (error) {
        console.error('Home page security check failed:', error);

        // Fail closed: do not leave the protected page accessible.
        await supabase.auth.signOut();
        location.replace('login.html');
    }
}

protectHomePage();
