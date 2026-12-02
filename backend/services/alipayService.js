const crypto = require('crypto');
const querystring = require('querystring');
const axios = require('axios');
const pool = require('../db');

const GATEWAY_SANDBOX = 'https://openapi-sandbox.dl.alipaydev.com/gateway.do';
const GATEWAY_PROD = 'https://openapi.alipay.com/gateway.do';

/**
 * Alipay Service
 * 封装支付宝开放平台 RSA2 签名/验签、下单、查询与异步通知处理。
 * 覆盖三种支付产品：电脑网站支付(page.pay)、手机网站支付(wap.pay)、JSAPI支付(trade.create)。
 *
 * 安全红线（务必遵守）：
 * - 私钥仅存服务端，禁止下发给客户端、禁止记日志、禁止入公共仓库。
 * - 前台同步跳转结果不可信，仅作提示；支付成功以异步通知验签为准。
 * - 异步通知必须先验签再处理，处理需幂等。
 */

/** 将裸 base64 密钥包装为 PEM（若已是 PEM 则原样返回） */
function formatKey(raw, type) {
    if (!raw) return null;
    if (raw.includes('BEGIN')) return raw;
    const header = type === 'private' ? 'PRIVATE KEY' : 'PUBLIC KEY';
    const body = raw.replace(/\s+/g, '').match(/.{1,64}/g) || [];
    return `-----BEGIN ${header}-----\n${body.join('\n')}\n-----END ${header}-----`;
}

