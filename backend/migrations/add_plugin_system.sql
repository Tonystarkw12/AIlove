-- Plugin system: user-registrable third-party integrations with OAuth2
-- authorization-code flow. Additive only (CREATE TABLE IF NOT EXISTS).
--
-- plugins                — registry (developer-facing, sandbox → pending → published)
-- plugin_installations   — per-user authorization grants (token hashes at rest)
-- oauth_authorization_codes — one-time short-TTL codes from the consent step
-- plugin_data_points     — structured social-platform facts pushed by plugins

CREATE TABLE IF NOT EXISTS plugins (
    plugin_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(64) UNIQUE NOT NULL,
    developer_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon_url TEXT NOT NULL DEFAULT '',
    homepage_url TEXT NOT NULL DEFAULT '',
    redirect_uris TEXT[] NOT NULL,
    data_scopes TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'sandbox'
        CHECK (status IN ('sandbox', 'pending', 'published', 'rejected')),
    client_id VARCHAR(64) UNIQUE NOT NULL,
    client_secret_hash VARCHAR(64) NOT NULL,
    review_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plugin_installations (
    installation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plugin_id UUID NOT NULL REFERENCES plugins(plugin_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    access_token_hash VARCHAR(64) NOT NULL,
    refresh_token_hash VARCHAR(64),
    scopes TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(16) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked')),
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    UNIQUE (plugin_id, user_id)
);

CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
    code_hash VARCHAR(64) PRIMARY KEY,
    plugin_id UUID NOT NULL REFERENCES plugins(plugin_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    redirect_uri TEXT NOT NULL,
    scopes TEXT[] NOT NULL DEFAULT '{}',
    used BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS plugin_data_points (
    point_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plugin_id UUID NOT NULL REFERENCES plugins(plugin_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category VARCHAR(30) NOT NULL
        CHECK (category IN ('music', 'reading', 'sports', 'gaming', 'food', 'travel', 'work', 'other')),
    content VARCHAR(500) NOT NULL,
    confidence FLOAT NOT NULL DEFAULT 0.8 CHECK (confidence BETWEEN 0 AND 1),
    pushed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (plugin_id, user_id, category, content)
);

CREATE INDEX IF NOT EXISTS idx_plugin_data_user ON plugin_data_points(user_id);
CREATE INDEX IF NOT EXISTS idx_installations_token ON plugin_installations(access_token_hash);
