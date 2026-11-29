/**
 * E2E test for the plugin OAuth2 flow.
 *
 * Boots a scheduler-free express instance (lobsterScheduler NOT started, so
 * it cannot touch live chat data), runs the full flow against the real DB,
 * then cleans up: the disposable test user row (cascades to plugin,
 * installation, data points).
 *
 * Usage: node test_oauth_flow.js   (backend dir, loads .env via db.js)
 */
process.env.PORT = process.env.PORT || '3053';

const http = require('http');
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/plugins', require('./routes/plugins'));
app.use('/api/oauth', require('./routes/oauth'));
app.use('/plugin-api-prefix', require('./routes/pluginApi'));
app.use('/api/plugin-api', require('./routes/pluginApi'));
app.use('/api/openclaw', require('./routes/openclaw'));

let server;
let userId;
let userToken;
let pluginId;
let clientId;
let clientSecret;
let accessToken;

const BASE = `http://127.0.0.1:${process.env.PORT}`;
const results = [];

function check(name, cond, extra = '') {
    results.push({ name, ok: !!cond, extra });
    if (!cond) console.error(`  ✗ ${name} ${extra}`);
}

async function api(method, path, body, headers = {}) {
    const res = await fetch(`${BASE}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
}

async function main() {
    // 0. Disposable user
    const email = `plugin_e2e_${Date.now()}@test.local`;
    const reg = await api('POST', '/api/auth/register', {
        nickname: `插件E2E${Date.now() % 10000}`, email, password: 'e2etest-pass-123'
    });
    check('register test user', reg.status === 201 && reg.json.token);
    userId = reg.json.userId;
    userToken = reg.json.token;
    // Make the test user an admin (requireAdmin reads env lazily per request)
    process.env.ADMIN_USER_IDS = userId;

    // 1. Register plugin (sandbox)
    const reg1 = await api('POST', '/api/plugins', {
        slug: `e2e-${Date.now()}`,
        name: 'E2E测试插件',
        description: 'oauth flow e2e',
        redirect_uris: [`${BASE}/oauth/cb`],
        data_scopes: ['profile:read', 'preferences:read', 'data:push']
    }, auth(userToken));
    check('register plugin → sandbox', reg1.status === 201 && reg1.json.plugin.client_secret);
    if (reg1.status !== 201) console.error('  register response:', JSON.stringify(reg1.json).slice(0, 300));
    pluginId = reg1.json.plugin.plugin_id;
    clientId = reg1.json.plugin.client_id;
    clientSecret = reg1.json.plugin.client_secret;

    // 2. Submit for review → admin approves → published
    const submit = await api('POST', `/api/plugins/${pluginId}/submit`, {}, auth(userToken));
    check('submit for review', submit.status === 200 && submit.json.status === 'pending');
    const review = await api('POST', `/api/plugins/${pluginId}/review`, { decision: 'approve' }, auth(userToken));
    check('admin review approve', review.status === 200 && review.json.status === 'published');
    if (review.status !== 200) console.error('  review response:', JSON.stringify(review.json).slice(0, 300));

    // 3. Consent → code
    const redirectUri = `${BASE}/oauth/cb`;
    const authz = await api('POST', '/api/oauth/authorize', {
        client_id: clientId, redirect_uri: redirectUri, scope: 'profile:read preferences:read data:push', state: 'st4te'
    }, auth(userToken));
    check('authorize issues redirect_url', authz.status === 200 && authz.json.redirect_url.includes('code=') && authz.json.redirect_url.includes('state=st4te'));
    const code = new URL(authz.json.redirect_url).searchParams.get('code');

    // 4. Token exchange
    const tok = await api('POST', '/api/oauth/token', {
        grant_type: 'authorization_code', client_id: clientId, client_secret: clientSecret,
        code, redirect_uri: redirectUri
    });
    check('token exchange', tok.status === 200 && tok.json.access_token && tok.json.refresh_token);
    accessToken = tok.json.access_token;
    const oldRefresh = tok.json.refresh_token;

    // 4b. Code reuse must fail
    const reuse = await api('POST', '/api/oauth/token', {
        grant_type: 'authorization_code', client_id: clientId, client_secret: clientSecret, code
    });
    check('code reuse rejected', reuse.status === 400);

    // 5. Wrong secret rejected
    const badSecret = await api('POST', '/api/oauth/token', {
        grant_type: 'refresh_token', client_id: clientId, client_secret: 'wrong', refresh_token: oldRefresh
    });
    check('wrong client_secret rejected', badSecret.status === 401);

    // 6. Plugin API — scoped read + push
    const me = await api('GET', '/api/plugin-api/me', undefined, { Authorization: `Bearer ${accessToken}` });
    check('plugin-api /me profile', me.status === 200 && me.json.profile && me.json.preferences !== undefined);
    check('profile nickname present', !!me.json.profile.nickname);

    const push = await api('POST', '/api/plugin-api/data', {
        items: [
            { category: 'music', content: '民谣' },
            { category: 'music', content: '民谣' }, // idempotent duplicate
            { category: 'gaming', content: '宝可梦' }
        ]
    }, { Authorization: `Bearer ${accessToken}` });
    check('data push accepted', push.status === 201 && push.json.accepted === 3);
    // Idempotency: duplicate 民谣 upserts to the same row — 2 distinct rows in DB
    const dupCount = await pool.query(
        `SELECT COUNT(*)::int AS n FROM plugin_data_points WHERE user_id = $1`, [userId]
    );
    check('duplicate push deduped to 2 rows', dupCount.rows[0].n === 2, `got ${dupCount.rows[0].n}`);

    // 7. Profile feed — insights contain pushed content
    const insights = await api('GET', '/api/openclaw/plugin-insights', undefined, auth(userToken));
    check('plugin-insights summary has pushed content',
        insights.status === 200 && insights.json.summary.includes('民谣') && insights.json.summary.includes('宝可梦'),
        insights.json.summary || '');

    // 8. Refresh flow
    const refreshed = await api('POST', '/api/oauth/token', {
        grant_type: 'refresh_token', client_id: clientId, client_secret: clientSecret, refresh_token: oldRefresh
    });
    check('refresh token flow', refreshed.status === 200 && refreshed.json.access_token);
    accessToken = refreshed.json.access_token;

    // 9. Revoke → old token dead, data purged
    const instList = await api('GET', '/api/oauth/installations', undefined, auth(userToken));
    const installationId = instList.json.installations[0].installation_id;
    const del = await api('DELETE', `/api/oauth/installations/${installationId}`, undefined, auth(userToken));
    check('revoke installation', del.status === 200 && del.json.revoked === true);
    const dead = await api('GET', '/api/plugin-api/me', undefined, { Authorization: `Bearer ${accessToken}` });
    check('token dead after revoke', dead.status === 401);
    const insightsAfter = await api('GET', '/api/openclaw/plugin-insights', undefined, auth(userToken));
    check('plugin data purged after revoke', insightsAfter.json.insights.length === 0);

    // 10. Unauthed plugin-api rejected
    const anon = await api('GET', '/api/plugin-api/me');
    check('plugin-api requires token', anon.status === 401);
}

function auth(token) {
    return { Authorization: `Bearer ${token}` };
}

async function cleanup() {
    if (userId) {
        // Cascades: plugins → installations → data points (ON DELETE CASCADE)
        await pool.query(`DELETE FROM users WHERE user_id = $1`, [userId]).catch(() => {});
        const orphan = await pool.query(`SELECT COUNT(*)::int AS n FROM plugins WHERE developer_id = $1`, [userId]).catch(() => ({ rows: [{ n: -1 }] }));
        console.log(`cleanup: user deleted, orphan plugins = ${orphan.rows[0].n}`);
    }
    if (server) server.close();
    await pool.end();
    const failed = results.filter(r => !r.ok);
    console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
    if (failed.length) process.exit(1);
    process.exit(0);
}

main()
    .then(() => cleanup())
    .catch(async (err) => {
        console.error('E2E ERROR:', err.message);
        await cleanup();
        process.exit(1);
    });

server = app.listen(process.env.PORT);