/** 时间戳格式：YYYY-MM-DD HH:mm:ss（UTC） */
function formatTimestamp(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

/**
 * 构建待签名字符串：按字典序升序，排除 sign/sign_type/空值，k=v 以 & 连接。
 * 值不做 URL 编码（支付宝签名规则）。
 */
function buildSignContent(params) {
    return Object.keys(params)
        .filter((k) => {
            const v = params[k];
            return v !== undefined && v !== null && v !== '' && k !== 'sign' && k !== 'sign_type';
        })
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join('&');
}

function sign(content, privateKey) {
    return crypto.createSign('RSA-SHA256').update(content, 'utf8').sign(privateKey, 'base64');
}

function verify(content, signature, publicKey) {
    return crypto.createVerify('RSA-SHA256').update(content, 'utf8').verify(publicKey, signature, 'base64');
}

class AlipayService {
    constructor() {
        this._reload();
    }

    /** 每次调用按需重新加载配置（便于 .env 变更后热更新） */
    _reload() {
        const appId = process.env.ALIPAY_APP_ID;
        const privateKey = process.env.ALIPAY_PRIVATE_KEY;
        const publicKey = process.env.ALIPAY_PUBLIC_KEY;
        this.appId = appId || '';
        this.gateway = process.env.ALIPAY_GATEWAY_URL || (process.env.ALIPAY_SANDBOX === 'true' ? GATEWAY_SANDBOX : GATEWAY_PROD);
        this.notifyUrl = process.env.ALIPAY_NOTIFY_URL || '';
        this.returnUrl = process.env.ALIPAY_RETURN_URL || '';
        this._privateKey = privateKey ? formatKey(privateKey, 'private') : null;
        this._publicKey = publicKey ? formatKey(publicKey, 'public') : null;
    }

    /** 支付宝集成是否已配置 */
    isConfigured() {
        this._reload();
        return Boolean(this.appId && this._privateKey && this._publicKey && this.notifyUrl);
    }

    /** 公共请求参数 */
    _commonParams(method, bizContent) {
        return {
            app_id: this.appId,
            method,
            format: 'JSON',
            charset: 'utf-8',
            sign_type: 'RSA2',
            timestamp: formatTimestamp(new Date()),
            version: '1.0',
            biz_content: JSON.stringify(bizContent),
        };
    }

    /**
     * 创建支付宝订单（落库，生成商户订单号 out_trade_no）
     * @param {string} userId
     * @param {string} planType
     * @param {number} amount 金额（元）
     * @param {string} subject 订单标题
     */
    async createOrder(userId, planType, amount, subject) {
        this._reload();
        const { v4: uuid } = require('uuid');
        const outTradeNo = `alipay_${uuid}_${Date.now()}`;
        const result = await pool.query(
            `INSERT INTO alipay_orders (user_id, plan_type, amount, subject, out_trade_no)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [userId, planType, amount, subject, outTradeNo]
        );
        return result.rows[0];
    }

    async getOrderByOutTradeNo(outTradeNo) {
        const res = await pool.query(`SELECT * FROM alipay_orders WHERE out_trade_no = $1`, [outTradeNo]);
        return res.rows[0] || null;
    }

    async getOrderByUserId(userId) {
        const res = await pool.query(`SELECT * FROM alipay_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`, [userId]);
        return res.rows[0] || null;
    }

    /**
     * 幂等标记订单为已支付：仅当状态非 SUCCESS 时更新，返回是否实际更新。
     * @returns {Promise<boolean>} true=本次激活了订单
     */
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
        await pool.query(
            `UPDATE alipay_orders SET status = 'FAILED', trade_number = $2 WHERE out_trade_no = $1`,
            [outTradeNo, reason || null]
        );
    }

    /**
     * 电脑网站支付：构造自动跳转的收银台 URL。
     * 前端拿到 payUrl 后 window.location.href 跳转，支付宝 302 到收银台。
     */
    buildPagePayUrl(order) {
        this._reload();
        const bizContent = {
            out_trade_no: order.out_trade_no,
            total_amount: Number(order.amount).toFixed(2),
            subject: order.subject,
            product_code: 'FAST_INSTANT_TRADE_PAY',
        };
        const params = this._commonParams('alipay.trade.page.pay', bizContent);
        if (this.notifyUrl) params.notify_url = this.notifyUrl;
        if (this.returnUrl) params.return_url = this.returnUrl;
        params.sign = sign(buildSignContent(params), this._privateKey);
        return `${this.gateway}?${querystring.stringify(params)}`;
    }

    /**
     * 手机网站支付：构造自动跳转的收银台 URL（product_code=QUICK_WAP_WAY）。
     */
    buildWapPayUrl(order) {
        this._reload();
        const bizContent = {
            out_trade_no: order.out_trade_no,
            total_amount: Number(order.amount).toFixed(2),
            subject: order.subject,
            product_code: 'QUICK_WAP_WAY',
        };
        const params = this._commonParams('alipay.trade.wap.pay', bizContent);
        if (this.notifyUrl) params.notify_url = this.notifyUrl;
        if (this.returnUrl) params.return_url = this.returnUrl;
        params.sign = sign(buildSignContent(params), this._privateKey);
        return `${this.gateway}?${querystring.stringify(params)}`;
    }

    /**
     * JSAPI 支付（支付宝小程序）：下单获取 trade_no，前端 my.tradePay({ tradeNO }) 调起。
     * 对响应做验签，确保来自支付宝。
     * @returns {Promise<string>} trade_no
     */
    async createJsapiTrade(order) {
        this._reload();
        const bizContent = {
            out_trade_no: order.out_trade_no,
            total_amount: Number(order.amount).toFixed(2),
            subject: order.subject,
        };
        const params = this._commonParams('alipay.trade.create', bizContent);
        params.sign = sign(buildSignContent(params), this._privateKey);

        const res = await axios.post(this.gateway, querystring.stringify(params), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 15000,
        });
        const data = res.data;
        const resp = data.alipay_trade_create_response;
        if (!resp) throw new Error('支付宝 JSAPI 下单失败：无响应体');
        if (resp.code !== '10000') throw new Error(`支付宝 JSAPI 下单失败：${resp.sub_msg || resp.msg || resp.code}`);

        // 响应验签
        const respContent = buildSignContent(resp);
        if (!verify(respContent, data.sign, this._publicKey)) {
            throw new Error('支付宝 JSAPI 响应验签失败');
        }
        return resp.trade_no;
    }

    /**
     * 主动查询交易状态（异步通知未达时兜底）。
     * @returns {Promise<object|null>} { trade_status, trade_no } 或 null
     */
    async queryTrade(outTradeNo) {
        this._reload();
        const params = this._commonParams('alipay.trade.query', { out_trade_no: outTradeNo });
        params.sign = sign(buildSignContent(params), this._privateKey);
        try {
            const res = await axios.post(this.gateway, querystring.stringify(params), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 15000,
            });
            const resp = res.data.alipay_trade_query_response;
            if (!resp || resp.code !== '10000') return null;
            return { trade_status: resp.trade_status, trade_no: resp.trade_no };
        } catch (err) {
            return null;
        }
    }

    /**
     * 验签并解析异步通知原始 body。
     * @param {string} rawBody application/x-www-form-urlencoded 原始请求体（必须用原始串验签）
     * @returns {{ ok: boolean, data?: object, reason?: string }}
     */
    verifyNotify(rawBody) {
        this._reload();
        // querystring.parse 保留字符串类型，避免数字被转换破坏验签
        const params = querystring.parse(rawBody);
        const signStr = params.sign;
        delete params.sign;
        delete params.sign_type;

        const content = buildSignContent(params);
        if (!verify(content, signStr, this._publicKey)) {
            return { ok: false, reason: '验签失败' };
        }
        // 校验 app_id 防伪造
        if (params.app_id !== this.appId) {
            return { ok: false, reason: 'app_id 不匹配' };
        }
        return { ok: true, data: params };
    }
}

module.exports = new AlipayService();
