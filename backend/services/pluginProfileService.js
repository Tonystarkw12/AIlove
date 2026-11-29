const pool = require('../db');

// Human-readable labels for plugin data categories (deterministic summary,
// no LLM — same parts-join style as buildPublicProfile in websocketService)
const CATEGORY_LABELS = {
    music: '音乐',
    reading: '阅读',
    sports: '运动',
    gaming: '游戏',
    food: '美食',
    travel: '旅行',
    work: '工作',
    other: '其他'
};

/**
 * Fetch all active plugin data points for a user, joined with plugin names.
 */
async function getPluginData(userId) {
    const result = await pool.query(`
        SELECT p.point_id, p.plugin_id, pl.name AS plugin_name,
               p.category, p.content, p.confidence, p.pushed_at
        FROM plugin_data_points p
        JOIN plugins pl ON p.plugin_id = pl.plugin_id
        WHERE p.user_id = $1
        ORDER BY p.category, p.confidence DESC, p.pushed_at DESC
    `, [userId]);
    return result.rows;
}

/**
 * Build deterministic Chinese summary fragments from plugin data.
 * Groups points by category: "音乐：民谣、摇滚" — no trailing period, so the
 * result can be appended as one part of buildPublicProfile's summary join.
 * Also served standalone by GET /api/openclaw/plugin-insights.
 */
async function buildPluginSummary(userId) {
    const points = await getPluginData(userId);
    if (points.length === 0) return null;

    const byCategory = new Map();
    for (const point of points) {
        if (!byCategory.has(point.category)) {
            byCategory.set(point.category, []);
        }
        byCategory.get(point.category).push(point.content);
    }

    const parts = [];
    for (const [category, contents] of byCategory.entries()) {
        const label = CATEGORY_LABELS[category] || CATEGORY_LABELS.other;
        // Deterministic cap per category to keep the lobby summary short
        parts.push(`${label}：${contents.slice(0, 3).join('、')}`);
    }

    return parts.join('，');
}

/**
 * Remove all data a plugin pushed for a user (used on uninstall/revoke).
 */
async function purgePluginData(userId, pluginId) {
    await pool.query(
        `DELETE FROM plugin_data_points WHERE user_id = $1 AND plugin_id = $2`,
        [userId, pluginId]
    );
}

module.exports = { getPluginData, buildPluginSummary, purgePluginData, CATEGORY_LABELS };
