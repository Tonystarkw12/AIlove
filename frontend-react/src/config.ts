// API Configuration - detect production domain
const isProduction = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';

// In production (loveai.201014.xyz), use relative URLs so nginx can proxy to backend
const apiBase = isProduction ? '/api' : 'http://192.168.0.14:3052/api';
const wsBase = isProduction ? (window.location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + window.location.host : 'ws://192.168.0.14:3052';

// Allow override via Vite env vars
export const API_BASE_URL = import.meta.env.VITE_API_URL || apiBase;
export const WS_OWNER_URL = (import.meta.env.VITE_WS_URL || wsBase) + '/ws/owner';

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    WECHAT_LOGIN: '/auth/wechat-login',
  },
  USERS: {
    STATUS: '/users/me/status',
    PROFILE: '/users/me/profile',
    MATCH: '/users/me/match',
    AVATAR: '/users/me/avatar',
    ASSIGN_POKEMON: '/users/me/assign-pokemon',
  },
  MAP: {
    NEARBY: '/map/nearby',
    UPDATE_LOCATION: '/map/update-location',
  },
  CHAT: {
    MESSAGES: '/chat',
    SEND: '/chat/send',
  },
  COMMUNITY: {
    PHOTOS: '/community/photos',
    UPLOAD: '/community/upload-photo',
    LIKE: (photoId: string) => `/community/photos/${photoId}/like`,
  },
  POKEBALL: {
    BALANCE: '/pokeball/balance',
    HISTORY: '/pokeball/history',
    RECHARGE: '/pokeball/recharge',
    CONSUME: '/pokeball/consume',
    CONFIRM_PAYMENT: '/pokeball/confirm-payment',
  },
  RECOMMENDATIONS: '/recommendations',
} as const;
