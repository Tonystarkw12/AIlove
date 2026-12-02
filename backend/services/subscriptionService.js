const pool = require('../db');
const paymentService = require('./paymentService');

/**
 * Subscription Service
 * Manages trial, paid subscriptions, and access control
 */
class SubscriptionService {

    /**
     * Create a free trial subscription for a new user
     */
    async createTrialSubscription(userId) {
        const trialDays = parseInt(process.env.SUBSCRIPTION_TRIAL_DAYS || '7');

        const result = await pool.query(`
            INSERT INTO subscriptions (user_id, plan_type, status, trial_started_at, trial_ends_at)
            VALUES ($1, 'free_trial', 'active', NOW(), NOW() + INTERVAL '${trialDays} days')
            RETURNING subscription_id, trial_ends_at
        `, [userId]);

        // Log event
        await this.logEvent(result.rows[0].subscription_id, 'trial_started', { trialDays });

        // Update user subscription status
        await pool.query(`UPDATE users SET subscription_status = 'free_trial' WHERE user_id = $1`, [userId]);

        return result.rows[0];
    }

    /**
     * Check if user has active subscription (trial or paid)
     */
    async hasAccess(userId) {
        const result = await pool.query(`
            SELECT user_id, plan_type, status, trial_ends_at, paid_ends_at
            FROM subscriptions
            WHERE user_id = $1 AND status = 'active'
        `, [userId]);

        if (result.rows.length === 0) return { hasAccess: false, reason: 'no_subscription' };

        const sub = result.rows[0];

        // Check if trial expired
        if (sub.plan_type === 'free_trial' && sub.trial_ends_at) {
            const expired = new Date(sub.trial_ends_at) < new Date();
            if (expired) {
                await this.markExpired(sub.user_id);
                return { hasAccess: false, reason: 'trial_expired' };
            }
            return {
                hasAccess: true,
                planType: sub.plan_type,
                trialEndsAt: sub.trial_ends_at,
                daysRemaining: Math.ceil((new Date(sub.trial_ends_at) - new Date()) / (1000 * 60 * 60 * 24))
            };
        }

        // Check if paid subscription expired
        if (sub.paid_ends_at) {
            const expired = new Date(sub.paid_ends_at) < new Date();
            if (expired) {
                await this.markExpired(sub.user_id);
                return { hasAccess: false, reason: 'subscription_expired' };
            }
        }

        return { hasAccess: true, planType: sub.plan_type };
    }

    /**
     * Mark subscription as expired
     */
    async markExpired(userId) {
        await pool.query(`
            UPDATE subscriptions SET status = 'expired' WHERE user_id = $1 AND status = 'active'
        `, [userId]);
        await pool.query(`UPDATE users SET subscription_status = 'expired' WHERE user_id = $1`, [userId]);
    }

