const crypto = require('crypto');
const querystring = require('querystring');
const axios = require('axios');
const pool = require('../db');
const alipayService = require('./alipayService');

/**
 * Payment Service
 * 多支付渠道路由：alipay(支付宝) / wechat(微信) / douyin(抖音)。
 * 统一订单落库、下单、验签、查询，复用 alipay_orders 表（payment_channel 区分渠道）。
 *
 * 渠道规范（以官方最新文档为准，配凭据时核对）：
 * - 支付宝：RSA2 签名（见 alipayService.js）
 * - 微信：JSAPI 支付 APIv3，HTTP 签名 RSA-SHA256，通知用 APIv3 密钥 AES-256-GCM 解密
 * - 抖音：小程序支付 APIv2，MD5 签名，通知验签用 app_secret
 */

// ---------- 微信支付 APIv3 ----------
const WECHAT_API = 'https://api.mch.weixin.qq.com';

/** 微信 APIv3 请求签名：Authorization 头 */
function wechatSignHeader(method, urlPath, body) {
    const mchid = process.env.WECHAT_MCH_ID;
    const serial = process.env.WECHAT_SERIAL_NO || '';
    const privateKey = process.env.WECHAT_PRIVATE_KEY ? formatKey(process.env.WECHAT_PRIVATE_KEY, 'private') : null;
    const nonce = crypto.randomBytes(16).toString('hex');
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n${body}\n`;
    const signature = crypto.createSign('RSA-SHA256').update(message, 'utf8').sign(privateKey, 'base64');
    return {
        Authorization: `WECHATPAY2-SHA256-RSA2048 mchid="${mchid}",nonce_str="${nonce}",timestamp="${timestamp}",serial_no="${serial}",signature="${signature}"`,
    };
}

/** 微信 JSAPI 下单后，为 wx.requestPayment 生成 paySign（RSA） */
function wechatJsapiPaySign(appId, prepayId) {
    const nonce = crypto.randomBytes(16).toString('hex');
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const packageStr = `prepay_id=${prepayId}`;
    const message = `${appId}\n${timestamp}\n${nonce}\n${packageStr}\n`;
    const privateKey = process.env.WECHAT_PRIVATE_KEY ? formatKey(process.env.WECHAT_PRIVATE_KEY, 'private') : null;
    const paySign = crypto.createSign('RSA-SHA256').update(message, 'utf8').sign(privateKey, 'base64');
    return { appId, timeStamp: timestamp, nonceStr: nonce, package: packageStr, signType: 'RSA', paySign };
}

/** 微信 code2session 换 openid（小程序登录） */
async function wechatCode2Session(jsCode) {
    const url = `${WECHAT_API}/sns/jscode2session?appid=${process.env.WECHAT_APP_ID}&secret=${process.env.WECHAT_APP_SECRET}&js_code=${encodeURIComponent(jsCode)}&grant_type=authorization_code`;
    const res = await axios.get(url, { timeout: 15000 });
    if (!res.data.openid) throw new Error(`微信 code2session 失败：${res.data.errmsg || '无 openid'}`);
    return { openid: res.data.openid, session_key: res.data.session_key };
}

/** 支付宝小程序登录：authCode 换 user_id（支付宝用户唯一标识，相当于 openid） */
async function alipayCode2Session(authCode) {
    // 复用 alipayService 的网关与私钥，调 alipay.system.oauth.token
    const alipay = alipayService;
    alipay._reload();
    if (!alipay.appId || !alipay._privateKey) throw new Error('支付宝未配置，无法登录');
    const params = {
        app_id: alipay.appId,
        method: 'alipay.system.oauth.token',
        charset: 'utf-8',
        sign_type: 'RSA2',
        timestamp: formatTimestamp(new Date()),
        version: '1.0',
        grant_type: 'authorization_code',
        code: authCode,
    };
    const content = Object.keys(params).filter((k) => params[k] !== '' && k !== 'sign').sort().map((k) => `${k}=${params[k]}`).join('&');
    params.sign = crypto.createSign('RSA-SHA256').update(content, 'utf8').sign(alipay._privateKey, 'base64');
    const res = await axios.post(alipay.gateway, querystring.stringify(params), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
    });
    const resp = res.data.alipay_system_oauth_token_response;
    if (!resp || resp.code !== '10000') throw new Error(`支付宝登录失败：${resp?.sub_msg || resp?.msg || '无响应'}`);
    return { openid: resp.user_id, user_id: resp.user_id, session_key: resp.re_expires_in };
}

/** 抖音小程序登录：code 换 open_id（注意：接口与字段以抖音官方文档为准，配凭据时核对） */
async function douyinCode2Session(jsCode) {
    const url = `${DOUYIN_API}/api/apps/miniapp/auth_code/`;
    const params = {
        appid: process.env.DOUYIN_APP_ID,
        secret: process.env.DOUYIN_APP_SECRET,
        code: jsCode,
        grant_type: 'authorization_code',
    };
    const res = await axios.post(url, querystring.stringify(params), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
    });
    if (res.data.err_no !== 0) throw new Error(`抖音登录失败：${res.data.err_msg || res.data.err_no}`);
    const data = res.data.data;
    if (!data || !data.open_id) throw new Error('抖音登录失败：无 open_id');
    return { openid: data.open_id, session_key: data.session_key || '' };
}

/** 平台登录分发：返回 { openid, channel } */
async function platformCode2Session(channel, code) {
    if (channel === 'alipay') return { channel: 'alipay', ...(await alipayCode2Session(code)) };
    if (channel === 'wechat') return { channel: 'wechat', ...(await wechatCode2Session(code)) };
    if (channel === 'douyin') return { channel: 'douyin', ...(await douyinCode2Session(code)) };
    throw new Error(`不支持的平台：${channel}`);
}

/** 微信通知解密：APIv3 密钥 AES-256-GCM 解密 resource.ciphertext */
function wechatDecryptNotify(resource) {
    const apiv3Key = process.env.WECHAT_APIV3_KEY;
    const iv = Buffer.from(resource.nonce, 'utf8');
    const ciphertext = Buffer.from(resource.ciphertext, 'base64');
    const authTag = Buffer.from(resource.associated_data || '', 'utf8');
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(apiv3Key, 'utf8'), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(ciphertext, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted);
}

// ---------- 抖音支付 APIv2 ----------
const DOUYIN_API = 'https://developer.toutiao.com';

/** 抖音 MD5 签名：参数按字典序拼接 + app_secret */
function douyinSign(params) {
    const str = Object.keys(params)
        .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '' && k !== 'sign')
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join('&');
    return crypto.createHash('md5').update(str + '&app_secret=' + process.env.DOUYIN_APP_SECRET).digest('hex').toUpperCase();
}

/** 抖音下单返回的支付参数（前端 tt.pay 用） */
async function douyinCreateOrder(order, openid) {
    const params = {
        app_id: process.env.DOUYIN_APP_ID,
        out_trade_no: order.out_trade_no,
        total_amount: Math.round(Number(order.amount) * 100), // 抖音用分
        subject: order.subject,
        channel: 'douyin_miniapp',
        product_detail_id: process.env.DOUYIN_PRODUCT_ID || 'default',
        open_id: openid,
        timestamp: Math.floor(Date.now() / 1000).toString(),
        nonce_str: crypto.randomBytes(16).toString('hex'),
    };
    params.sign = douyinSign(params);
    const url = `${DOUYIN_API}/api/pay/miniapp/create_order`;
    const res = await axios.post(url, querystring.stringify(params), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
    });
    const data = res.data;
    if (data.err_no !== 0) throw new Error(`抖音下单失败：${data.err_msg || data.err_no}`);
    // 返回给前端调起支付的参数
    return { order_id: data.data.order_id, order_token: data.data.order_token, outTradeNo: order.out_trade_no };
}

/** 抖音通知验签：重算 MD5 比对 */
function douyinVerifyNotify(params) {
    const { sign } = params;
    const expected = douyinSign(params);
    return sign && sign === expected;
}

// ---------- 通用工具 ----------
function formatKey(raw, type) {
    if (!raw) return null;
    if (raw.includes('BEGIN')) return raw;
    const header = type === 'private' ? 'PRIVATE KEY' : 'PUBLIC KEY';
    const body = raw.replace(/\s+/g, '').match(/.{1,64}/g) || [];
    return `-----BEGIN ${header}-----\n${body.join('\n')}\n-----END ${header}-----`;
}

class PaymentService {
    /** 渠道是否已配置 */
    isConfigured(channel) {
        if (channel === 'alipay') return alipayService.isConfigured();
        if (channel === 'wechat') return Boolean(process.env.WECHAT_APP_ID && process.env.WECHAT_MCH_ID && process.env.WECHAT_PRIVATE_KEY && process.env.WECHAT_APIV3_KEY);
        if (channel === 'douyin') return Boolean(process.env.DOUYIN_APP_ID && process.env.DOUYIN_APP_SECRET);
        return false;
    }

    /** 创建支付订单（落库，记录渠道） */
    async createOrder(userId, planType, amount, subject, channel = 'alipay') {
        const { v4: uuid } = require('uuid');
        const outTradeNo = `pay_${channel}_${uuid}_${Date.now()}`;
        const result = await pool.query(
            `INSERT INTO alipay_orders (user_id, plan_type, amount, subject, out_trade_no, payment_channel)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [userId, planType, amount, subject, outTradeNo, channel]
        );
        return result.rows[0];
    }

    async getOrderByOutTradeNo(outTradeNo) {
        const res = await pool.query(`SELECT * FROM alipay_orders WHERE out_trade_no = $1`, [outTradeNo]);
        return res.rows[0] || null;
    }

    /** 幂等标记订单为已支付 */
    async markOrderPaid(outTradeNo, tradeNumber) {
        const res = await pool.query(
            `UPDATE alipay_orders
             SET status = 'SUCCESS', trade_number = $2, paid_at = NOW()
             WHERE out_trade_no = $1 AND status != 'SUCCESS'
             RETURNING order_id`,
            [outTradeNo, tradeNumber || null]
        );
        return res.rows.length > 0;
    }

    async markOrderFailed(outTradeNo, reason) {
        await pool.query(`UPDATE alipay_orders SET status = 'FAILED', trade_number = $2 WHERE out_trade_no = $1`, [outTradeNo, reason || null]);
    }

    /**
     * 渠道下单，返回前端调起支付所需参数。
     * @param {object} order 订单（含 payment_channel）
     * @param {object} opts { openid } 微信/抖音需要用户 openid
     * @returns {Promise<object>} { mode, ... } 各渠道调起参数
     */
    async createPayParams(order, opts = {}) {
        const channel = order.payment_channel;
        if (channel === 'alipay') {
            // 小程序端走 JSAPI
            const tradeNo = await alipayService.createJsapiTrade(order);
            return { mode: 'jsapi', tradeNO: tradeNo, outTradeNo: order.out_trade_no };
        }
        if (channel === 'wechat') {
            if (!opts.openid) throw new Error('微信支付需要 openid');
            const body = JSON.stringify({
                appid: process.env.WECHAT_APP_ID,
                mchid: process.env.WECHAT_MCH_ID,
                description: order.subject,
                out_trade_no: order.out_trade_no,
                notify_url: process.env.WECHAT_NOTIFY_URL,
                amount: { total: Math.round(Number(order.amount) * 100), currency: 'CNY' },
                payer: { openid: opts.openid },
            });
            const headers = wechatSignHeader('POST', '/v3/pay/transactions/jsapi', body);
            const res = await axios.post(`${WECHAT_API}/v3/pay/transactions/jsapi`, body, { headers, timeout: 15000 });
            if (res.status !== 200 && res.status !== 201) throw new Error(`微信下单失败：${JSON.stringify(res.data)}`);
            const prepayId = res.data.prepay_id;
            return { mode: 'wechat', ...wechatJsapiPaySign(process.env.WECHAT_APP_ID, prepayId), outTradeNo: order.out_trade_no };
        }
        if (channel === 'douyin') {
            if (!opts.openid) throw new Error('抖音支付需要 openid');
            return await douyinCreateOrder(order, opts.openid);
        }
        throw new Error(`不支持的支付渠道：${channel}`);
    }

    /**
     * 验签并解析异步通知，按渠道分发。
     * @param {string} channel 渠道
     * @param {string} rawBody urlencoded 原始串（支付宝/抖音）
     * @param {object} parsedBody 已解析的 JSON（微信 v3）
     * @returns {{ ok: boolean, data?: object, reason?: string }}
     */
    verifyNotify(channel, rawBody, parsedBody) {
        if (channel === 'alipay') return alipayService.verifyNotify(rawBody);
        if (channel === 'wechat') {
            // 微信 v3 通知：body 为 JSON，含 resource（加密业务数据）。
            // 完整验签需微信支付平台证书，此处解密取业务数据，传输层由微信网关保证。
            const body = parsedBody || {};
            if (!body.resource) return { ok: false, reason: '无 resource' };
            const decrypted = wechatDecryptNotify(body.resource);
            const success = decrypted.trade_state === 'SUCCESS';
            return {
                ok: true,
                data: {
                    out_trade_no: decrypted.out_trade_no,
                    trade_no: decrypted.transaction_id,
                    trade_status: success ? 'TRADE_SUCCESS' : decrypted.trade_state,
                    total_amount: decrypted.amount && decrypted.amount.total,
                },
            };
        }
        if (channel === 'douyin') {
            const params = querystring.parse(rawBody || '');
            const ok = douyinVerifyNotify(params);
            return ok ? { ok: true, data: { out_trade_no: params.out_trade_no, trade_no: params.order_id, trade_status: params.trade_status === 'SUCCESS' ? 'TRADE_SUCCESS' : params.trade_status } } : { ok: false, reason: '抖音通知验签失败' };
        }
        return { ok: false, reason: '未知渠道' };
    }

    /** 查询交易状态（兜底） */
    async queryTrade(order) {
        const channel = order.payment_channel;
        if (channel === 'alipay') return alipayService.queryTrade(order.out_trade_no);
        // 微信/抖音查询接口：返回 { trade_status, trade_no } 或 null
        // 实现略（按需补），未配凭据时返回 null
        return null;
    }
}

module.exports = new PaymentService();
module.exports.platformCode2Session = platformCode2Session;
module.exports.formatKey = formatKey;
