const express = require('express');
const pool = require('../db');
const authenticateToken = require('../middleware/authenticateToken');
const tokenService = require('../services/pluginTokenService');
const { purgePluginData } = require('../services/pluginProfileService');

const router = express.Router();

// POST /api/oauth/authorize — consent step (user logged in via JWT).
// Validates the request, issues a one-time code, returns the redirect URL
// the browser must follow. The code itself never touches the response body
// in plaintext beyond this redirect.
router.post('/authorize', authenticateToken, async (req, res) => {
    try {
        const { client_id, redirect_uri, scope, state } = req.body;
        if (!client_id || !redirect_uri) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'client_id and redirect_uri are required.' } });
        }

        const pluginRes = await pool.query(`SELECT * FROM plugins WHERE client_id = $1`, [client_id]);
        const plugin = pluginRes.rows[0];
        if (!plugin || plugin.status !== 'published') {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Plugin not found or not published.' } });
        }

        // redirect_uri must exact-match one of the registered callbacks
        if (!plugin.redirect_uris.includes(redirect_uri)) {
            return res.status(400).json({ error: { code: 'INVALID_REDIRECT', message: 'redirect_uri is not registered for this plugin.' } });
        }

        const requestedScopes = tokenService.parseScopes(scope || 'data:push');
        if (requestedScopes.length === 0 || !tokenService.isScopeSetValid(requestedScopes, plugin.data_scopes)) {
            return res.status(400).json({ error: { code: 'INVALID_SCOPE', message: `scope must be a subset of: ${plugin.data_scopes.join(', ')}` } });
        }

        const code = tokenService.generateSecret();
        const expiresAt = new Date(Date.now() + tokenService.CODE_TTL_MS);

        await pool.query(`
            INSERT INTO oauth_authorization_codes (code_hash, plugin_id, user_id, redirect_uri, scopes, expires_at)
            VALUES ($1, $2, $3, $4, $5, $6)
        `, [tokenService.sha256(code), plugin.plugin_id, req.user.userId, redirect_uri, requestedScopes, expiresAt]);

        const url = new URL(redirect_uri);
        url.searchParams.set('code', code);
        if (state) url.searchParams.set('state', state);

        res.json({ redirect_url: url.toString(), expires_in: Math.floor(tokenService.CODE_TTL_MS / 1000) });
    } catch (err) {
        console.error('OAuth authorize error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Authorization failed.' } });
    }
});

// POST /api/oauth/token — plugin server exchanges a code for tokens
// (grant_type=authorization_code), or refreshes (grant_type=refresh_token).
// Authenticated with client_id + client_secret; no user JWT involved.
router.post('/token', async (req, res) => {
    try {
        const { grant_type, client_id, client_secret, code, redirect_uri, refresh_token } = req.body;
        if (!client_id || !client_secret) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'client_id and client_secret are required.' } });
        }

        const pluginRes = await pool.query(`SELECT * FROM plugins WHERE client_id = $1`, [client_id]);
        const plugin = pluginRes.rows[0];
        if (!plugin || !tokenService.verifySecret(client_secret, plugin.client_secret_hash)) {
            return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid client credentials.' } });
        }

        if (grant_type === 'authorization_code') {
            if (!code) {
                return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'code is required.' } });
            }

            const codeHash = tokenService.sha256(code);
            const codeRes = await pool.query(
                `SELECT * FROM oauth_authorization_codes WHERE code_hash = $1`,
                [codeHash]
            );
            const codeRow = codeRes.rows[0];
            if (!codeRow || codeRow.used || new Date(codeRow.expires_at) < new Date()) {
                return res.status(400).json({ error: { code: 'INVALID_GRANT', message: 'Code is invalid, expired, or already used.' } });
            }
            if (codeRow.plugin_id !== plugin.plugin_id) {
                return res.status(400).json({ error: { code: 'INVALID_GRANT', message: 'Code was not issued to this client.' } });
            }
            if (redirect_uri && redirect_uri !== codeRow.redirect_uri) {
                return res.status(400).json({ error: { code: 'INVALID_GRANT', message: 'redirect_uri does not match the authorization request.' } });
            }

            // One-time use — burn it even if later steps fail
            await pool.query(`UPDATE oauth_authorization_codes SET used = TRUE WHERE code_hash = $1`, [codeHash]);

            return res.json(await issueInstallationTokens(plugin, codeRow.user_id, codeRow.scopes));
        }

        if (grant_type === 'refresh_token') {
            if (!refresh_token) {
                return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'refresh_token is required.' } });
            }

            const refreshHash = tokenService.sha256(refresh_token);
            const instRes = await pool.query(`
                SELECT i.* FROM plugin_installations i
                JOIN plugins p ON i.plugin_id = p.plugin_id
                WHERE i.refresh_token_hash = $1 AND p.plugin_id = $2
            `, [refreshHash, plugin.plugin_id]);
            const installation = instRes.rows[0];
            if (!installation || installation.status !== 'active') {
                return res.status(400).json({ error: { code: 'INVALID_GRANT', message: 'Refresh token is invalid or revoked.' } });
            }
            if (installation.expires_at && new Date(installation.expires_at) < new Date()) {
                return res.status(400).json({ error: { code: 'INVALID_GRANT', message: 'Installation expired.' } });
            }

            return res.json(await issueInstallationTokens(plugin, installation.user_id, installation.scopes));
        }

        res.status(400).json({ error: { code: 'UNSUPPORTED_GRANT', message: 'grant_type must be authorization_code or refresh_token.' } });
    } catch (err) {
        console.error('OAuth token error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Token exchange failed.' } });
    }
});

