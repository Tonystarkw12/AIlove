-- 支付宝支付订单表：记录每笔支付订单，支持幂等与交易号追溯
CREATE TABLE IF NOT EXISTS alipay_orders (
    order_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    plan_type       VARCHAR(20) NOT NULL,
    amount          DECIMAL(10,2) NOT NULL,
    subject         VARCHAR(200),
    out_trade_no    VARCHAR(64) NOT NULL UNIQUE,
    trade_number    VARCHAR(64),
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    pay_url         TEXT,
    paid_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alipay_orders_user ON alipay_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_alipay_orders_status ON alipay_orders(status);
CREATE INDEX IF NOT EXISTS idx_alipay_orders_trade_no ON alipay_orders(trade_number);

COMMENT ON TABLE alipay_orders IS '支付宝支付订单：out_trade_no 唯一约束保证幂等，status 驱动支付状态机';

-- updated_at 自动维护触发器
CREATE OR REPLACE FUNCTION set_timestamp_alipay_orders() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_alipay_orders ON alipay_orders;
CREATE TRIGGER trg_update_alipay_orders BEFORE UPDATE ON alipay_orders
    FOR EACH ROW EXECUTE FUNCTION set_timestamp_alipay_orders();
