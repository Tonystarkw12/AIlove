const express = require('express');
const pool = require('../db');
const authenticateToken = require('../middleware/authenticateToken');
const tokenService = require('../services/pluginTokenService');

const router = express.Router();

const RESERVED_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;
const MAX_REDIRECT_URIS = 10;

function requireAdmin(req, res, next) {
    const adminIds = (process.env.ADMIN_USER_IDS || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    if (!adminIds.includes(req.user.userId)) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Admin only.' } });
    }
    next();
}

// Public shape of a plugin row (never exposes secrets or hashes)
function publicPlugin(row, { includeSecret = false } = {}) {
    const base = {
        plugin_id: row.plugin_id,
        slug: row.slug,
        developer_id: row.developer_id,
        name: row.name,
        description: row.description,
        icon_url: row.icon_url,
        homepage_url: row.homepage_url,
        redirect_uris: row.redirect_uris,
        data_scopes: row.data_scopes,
        status: row.status,
        client_id: row.client_id,
        review_note: row.review_note,
        created_at: row.created_at
    };
    if (includeSecret) base.client_secret = row._plain_secret;
    return base;
}

function validatePluginInput(body) {
    const { name, redirect_uris, data_scopes } = body;
    if (!name || typeof name !== 'string' || name.length > 80) {
        return { code: 'INVALID_INPUT', message: 'name is required (max 80 chars).' };
    }
    if (!Array.isArray(redirect_uris) || redirect_uris.length === 0 || redirect_uris.length > MAX_REDIRECT_URIS) {
        return { code: 'INVALID_INPUT', message: `redirect_uris must be 1-${MAX_REDIRECT_URIS} exact callback URLs.` };
    }
    for (const uri of redirect_uris) {
        if (typeof uri !== 'string' || !/^https?:\/\/.+$/.test(uri)) {
            return { code: 'INVALID_INPUT', message: 'Each redirect_uri must be an absolute http(s) URL.' };
        }
    }
    const scopes = data_scopes || ['data:push'];
    if (!Array.isArray(scopes) || !tokenService.isScopeSetValid(scopes, tokenService.SCOPES)) {
        return { code: 'INVALID_INPUT', message: `data_scopes must be a subset of: ${tokenService.SCOPES.join(', ')}` };
    }
    return null;
}

// POST /api/plugins — self-service registration; plugin starts in sandbox
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { slug, name, description, icon_url, homepage_url, redirect_uris, data_scopes } = req.body;

        if (!slug || !RESERVED_SLUG_RE.test(slug)) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'slug must be 3-64 chars of a-z0-9 and -.' } });
        }
        const validationError = validatePluginInput(req.body);
        if (validationError) {
            return res.status(400).json({ error: { code: validationError.code, message: validationError.message } });
        }

        const existing = await pool.query(`SELECT 1 FROM plugins WHERE slug = $1`, [slug]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: { code: 'CONFLICT', message: 'slug already taken.' } });
        }

        const clientId = tokenService.generateClientId();
        const clientSecret = tokenService.generateSecret();

        const result = await pool.query(`
            INSERT INTO plugins (slug, developer_id, name, description, icon_url, homepage_url,
                                 redirect_uris, data_scopes, status, client_id, client_secret_hash)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'sandbox', $9, $10)
            RETURNING *
        `, [slug, req.user.userId, name, description || '', icon_url || '', homepage_url || '',
            redirect_uris, data_scopes || ['data:push'], clientId, tokenService.sha256(clientSecret)]);

        // client_secret is shown exactly once — only the sha256 hash is stored
        res.status(201).json({ plugin: publicPlugin(result.rows[0], { includeSecret: true }) });
    } catch (err) {
        console.error('Plugin registration error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to register plugin.' } });
    }
});

// GET /api/plugins/mine — developer's own plugins
router.get('/mine', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM plugins WHERE developer_id = $1 ORDER BY created_at DESC`,
            [req.user.userId]
        );
        res.json({ plugins: result.rows.map(row => publicPlugin(row)) });
    } catch (err) {
        console.error('Plugin list error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to list plugins.' } });
    }
});

// GET /api/plugins — marketplace (published only)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM plugins WHERE status = 'published' ORDER BY created_at DESC`
        );
        res.json({ plugins: result.rows.map(row => publicPlugin(row)) });
    } catch (err) {
        console.error('Marketplace list error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to list plugins.' } });
    }
});