// Issue fresh opaque tokens and upsert the installation row (one grant per user×plugin)
async function issueInstallationTokens(plugin, userId, scopes) {
    const accessToken = tokenService.generateSecret();
    const refreshToken = tokenService.generateSecret();
    const expiresAt = new Date(Date.now() + tokenService.REFRESH_TOKEN_TTL_MS);

    await pool.query(`
        INSERT INTO plugin_installations
            (plugin_id, user_id, access_token_hash, refresh_token_hash, scopes, status, granted_at, expires_at)
        VALUES ($1, $2, $3, $4, $5, 'active', NOW(), $6)
        ON CONFLICT (plugin_id, user_id) DO UPDATE SET
            access_token_hash = EXCLUDED.access_token_hash,
            refresh_token_hash = EXCLUDED.refresh_token_hash,
            scopes = EXCLUDED.scopes,
            status = 'active',
            granted_at = NOW(),
            expires_at = EXCLUDED.expires_at
    `, [plugin.plugin_id, userId,
        tokenService.sha256(accessToken), tokenService.sha256(refreshToken),
        scopes, expiresAt]);

    return {
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: 'Bearer',
        expires_in: Math.floor(tokenService.ACCESS_TOKEN_TTL_MS / 1000),
        scope: scopes.join(' ')
    };
}

// DELETE /api/oauth/installations/:id — user revokes a grant; tokens die and
// the plugin's pushed data is purged from the profile.
router.delete('/installations/:installationId', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            UPDATE plugin_installations SET status = 'revoked',
                   access_token_hash = '', refresh_token_hash = NULL
            WHERE installation_id = $1 AND user_id = $2 AND status = 'active'
            RETURNING installation_id, plugin_id
        `, [req.params.installationId, req.user.userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Installation not found or already revoked.' } });
        }

        await purgePluginData(req.user.userId, result.rows[0].plugin_id);
        res.json({ revoked: true });
    } catch (err) {
        console.error('Installation revoke error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to revoke installation.' } });
    }
});

// GET /api/oauth/installations — the user's active grants (for management UI)
router.get('/installations', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT i.installation_id, i.scopes, i.status, i.granted_at, i.expires_at, i.last_used_at,
                   p.plugin_id, p.slug, p.name, p.description, p.icon_url
            FROM plugin_installations i
            JOIN plugins p ON i.plugin_id = p.plugin_id
            WHERE i.user_id = $1 AND i.status = 'active'
            ORDER BY i.granted_at DESC
        `, [req.user.userId]);
        res.json({ installations: result.rows });
    } catch (err) {
        console.error('Installation list error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to list installations.' } });
    }
});

module.exports = router;
