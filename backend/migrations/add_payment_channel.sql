-- 扩展 alipay_orders 为通用支付订单表，支持多支付渠道（alipay/wechat/douyin）
-- payment_channel 标识渠道，跨渠道隔离靠 (payment_channel, out_trade_no)

ALTER TABLE alipay_orders
    ADD COLUMN IF NOT EXISTS payment_channel VARCHAR(20) NOT NULL DEFAULT 'alipay';

CREATE INDEX IF NOT EXISTS idx_alipay_orders_channel ON alipay_orders(payment_channel);

-- 复合唯一约束：同一渠道下 out_trade_no 唯一（保留原全局唯一约束，新增渠道级约束用于幂等查询）
CREATE UNIQUE INDEX IF NOT EXISTS uq_alipay_orders_channel_trade_no
    ON alipay_orders(payment_channel, out_trade_no);

COMMENT ON COLUMN alipay_orders.payment_channel IS '支付渠道：alipay(支付宝)/wechat(微信)/douyin(抖音)';