// GET /api/plugins/public/:clientId — consent-page lookup (published plugins only)
router.get('/public/:clientId', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM plugins WHERE client_id = $1`,
            [req.params.clientId]
        );
        if (result.rows.length === 0 || result.rows[0].status !== 'published') {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Plugin not found.' } });
        }
        res.json({ plugin: publicPlugin(result.rows[0]) });
    } catch (err) {
        console.error('Plugin public lookup error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to load plugin.' } });
    }
});

// Load own plugin or 404
async function loadOwnPlugin(req, res) {
    const result = await pool.query(
        `SELECT * FROM plugins WHERE plugin_id = $1 AND developer_id = $2`,
        [req.params.pluginId, req.user.userId]
    );
    if (result.rows.length === 0) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Plugin not found.' } });
        return null;
    }
    return result.rows[0];
}

// PUT /api/plugins/:id — update metadata/redirects/scopes (sandbox or rejected only)
router.put('/:pluginId', authenticateToken, async (req, res) => {
    try {
        const plugin = await loadOwnPlugin(req, res);
        if (!plugin) return;

        if (!['sandbox', 'rejected'].includes(plugin.status)) {
            return res.status(409).json({ error: { code: 'CONFLICT', message: 'Only sandbox or rejected plugins can be edited.' } });
        }

        const validationError = validatePluginInput({ ...req.body, name: req.body.name || plugin.name });
        if (validationError) {
            return res.status(400).json({ error: { code: validationError.code, message: validationError.message } });
        }

        const result = await pool.query(`
            UPDATE plugins SET
                name = $1, description = $2, icon_url = $3, homepage_url = $4,
                redirect_uris = $5, data_scopes = $6, updated_at = NOW()
            WHERE plugin_id = $7
            RETURNING *
        `, [req.body.name || plugin.name,
            req.body.description ?? plugin.description,
            req.body.icon_url ?? plugin.icon_url,
            req.body.homepage_url ?? plugin.homepage_url,
            req.body.redirect_uris || plugin.redirect_uris,
            req.body.data_scopes || plugin.data_scopes,
            plugin.plugin_id]);

        res.json({ plugin: publicPlugin(result.rows[0]) });
    } catch (err) {
        console.error('Plugin update error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to update plugin.' } });
    }
});

// POST /api/plugins/:id/rotate-secret — invalidate old secret, return new one once
router.post('/:pluginId/rotate-secret', authenticateToken, async (req, res) => {
    try {
        const plugin = await loadOwnPlugin(req, res);
        if (!plugin) return;

        const clientSecret = tokenService.generateSecret();
        await pool.query(
            `UPDATE plugins SET client_secret_hash = $1, updated_at = NOW() WHERE plugin_id = $2`,
            [tokenService.sha256(clientSecret), plugin.plugin_id]
        );
        res.json({ client_id: plugin.client_id, client_secret: clientSecret });
    } catch (err) {
        console.error('Secret rotation error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to rotate secret.' } });
    }
});

// POST /api/plugins/:id/submit — sandbox/rejected → pending (review queue)
router.post('/:pluginId/submit', authenticateToken, async (req, res) => {
    try {
        const plugin = await loadOwnPlugin(req, res);
        if (!plugin) return;

        if (!['sandbox', 'rejected'].includes(plugin.status)) {
            return res.status(409).json({ error: { code: 'CONFLICT', message: `Plugin is already ${plugin.status}.` } });
        }

        await pool.query(
            `UPDATE plugins SET status = 'pending', review_note = '', updated_at = NOW() WHERE plugin_id = $1`,
            [plugin.plugin_id]
        );
        res.json({ status: 'pending' });
    } catch (err) {
        console.error('Plugin submit error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to submit plugin.' } });
    }
});

// POST /api/plugins/:id/review — admin approve/reject
router.post('/:pluginId/review', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { decision, note } = req.body;
        if (!['approve', 'reject'].includes(decision)) {
            return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'decision must be "approve" or "reject".' } });
        }

        const result = await pool.query(`
            UPDATE plugins SET
                status = $1, review_note = $2, updated_at = NOW()
            WHERE plugin_id = $3 AND status = 'pending'
            RETURNING plugin_id, status
        `, [decision === 'approve' ? 'published' : 'rejected', note || '', req.params.pluginId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No pending plugin with that id.' } });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Plugin review error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to review plugin.' } });
    }
});

// GET /api/plugins/pending — admin review queue
router.get('/pending', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM plugins WHERE status = 'pending' ORDER BY updated_at ASC`
        );
        res.json({ plugins: result.rows.map(row => publicPlugin(row)) });
    } catch (err) {
        console.error('Pending list error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Failed to list pending plugins.' } });
    }
});

module.exports = router;
