const express = require('express');
const router = express.Router();
const subscriptionService = require('../services/subscriptionService');
const alipayService = require('../services/alipayService');
const paymentService = require('../services/paymentService');

// 套餐价格（元），与 /plans 接口保持一致
const PLAN_PRICE = { monthly: 29, quarterly: 69, annual: 199 };

// UA 判定移动设备（用于 PC/WAP 自适应）
function isMobileUA(ua) {
    if (!ua) return false;
    return /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|AlipayClient/i.test(ua);
}

const authenticate = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// GET /api/subscriptions/me - Get current subscription status
router.get('/me', authenticate, async (req, res) => {
    try {
        const sub = await subscriptionService.getSubscription(req.userId);
        if (!sub) return res.json({ plan: 'none', status: 'none' });
        res.json(sub);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch subscription' });
    }
});

// POST /api/subscriptions/start-trial - Start free trial
router.post('/start-trial', authenticate, async (req, res) => {
    try {
        const existing = await subscriptionService.getSubscription(req.userId);
        if (existing && existing.status === 'active') {
            return res.json({ message: 'Already have an active subscription', subscription: existing });
        }

        const sub = await subscriptionService.createTrialSubscription(req.userId);
        res.status(201).json({ message: 'Free trial started', ...sub });
    } catch (err) {
        res.status(500).json({ error: 'Failed to start trial' });
    }
});

// POST /api/subscriptions/upgrade - 创建支付订单并返回支付调起参数
// channel: alipay(默认) | wechat | douyin
// mode:   page(电脑网站) | wap(手机网站) | jsapi(小程序) | auto(按UA自适应)
// opts:   { openid } 微信/抖音小程序支付需要
router.post('/upgrade', authenticate, async (req, res) => {
    try {
        const { planType, channel = 'alipay', mode = 'auto', openid } = req.body || {};
        const price = PLAN_PRICE[planType];
        if (!price) return res.status(400).json({ error: 'Invalid plan type' });

        // 检查渠道配置
        if (!paymentService.isConfigured(channel)) {
            return res.status(503).json({ error: `${channel} 支付未配置` });
        }

        const subject = `龙虾会员-${planType}订阅`;
        const order = await paymentService.createOrder(req.userId, planType, price, subject, channel);

        // 支付宝：Web 端走收银台跳转，小程序走 JSAPI
        if (channel === 'alipay') {
            if (mode === 'jsapi') {
                const tradeNo = await alipayService.createJsapiTrade(order);
                return res.json({ mode: 'jsapi', tradeNO: tradeNo, outTradeNo: order.out_trade_no });
            }
            const mobile = mode === 'wap' || (mode === 'auto' && isMobileUA(req.headers['user-agent']));
            const payUrl = mobile ? alipayService.buildWapPayUrl(order) : alipayService.buildPagePayUrl(order);
            return res.json({
                mode: mobile ? 'wap' : 'page',
                redirectUrl: payUrl,
                outTradeNo: order.out_trade_no,
            });
        }

        // 微信/抖音小程序：统一下单返回调起参数
        const payParams = await paymentService.createPayParams(order, { openid });
        const m = channel === 'wechat' ? 'wechat' : 'douyin';
        return res.json({ mode: m, ...payParams, outTradeNo: order.out_trade_no });
    } catch (err) {
        console.error('Upgrade error:', err.message);
        res.status(500).json({ error: 'Failed to create payment order' });
    }
});

