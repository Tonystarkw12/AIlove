-- 为 users 表增加支付宝/抖音小程序登录字段
-- 支付宝用 user_id 作唯一标识，抖音用 open_id

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS alipay_openid VARCHAR(100) UNIQUE,
    ADD COLUMN IF NOT EXISTS alipay_nickname VARCHAR(100),
    ADD COLUMN IF NOT EXISTS alipay_avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS douyin_openid VARCHAR(100) UNIQUE,
    ADD COLUMN IF NOT EXISTS douyin_nickname VARCHAR(100),
    ADD COLUMN IF NOT EXISTS douyin_avatar_url TEXT;

COMMENT ON COLUMN users.alipay_openid IS '支付宝小程序用户唯一标识(user_id)，用于登录';
COMMENT ON COLUMN users.douyin_openid IS '抖音小程序用户 open_id，用于登录';

CREATE INDEX IF NOT EXISTS idx_users_alipay_openid ON users(alipay_openid);
CREATE INDEX IF NOT EXISTS idx_users_douyin_openid ON users(douyin_openid);
