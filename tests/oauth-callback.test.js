import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import axios from 'axios';

// Exercise the installed SDK and Axios interceptors with in-memory transports.
// Supply Vite's public build settings without reading environment files.
const env = {
    VITE_API_URL: 'https://api.example.invalid',
    VITE_SUPABASE_URL: 'https://project.example.invalid',
    VITE_SUPABASE_ANON_KEY: 'synthetic-public-key',
};
const hooks = registerHooks({
    load(url, context, next) {
        const result = next(url, context);
        if (!url.endsWith('/utils/axiosClient.js') && !url.endsWith('/utils/supabaseClient.js')) return result;
        return { ...result, source: String(result.source).replaceAll('import.meta.env', JSON.stringify(env)) };
    },
});

const tab = new Map();
const authCalls = [];
const apiCalls = [];
const storage = new Map();
let rejectExchange;
const originalFetch = globalThis.fetch;
const originalAdapter = axios.defaults.adapter;
globalThis.sessionStorage = {
    setItem: (key, value) => tab.set(key, value),
    getItem: key => tab.get(key) ?? null,
    removeItem: key => tab.delete(key),
};
globalThis.fetch = async (input, options) => {
    authCalls.push({ url: input, body: JSON.parse(options.body) });
    return Response.json({
        access_token: 'synthetic-supabase-access', refresh_token: 'synthetic-supabase-refresh',
        expires_in: 3600, token_type: 'bearer', user: { id: 'supabase-id' },
    });
};
axios.defaults.adapter = async config => {
    apiCalls.push(config);
    if (rejectExchange) throw new axios.AxiosError('Rejected', null, config, null, { status: 401 });
    return { data: { success: true, token: 'fixture-app', user: { id: 'local-id' } }, status: 200, config };
};
const { supabase, exchangeCallback } = await import('../src/utils/supabaseClient.js');
const { default: axiosClient } = await import('../src/utils/axiosClient.js');
hooks.deregister();

beforeEach(() => {
    authCalls.length = apiCalls.length = 0;
    tab.clear();
    storage.clear();
    storage.set('token', 'old-app-session');
    tab.set('token','tab-only-session');
    rejectExchange = false;
    globalThis.localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key),
    };
    globalThis.window = {
        location: { search: '?code=one-time-code', pathname: '/auth/callback' },
        history: { replaceState(state, title, path) {
            assert.equal(path, '/auth/callback');
            window.location.search = '';
        } },
    };
});
after(() => {
    globalThis.fetch = originalFetch;
    axios.defaults.adapter = originalAdapter;
    delete globalThis.sessionStorage;
    delete globalThis.localStorage;
    delete globalThis.window;
});

async function startSignIn() {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google', options: { skipBrowserRedirect: true },
    });
    assert.equal(error, null);
    const params = new URL(data.url).searchParams;
    assert.ok(params.has('code_challenge'));
    assert.ok(!params.has('access_token'));
    assert.deepEqual([...tab.keys()], ['token','elmasry-social-code-verifier']);
}

test('PKCE callback consumes its code once and exchanges only a Supabase bearer', async () => {
    await startSignIn();
    const [login, duplicate] = await Promise.all([exchangeCallback(), exchangeCallback()]);
    assert.equal(login?.user.id, 'local-id');
    assert.equal(duplicate, null);
    assert.equal(authCalls.length, 1);
    assert.equal(authCalls[0].url, env.VITE_SUPABASE_URL + '/auth/v1/token?grant_type=pkce');
    assert.equal(authCalls[0].body.auth_code, 'one-time-code');
    assert.ok(authCalls[0].body.code_verifier);
    assert.equal(apiCalls.length, 1);
    const [request] = apiCalls;
    assert.equal(request.url, '/api/users/oauth-login');
    assert.equal(request.method, 'post');
    assert.ok(request.headers.Authorization === 'Bearer synthetic-supabase-access');
    assert.equal(request.data, null);
    assert.equal(request.withCredentials, true);
    assert.deepEqual([...tab.entries()],[['token','tab-only-session']]);
    assert.deepEqual([...storage.keys()], ['token']);
    assert.ok(storage.get('token') === 'old-app-session');
});

test('401 cannot refresh, replay, clear a prior session or redirect via the Axios interceptor', async () => {
    await startSignIn();
    rejectExchange = true;
    await assert.rejects(exchangeCallback(), error => error.response?.status === 401);
    assert.equal(apiCalls.length, 1);
    assert.equal(window.location.href, undefined);
    assert.deepEqual([...tab.entries()],[['token','tab-only-session']]);
    assert.ok(storage.get('token') === 'old-app-session');
});

test('bare, ambiguous, denied and missing-verifier callbacks do not reuse an existing session', async () => {
    for (const search of ['', '?code=a&code=b', '?error=denied&code=a', '?code=without-verifier']) {
        window.location.search = search;
        assert.equal(await exchangeCallback(), null);
    }
    assert.equal(apiCalls.length, 0);
    assert.equal(authCalls.length, 0);
});

test('ordinary storefront calls still send the application JWT', async () => {
    await axiosClient.get('/api/users/profile');
    assert.equal(apiCalls.length, 1);
    assert.ok(apiCalls[0].headers.Authorization === 'Bearer tab-only-session');
});