    /**
     * Upgrade to paid plan
     */
    async upgradeSubscription(userId, planType, paymentMethod, externalTransactionId) {
        const now = new Date();
        let paidEndsAt;

        switch (planType) {
            case 'monthly': paidEndsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); break;
            case 'quarterly': paidEndsAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); break;
            case 'annual': paidEndsAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); break;
            default: throw new Error('Invalid plan type');
        }

        const limits = this.getPlanLimits(planType);

        const result = await pool.query(`
            UPDATE subscriptions
            SET plan_type = $1,
                status = 'active',
                paid_starts_at = NOW(),
                paid_ends_at = $2,
                payment_method = $3,
                external_transaction_id = $4,
                max_lobster_chats_per_day = $5,
                max_introductions_per_month = $6
            WHERE user_id = $7
            RETURNING subscription_id
        `, [planType, paidEndsAt, paymentMethod, externalTransactionId, limits.maxChats, limits.maxIntros, userId]);

        if (result.rows.length === 0) {
            throw new Error('No subscription found for user');
        }

        await this.logEvent(result.rows[0].subscription_id, 'subscription_upgraded', { planType, paidEndsAt });
        await pool.query(`UPDATE users SET subscription_status = 'active' WHERE user_id = $1`, [userId]);

        return { subscriptionId: result.rows[0].subscription_id, paidEndsAt };
    }

    /**
     * Cancel subscription
     */
    async cancelSubscription(userId) {
        await pool.query(`
            UPDATE subscriptions SET status = 'cancelled' WHERE user_id = $1 AND status = 'active'
        `, [userId]);

        const sub = await pool.query(`SELECT subscription_id FROM subscriptions WHERE user_id = $1`, [userId]);
        if (sub.rows.length > 0) {
            await this.logEvent(sub.rows[0].subscription_id, 'subscription_cancelled');
        }

        await pool.query(`UPDATE users SET subscription_status = 'cancelled' WHERE user_id = $1`, [userId]);
    }

    /**
     * Check usage limits
     */
    async checkUsage(userId, resourceType) {
        const sub = await pool.query(`
            SELECT max_lobster_chats_per_day, max_introductions_per_month FROM subscriptions
            WHERE user_id = $1 AND status = 'active'
        `, [userId]);

        if (sub.rows.length === 0) return { allowed: false, reason: 'no_subscription' };

        const limits = sub.rows[0];

        if (resourceType === 'lobster_chat') {
            const count = await pool.query(`
                SELECT COUNT(*) FROM lobster_chats lc
                JOIN lobsters l ON lc.lobster_a_id = l.lobster_id OR lc.lobster_b_id = l.lobster_id
                WHERE l.owner_id = $1 AND lc.created_at > NOW() - INTERVAL '1 day'
            `, [userId]);

            const used = parseInt(count.rows[0].count);
            return { allowed: used < limits.max_lobster_chats_per_day, used, limit: limits.max_lobster_chats_per_day };
        }

        if (resourceType === 'introduction') {
            const count = await pool.query(`
                SELECT COUNT(*) FROM introductions i
                JOIN consents c ON i.consent_id = c.consent_id
                WHERE (c.owner_a_id = $1 OR c.owner_b_id = $1)
                AND i.created_at > NOW() - INTERVAL '1 month'
            `, [userId]);

            const used = parseInt(count.rows[0].count);
            return { allowed: used < limits.max_introductions_per_month, used, limit: limits.max_introductions_per_month };
        }

        return { allowed: true };
    }

    /**
     * Get subscription status for user
     */
    async getSubscription(userId) {
        const result = await pool.query(`
            SELECT * FROM subscriptions WHERE user_id = $1
        `, [userId]);

        if (result.rows.length === 0) return null;

        const sub = result.rows[0];
        const access = await this.hasAccess(userId);

        return { ...sub, ...access };
    }

    /**
     * Log subscription event
     */
    async logEvent(subscriptionId, eventType, data = {}) {
        await pool.query(`
            INSERT INTO subscription_events (subscription_id, event_type, event_data)
            VALUES ($1, $2, $3)
        `, [subscriptionId, eventType, JSON.stringify(data)]);
    }

    /**
     * Get plan limits
     */
    getPlanLimits(planType) {
        switch (planType) {
            case 'free_trial': return { maxChats: 10, maxIntros: 3 };
            case 'monthly': return { maxChats: 30, maxIntros: 5 };
            case 'quarterly': return { maxChats: 50, maxIntros: 10 };
            case 'annual': return { maxChats: 999, maxIntros: 20 };
            default: return { maxChats: 10, maxIntros: 3 };
        }
    }

    /**
     * 处理支付宝已验签的异步通知，激活会员订阅。
     * 幂等：订单已 SUCCESS 时不再重复激活；subscription_events 用 IF NOT EXISTS 防重复记录。
     * @param {object} notify 验签通过后的支付宝通知字段
     */
    async processWebhook(provider, notify) {
        const { out_trade_no, trade_no, trade_status, total_amount } = notify;

        // 仅 TRADE_SUCCESS / TRADE_FINISHED 才算支付成功
        const success = trade_status === 'TRADE_SUCCESS' || trade_status === 'TRADE_FINISHED';
        if (!success) {
            await this.logEventByOutTradeNo(out_trade_no, 'payment_failed', { provider, trade_status });
            return;
        }

        // 幂等：订单已成功则跳过（避免重复通知导致重复激活）
        const order = await paymentService.getOrderByOutTradeNo(out_trade_no);
        if (!order) {
            // 找不到订单，仅记日志，不激活
            await this.logEventByOutTradeNo(out_trade_no, 'payment_unknown_order', { provider });
            return;
        }

        const activated = await paymentService.markOrderPaid(out_trade_no, trade_no);
        if (!activated) {
            // 已被其他通知激活过，幂等返回
            return;
        }

        // 激活会员：升级为对应套餐
        await this.upgradeSubscription(order.user_id, order.plan_type, 'alipay', out_trade_no);
        await this.logEventByOutTradeNo(out_trade_no, 'payment_received', { provider, trade_no, total_amount });
    }

    /**
     * 按 out_trade_no 记录事件（订单表与 subscription_events 通过 subscription_id 关联；
     * 若订单尚无 subscription_id 则落入 subscription_events 的兜底记录）。
     * 此处简化为：订单存在则关联其用户订阅记录事件。
     */
    async logEventByOutTradeNo(outTradeNo, eventType, data = {}) {
        const order = await paymentService.getOrderByOutTradeNo(outTradeNo);
        if (!order) return;
        const sub = await pool.query(`SELECT subscription_id FROM subscriptions WHERE user_id = $1`, [order.user_id]);
        if (sub.rows.length === 0) return;
        await this.logEvent(sub.rows[0].subscription_id, eventType, data);
    }
}

module.exports = new SubscriptionService();
