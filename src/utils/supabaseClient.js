import { createClient } from '@supabase/supabase-js';
import { exchangeOAuthToken } from './axiosClient.js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = !supabaseUrl || !supabaseAnonKey ? null : createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
        autoRefreshToken: false,
        // Only the one-time PKCE verifier needs to survive the redirect in this tab.
        // Never save a Supabase access or refresh token to browser storage.
        storageKey: 'elmasry-social',
        storage: {
            getItem: key => key.endsWith('-code-verifier') ? sessionStorage.getItem(key) : null,
            setItem(key, value) {
                if (key.endsWith('-code-verifier')) sessionStorage.setItem(key, value);
            },
            removeItem(key) {
                if (key.endsWith('-code-verifier')) sessionStorage.removeItem(key);
            },
        },
    },
});

export async function exchangeCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (!supabase || !code || params.has('error') || params.getAll('code').length !== 1) return null;

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data?.session?.access_token) return null;
    const { data: login } = await exchangeOAuthToken(data.session.access_token);
    return login?.success && login.token && login.user?.id ? login : null;
}
