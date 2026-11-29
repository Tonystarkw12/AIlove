const express = require('express');
const pool = require('../db');
const tokenService = require('../services/pluginTokenService');

const router = express.Router();

// Data-push limits
const MAX_ITEMS_PER_PUSH = 50;
const MAX_POINTS_PER_INSTALLATION = 300;

/**
 * Plugin-server auth: Bearer <access token> issued by POST /api/oauth/token.
 * Tokens are stored hashed; also stamps last_used_at for the management UI.
 */
async function authenticatePluginToken(req, res, next) {
    const header = req.headers['authorization'];
    const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Plugin access token required.' } });
    }

    try {
        const result = await pool.query(`
            SELECT i.installation_id, i.user_id, i.scopes, i.plugin_id,
                   p.slug AS plugin_slug, p.status AS plugin_status
            FROM plugin_installations i
            JOIN plugins p ON i.plugin_id = p.plugin_id
            WHERE i.access_token_hash = $1 AND i.status = 'active'
        `, [tokenService.sha256(token)]);

        const installation = result.rows[0];
        if (!installation || installation.plugin_status !== 'published') {
            return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token is invalid or revoked.' } });
        }

        req.plugin = installation;
        // Fire-and-forget: keep the management UI's last_used_at fresh
        pool.query(
            `UPDATE plugin_installations SET last_used_at = NOW() WHERE installation_id = $1`,
            [installation.installation_id]
        ).catch(() => {});

        next();
    } catch (err) {
        console.error('Plugin token auth error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Authentication failed.' } });
    }
}

function hasScope(installation, scope) {
    return installation.scopes.includes(scope);
}

// GET /api/plugin-api/me — scoped read of the authorizing user's data
router.get('/me', authenticatePluginToken, async (req, res) => {
    try {
        const userId = req.plugin.user_id;
        const payload = { plugin: req.plugin.plugin_slug };

        if (hasScope(req.plugin, 'profile:read')) {
            const profileRes = await pool.query(`
                SELECT nickname, avatar_url, gender,
                       EXTRACT(YEAR FROM AGE(birth_date)) AS age
                FROM users WHERE user_id = $1
            `, [userId]);
            payload.profile = profileRes.rows[0] || null;
        }

        if (hasScope(req.plugin, 'preferences:read')) {
            const prefsRes = await pool.query(`
                SELECT lp.owner_dating_goals, lp.owner_values, lp.owner_lifestyle,
                       lp.owner_ideal_partner, lp.dealbreaker_list
                FROM lobster_preferences lp
                JOIN lobsters l ON lp.lobster_id = l.lobster_id
                WHERE l.owner_id = $1
            `, [userId]);
            payload.preferences = prefsRes.rows[0] || null;
        }

        res.json(payload);
    } catch (err) {
        console.error('Plugin API me error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to read user data.' } });
    }
});

// POST /api/plugin-api/data — push structured facts into the lobster profile.
// Pushes are idempotent per (plugin, user, category, content).
router.post('/data', authenticatePluginToken, async (req, res) => {
    try {
        if (!hasScope(req.plugin, 'data:push')) {
            return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'data:push scope not granted.' } });
        }

        const items = req.body.items;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'items must be a non-empty array.' } });
        }
        if (items.length > MAX_ITEMS_PER_PUSH) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: `At most ${MAX_ITEMS_PER_PUSH} items per push.` } });
        }

        const parsed = [];
        for (const item of items) {
            const { category, content, confidence } = item;
            if (!category || !content || typeof content !== 'string' || content.length > 500) {
                return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Each item needs category and content (max 500 chars).' } });
            }
            const conf = confidence === undefined ? 0.8 : Number(confidence);
            if (Number.isNaN(conf) || conf < 0 || conf > 1) {
                return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'confidence must be between 0 and 1.' } });
            }
            parsed.push([category, content, conf]);
        }

        const countRes = await pool.query(
            `SELECT COUNT(*) AS n FROM plugin_data_points WHERE plugin_id = $1 AND user_id = $2`,
            [req.plugin.plugin_id, req.plugin.user_id]
        );
        if (parseInt(countRes.rows[0].n) + parsed.length > MAX_POINTS_PER_INSTALLATION) {
            return res.status(409).json({ error: { code: 'QUOTA_EXCEEDED', message: `Max ${MAX_POINTS_PER_INSTALLATION} data points per installation.` } });
        }

        let stored = 0;
        for (const [category, content, conf] of parsed) {
            const result = await pool.query(`
                INSERT INTO plugin_data_points (plugin_id, user_id, category, content, confidence)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (plugin_id, user_id, category, content)
                DO UPDATE SET confidence = EXCLUDED.confidence, pushed_at = NOW()
                RETURNING point_id
            `, [req.plugin.plugin_id, req.plugin.user_id, category, content, conf]);
            stored += result.rows.length;
        }

        res.status(201).json({ stored, accepted: parsed.length });
    } catch (err) {
        console.error('Plugin API data push error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to store data.' } });
    }
});

// DELETE /api/plugin-api/data — plugin-side retraction of previously pushed items
router.delete('/data', authenticatePluginToken, async (req, res) => {
    try {
        const { category, content } = req.body;
        if (content) {
            const result = await pool.query(
                `DELETE FROM plugin_data_points WHERE plugin_id = $1 AND user_id = $2 AND content = $3 RETURNING point_id`,
                [req.plugin.plugin_id, req.plugin.user_id, content]
            );
            return res.json({ deleted: result.rowCount });
        }
        if (category) {
            const result = await pool.query(
                `DELETE FROM plugin_data_points WHERE plugin_id = $1 AND user_id = $2 AND category = $3 RETURNING point_id`,
                [req.plugin.plugin_id, req.plugin.user_id, category]
            );
            return res.json({ deleted: result.rowCount });
        }
        res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Provide category or content to delete.' } });
    } catch (err) {
        console.error('Plugin API data delete error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to delete data.' } });
    }
});

module.exports = router;
