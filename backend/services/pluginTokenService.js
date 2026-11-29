const crypto = require('crypto');

// Token lifetimes for the plugin OAuth2 flow
const CODE_TTL_MS = 10 * 60 * 1000;        // authorization code: 10 minutes
const ACCESS_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;   // access token: 7 days
const REFRESH_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000; // refresh token: 90 days

const SCOPES = ['profile:read', 'preferences:read', 'data:push'];

/**
 * Generate an opaque credential (`plg_`-prefixed for client ids, bare hex otherwise).
 * Values are stored hashed — plaintext is shown to the caller exactly once.
 */
function generateClientId() {
    return `plg_${crypto.randomBytes(16).toString('hex')}`;
}

function generateSecret() {
    return crypto.randomBytes(32).toString('hex');
}

function sha256(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
}

function verifySecret(plaintext, hash) {
    const candidate = sha256(plaintext);
    const a = Buffer.from(candidate, 'hex');
    const b = Buffer.from(hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Scope helpers — keep the grant whitelist strict
function parseScopes(scopeString) {
    if (!scopeString) return [];
    return scopeString.split(/[\s,]+/).filter(Boolean);
}

function isScopeSetValid(requested, granted) {
    return requested.every(s => granted.includes(s));
}

module.exports = {
    CODE_TTL_MS,
    ACCESS_TOKEN_TTL_MS,
    REFRESH_TOKEN_TTL_MS,
    SCOPES,
    generateClientId,
    generateSecret,
    sha256,
    verifySecret,
    parseScopes,
    isScopeSetValid
};
