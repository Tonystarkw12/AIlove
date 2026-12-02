/**
 * 小程序平台登录：支付宝/微信/抖音
 * 用各平台登录 code 换 openid，查/建用户，签发 JWT。
 * 支付需要的 openid 一并返回前端缓存。
 */
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const pool = require('../db');
const paymentService = require('../services/paymentService');

// 平台 → users 表 openid 列名
const OPENID_COLUMN = { alipay: 'alipay_openid', wechat: 'wechat_openid', douyin: 'douyin_openid' };

/**
 * POST /api/auth/miniapp-login
 * Body: { platform: alipay|wechat|douyin, code: string, nickname?, avatarUrl? }
 */
router.post('/miniapp-login', async (req, res) => {
    const { platform, code, nickname, avatarUrl } = req.body || {};
    const openidCol = OPENID_COLUMN[platform];

    if (!openidCol) {
        return res.status(400).json({ error: { code: 'INVALID_PLATFORM', message: 'platform 必须为 alipay/wechat/douyin' } });
    }
    if (!code) {
        return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '缺少 code' } });
    }

    const client = await pool.connect();
    try {
        // 1. 平台 code 换 openid
        let session;
        try {
            session = await paymentService.platformCode2Session(platform, code);
        } catch (err) {
            return res.status(502).json({ error: { code: 'PLATFORM_AUTH_FAILED', message: err.message } });
        }
        const openid = session.openid;
        if (!openid) {
            return res.status(502).json({ error: { code: 'NO_OPENID', message: '平台未返回 openid' } });
        }

        await client.query('BEGIN');

        // 2. 按 openid 查用户
        const exist = await client.query(`SELECT * FROM users WHERE ${openidCol} = $1`, [openid]);

        let user;
        let token;

        if (exist.rows.length > 0) {
            // 已存在，按需更新昵称/头像
            user = exist.rows[0];
            if (nickname) {
                await client.query(`UPDATE users SET nickname = $1 WHERE ${openidCol} = $2`, [nickname, openid]);
            }
            if (avatarUrl) {
                await client.query(`UPDATE users SET avatar_url = $1 WHERE ${openidCol} = $2`, [avatarUrl, openid]);
            }
        } else {
            // 新建用户
            const defaultNick = nickname || `${platform === 'alipay' ? '支付宝' : platform === 'wechat' ? '微信' : '抖音'}训练师`;
            const email = `${platform}_${openid}@miniapp.temp`;
            const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
            const cols = [`nickname`, `email`, `password_hash`, `${openidCol}`, `points`, `level`];
            const values = [defaultNick, email, passwordHash, openid, 0, 1];
            const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
            const ins = await client.query(
                `INSERT INTO users (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
                values
            );
            user = ins.rows[0];
        }

        token = jwt.sign(
            { userId: user.user_id, email: user.email },
            process.env.JWT_SECRET || 'YOUR_VERY_STRONG_JWT_SECRET_KEY',
            { expiresIn: '30d' }
        );

        await client.query('COMMIT');

        res.json({
            success: true,
            message: `${platform} 登录成功`,
            token,
            openid, // 支付下单需要
            user: {
                userId: user.user_id,
                nickname: user.nickname,
                avatar: user.avatar_url || avatarUrl || '',
            },
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Miniapp login error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: err.message } });
    } finally {
        client.release();
    }
});

module.exports = router;