// POST /api/subscriptions/cancel - Cancel subscription
router.post('/cancel', authenticate, async (req, res) => {
    try {
        await subscriptionService.cancelSubscription(req.userId);
        res.json({ message: 'Subscription cancelled' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to cancel subscription' });
    }
});

// POST /api/subscriptions/webhook - 支付异步通知（多渠道）
// 各渠道 notify_url 指向对应子路径，验签通过后激活会员
router.post('/webhook', async (req, res) => {
    // 默认支付宝：表单，rawBody 验签
    try {
        if (!alipayService.isConfigured()) {
            return res.status(503).json({ error: 'Payment webhook verification is not configured' });
        }
        const verified = alipayService.verifyNotify(req.rawBody);
        if (!verified.ok) {
            console.warn('Alipay webhook verify failed:', verified.reason);
            return res.status(400).send('failure');
        }
        const notify = verified.data;
        await subscriptionService.processWebhook('alipay', notify);
        return res.send('success');
    } catch (err) {
        console.error('Alipay webhook error:', err.message);
        return res.status(500).send('failure');
    }
});

// POST /api/subscriptions/webhook/wechat - 微信支付异步通知（JSON，v3 解密）
router.post('/webhook/wechat', async (req, res) => {
    try {
        if (!paymentService.isConfigured('wechat')) {
            return res.status(503).json({ error: 'Wechat payment not configured' });
        }
        const verified = paymentService.verifyNotify('wechat', '', req.body);
        if (!verified.ok) {
            console.warn('Wechat webhook verify failed:', verified.reason);
            return res.status(400).json({ error: verified.reason });
        }
        await subscriptionService.processWebhook('wechat', verified.data);
        return res.send({ code: 'SUCCESS', message: '成功' });
    } catch (err) {
        console.error('Wechat webhook error:', err.message);
        return res.status(500).json({ error: 'failure' });
    }
});

// POST /api/subscriptions/webhook/douyin - 抖音支付异步通知（表单，MD5 验签）
router.post('/webhook/douyin', async (req, res) => {
    try {
        if (!paymentService.isConfigured('douyin')) {
            return res.status(503).json({ error: 'Douyin payment not configured' });
        }
        const verified = paymentService.verifyNotify('douyin', req.rawBody, null);
        if (!verified.ok) {
            console.warn('Douyin webhook verify failed:', verified.reason);
            return res.status(400).send('failure');
        }
        await subscriptionService.processWebhook('douyin', verified.data);
        return res.send({ code: 'SUCCESS', message: '成功' });
    } catch (err) {
        console.error('Douyin webhook error:', err.message);
        return res.status(500).send('failure');
    }
});

// GET /api/subscriptions/usage - Get current usage vs limits
router.get('/usage', authenticate, async (req, res) => {
    try {
        const chatUsage = await subscriptionService.checkUsage(req.userId, 'lobster_chat');
        const introUsage = await subscriptionService.checkUsage(req.userId, 'introduction');

        res.json({
            lobsterChats: chatUsage,
            introductions: introUsage
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch usage' });
    }
});

// GET /api/subscriptions/order/:outTradeNo - 查询支付订单状态（小程序支付后轮询）
router.get('/order/:outTradeNo', authenticate, async (req, res) => {
    try {
        const order = await paymentService.getOrderByOutTradeNo(req.params.outTradeNo);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        // 订单必须属于当前用户
        if (order.user_id !== req.userId) return res.status(403).json({ error: 'Forbidden' });

        // 若订单未成功，主动查询渠道兜底（防止异步通知未达）
        if (order.status !== 'SUCCESS') {
            const trade = await paymentService.queryTrade(order);
            if (trade && (trade.trade_status === 'TRADE_SUCCESS' || trade.trade_status === 'TRADE_FINISHED')) {
                await paymentService.markOrderPaid(order.out_trade_no, trade.trade_no);
                await subscriptionService.processWebhook(order.payment_channel, {
                    out_trade_no: order.out_trade_no,
                    trade_no: trade.trade_no,
                    trade_status: trade.trade_status,
                });
            }
        }

        const fresh = await alipayService.getOrderByOutTradeNo(order.out_trade_no);
        const sub = await subscriptionService.getSubscription(order.user_id);
        res.json({ status: fresh.status, subscription: sub });
    } catch (err) {
        console.error('Order status error:', err.message);
        res.status(500).json({ error: 'Failed to fetch order status' });
    }
});

// GET /api/subscriptions/plans - Get available plan details
router.get('/plans', (req, res) => {
    res.json({
        plans: [
            {
                type: 'free_trial',
                name: '免费试用',
                price: 0,
                duration: '7天',
                maxChatsPerDay: 10,
                maxIntrosPerMonth: 3,
                features: ['基础龙虾匹配', '有限对话次数', '3次介绍机会']
            },
            {
                type: 'monthly',
                name: '月度会员',
                price: 29,
                duration: '30天',
                maxChatsPerDay: 30,
                maxIntrosPerMonth: 5,
                features: ['优先匹配', '30次对话/天', '5次介绍/月', '完整个性定制']
            },
            {
                type: 'quarterly',
                name: '季度会员',
                price: 69,
                duration: '90天',
                maxChatsPerDay: 50,
                maxIntrosPerMonth: 10,
                features: ['优先匹配', '50次对话/天', '10次介绍/月', '完整个性定制', 'OpenClaw偏好收集']
            },
            {
                type: 'annual',
                name: '年度会员',
                price: 199,
                duration: '365天',
                maxChatsPerDay: 999,
                maxIntrosPerMonth: 20,
                features: ['无限对话', '20次介绍/月', '无限OpenClaw收集', '专属龙虾顾问']
            }
        ]
    });
});

module.exports = router;
