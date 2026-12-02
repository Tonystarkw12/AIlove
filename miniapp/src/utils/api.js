// API 封装：统一请求，自动携带 JWT
const API_BASE = 'https://loveai.201014.xyz/api';

function getToken() {
  return uni.getStorageSync('token') || '';
}

function setToken(token) {
  uni.setStorageSync('token', token);
}

function clearToken() {
  uni.removeStorageSync('token');
}

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) header['Authorization'] = `Bearer ${token}`;
    uni.request({
      url: API_BASE + url,
      method: options.method || 'GET',
      data: options.data,
      header,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          clearToken();
          reject(res.data);
        } else {
          reject(res.data);
        }
      },
      fail: reject,
    });
  });
}

// 账号登录，复用后端 JWT（后端 auth/login 用 email+password）
export function login(email, password) {
  return request('/auth/login', { method: 'POST', data: { email, password } });
}

// 小程序平台登录：用平台 code 换 JWT + openid
// platform: alipay | wechat | douyin
export function miniappLogin(platform, code) {
  return request('/auth/miniapp-login', { method: 'POST', data: { platform, code } });
}

// 当前订阅状态
export function getSubscription() {
  return request('/subscriptions/me');
}

// 套餐列表
export function getPlans() {
  return request('/subscriptions/plans');
}

// 创建支付订单（多渠道：传 channel 与 mode，可选 openid）
export function createUpgradeOrder(planType, { channel, mode, openid } = {}) {
  return request('/subscriptions/upgrade', {
    method: 'POST',
    data: { planType, channel, mode, openid },
  });
}

// 查询订单支付状态
export function getOrderStatus(outTradeNo) {
  return request(`/subscriptions/order/${outTradeNo}`);
}

export { getToken, setToken, clearToken, request, API_BASE };
