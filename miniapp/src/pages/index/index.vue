<template>
  <view class="page">
    <view class="header">
      <text class="title">💎 龙虾会员</text>
    </view>

    <!-- 当前状态 -->
    <view v-if="subscription" class="status-card">
      <text class="status-label">当前状态</text>
      <view class="status-row">
        <text class="status-badge" :class="statusClass">{{ planName }}</text>
        <text v-if="daysRemaining > 0" class="remain">剩余 {{ daysRemaining }} 天</text>
      </view>
    </view>

    <!-- 套餐列表 -->
    <text class="section-title">选择会员计划</text>
    <view v-for="plan in paidPlans" :key="plan.type" class="plan-card" :class="{ current: subscription?.plan_type === plan.type }">
      <view class="plan-head">
        <view>
          <text class="plan-name">{{ plan.name }}</text>
          <text class="plan-duration">{{ plan.duration }}</text>
        </view>
        <view class="plan-price">
          <text class="price">¥{{ plan.price }}</text>
          <text class="unit">{{ unitLabel(plan.type) }}</text>
        </view>
      </view>
      <view class="plan-stats">
        <view class="stat">
          <text class="stat-num">{{ plan.maxChatsPerDay }}</text>
          <text class="stat-label">对话/天</text>
        </view>
        <view class="stat">
          <text class="stat-num">{{ plan.maxIntrosPerMonth }}</text>
          <text class="stat-label">介绍/月</text>
        </view>
      </view>
      <view class="plan-features">
        <text v-for="(f, i) in plan.features" :key="i" class="feature">✓ {{ f }}</text>
      </view>
      <button
        class="btn"
        :class="{ disabled: isCurrent(plan) || upgrading }"
        :disabled="isCurrent(plan) || upgrading"
        @click="onUpgrade(plan)"
      >{{ isCurrent(plan) ? '当前计划' : (upgrading === plan.type ? '处理中...' : '立即升级') }}</button>
    </view>

    <!-- 未登录引导 -->
    <view v-if="!loggedIn" class="login-hint">
      <text>请先登录后购买会员</text>
      <button class="btn login-btn" @click="showLogin = true">登录</button>
    </view>
  </view>

  <!-- 登录弹层 -->
  <view v-if="showLogin" class="modal-mask" @click="showLogin = false">
    <view class="modal" @click.stop>
      <text class="modal-title">登录</text>
      <!-- 小程序三端一键登录 -->
      <!-- #ifdef MP-ALIPAY || MP-WEAPP || MP-TT -->
      <button class="btn one-tap" :disabled="logging" @click="doMiniappLogin">
        {{ logging ? '登录中...' : `${platformTitle}一键登录` }}
      </button>
      <text class="divider">或</text>
      <!-- #endif -->
      <!-- 邮箱登录（兜底） -->
      <input v-model="loginForm.email" class="input" placeholder="邮箱" />
      <input v-model="loginForm.password" class="input" placeholder="密码" password />
      <view class="modal-actions">
        <button class="btn cancel" @click="showLogin = false">取消</button>
        <button class="btn confirm" :disabled="logging" @click="doLogin">登录</button>
      </view>
    </view>
  </view>
</template>

<script>
import { getPlans, getSubscription, login, miniappLogin, createUpgradeOrder, getToken, setToken } from '@/utils/api.js';
import { getPaymentChannel, getPayMode, getPlatform } from '@/utils/platform.js';

export default {
  data() {
    return {
      plans: [],
      subscription: null,
      loading: true,
      upgrading: null,
      loggedIn: false,
      showLogin: false,
      loginForm: { email: '', password: '' },
      logging: false,
      platform: '',
      openid: '',
    };
  },
  computed: {
    paidPlans() {
      return this.plans.filter((p) => p.type !== 'free_trial');
    },
    planName() {
      const t = this.subscription?.plan_type;
      const map = { free_trial: '免费试用', monthly: '月度会员', quarterly: '季度会员', annual: '年度会员' };
      return map[t] || '未订阅';
    },
    statusClass() {
      const s = this.subscription?.status;
      if (s === 'active') return 'active';
      if (s === 'free_trial') return 'trial';
      return 'expired';
    },
    platformTitle() {
      const map = { alipay: '支付宝', weapp: '微信', tt: '抖音', h5: '' };
      return map[this.platform] || '';
    },
    daysRemaining() {
      const end = this.subscription?.paid_ends_at || this.subscription?.trial_ends_at;
      if (!end) return 0;
      return Math.max(0, Math.ceil((new Date(end).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    },
  },
  onLoad() {
    this.loggedIn = !!getToken();
    this.platform = getPlatform();
    this.openid = uni.getStorageSync('openid') || '';
    this.fetchData();
  },
  methods: {
    async doMiniappLogin() {
      this.logging = true;
      try {
        const code = await this.getPlatformLoginCode();
        if (!code) {
          uni.showToast({ title: '未获取到登录凭证', icon: 'none' });
          return;
        }
        const res = await miniappLogin(this.platform, code);
        if (res.token) {
          setToken(res.token);
          uni.setStorageSync('openid', res.openid || '');
          this.openid = res.openid || '';
          this.loggedIn = true;
          this.showLogin = false;
          this.fetchData();
          uni.showToast({ title: '登录成功', icon: 'success' });
        } else {
          uni.showToast({ title: res?.error?.message || '登录失败', icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: e?.error?.message || '登录失败', icon: 'none' });
      } finally {
        this.logging = false;
      }
    },
    // 各平台获取登录 code
    getPlatformLoginCode() {
      return new Promise((resolve) => {
        // #ifdef MP-ALIPAY
        my.getAuthCode({
          scopes: 'auth_base',
          success: (r) => resolve(r.authCode),
          fail: (err) => resolve(null),
        });
        // #endif
        // #ifdef MP-WEAPP
        wx.login({ success: (r) => resolve(r.code), fail: () => resolve(null) });
        // #endif
        // #ifdef MP-TT
        tt.login({ success: (r) => resolve(r.code), fail: () => resolve(null) });
        // #endif
        // #ifndef MP-ALIPAY || MP-WEAPP || MP-TT
        resolve(null);
        // #endif
      });
    },
    async fetchData() {
      try {
        const [plansRes] = await Promise.all([
          getPlans(),
          this.loggedIn ? getSubscription().catch(() => null) : Promise.resolve(null),
        ]);
        this.plans = plansRes.plans || [];
        this.subscription = this.loggedIn ? await this.fetchSub() : null;
      } catch (e) {
        console.error('fetch data error', e);
      } finally {
        this.loading = false;
      }
    },
    async fetchSub() {
      try {
        return await getSubscription();
      } catch (e) {
        return null;
      }
    },
    unitLabel(type) {
      return type === 'monthly' ? '/月' : type === 'quarterly' ? '/季' : '/年';
    },
    isCurrent(plan) {
      return this.subscription?.plan_type === plan.type;
    },
    async onUpgrade(plan) {
      if (!this.loggedIn) {
        this.showLogin = true;
        return;
      }
      this.upgrading = plan.type;
      try {
        // 后端多渠道下单：传 channel/mode/openid
        const channel = getPaymentChannel();
        const mode = getPayMode();
        const openid = this.openid || uni.getStorageSync('openid') || undefined;
        const res = await createUpgradeOrder(plan.type, { channel, mode, openid });

        if (res.redirectUrl) {
          // Web/支付宝网站支付：跳收银台（H5 端）
          window.location.href = res.redirectUrl;
        } else if (res.tradeNO || res.paySign || res.orderInfo) {
          // 小程序：序列化调起参数传给支付页
          const payParams = {
            tradeNO: res.tradeNO,
            timeStamp: res.timeStamp,
            nonceStr: res.nonceStr,
            package: res.package,
            signType: res.signType,
            paySign: res.paySign,
            orderInfo: res.orderInfo,
            order_id: res.order_id,
            order_token: res.order_token,
          };
          uni.navigateTo({
            url: `/pages/pay/pay?payParams=${encodeURIComponent(JSON.stringify(payParams))}&outTradeNo=${res.outTradeNo}&planType=${plan.type}`,
          });
        } else {
          uni.showToast({ title: '下单失败', icon: 'none' });
        }
      } catch (e) {
        console.error('create order error', e);
        uni.showToast({ title: e?.error || '下单失败，请重试', icon: 'none' });
      } finally {
        this.upgrading = null;
      }
    },
    async doLogin() {
      if (!this.loginForm.email || !this.loginForm.password) {
        uni.showToast({ title: '请输入邮箱和密码', icon: 'none' });
        return;
      }
      this.logging = true;
      try {
        const res = await login(this.loginForm.email, this.loginForm.password);
        if (res.token) {
          setToken(res.token);
          this.loggedIn = true;
          this.showLogin = false;
          this.loginForm = { email: '', password: '' };
          this.fetchData();
          uni.showToast({ title: '登录成功', icon: 'success' });
        } else {
          uni.showToast({ title: res?.error?.message || '登录失败', icon: 'none' });
        }
      } catch (e) {
        uni.showToast({ title: e?.error?.message || '登录失败', icon: 'none' });
      } finally {
        this.logging = false;
      }
    },
  },
};
</script>

<style>
.page { padding: 30rpx; }
.header { text-align: center; margin-bottom: 30rpx; }
.title { font-size: 48rpx; font-weight: bold; color: #FFD93D; }
.status-card { background: rgba(255,255,255,0.1); border-radius: 24rpx; padding: 24rpx; margin-bottom: 30rpx; border: 1rpx solid rgba(255,255,255,0.2); }
.status-label { font-size: 28rpx; color: #B0E0E6; }
.status-row { display: flex; align-items: center; justify-content: space-between; margin-top: 12rpx; }
.status-badge { padding: 8rpx 24rpx; border-radius: 999rpx; font-size: 26rpx; font-weight: bold; }
.status-badge.active { background: rgba(78,205,196,0.2); color: #4ECDC4; }
.status-badge.trial { background: rgba(255,217,61,0.2); color: #FFD93D; }
.status-badge.expired { background: rgba(255,107,107,0.2); color: #ff6b6b; }
.remain { color: #FFD93D; font-weight: bold; font-size: 26rpx; }
.section-title { font-size: 32rpx; font-weight: bold; color: #fff; margin-bottom: 20rpx; display: block; }
.plan-card { background: rgba(255,255,255,0.1); border-radius: 24rpx; padding: 30rpx; margin-bottom: 24rpx; border: 2rpx solid rgba(255,255,255,0.2); }
.plan-card.current { border-color: #4ECDC4; background: rgba(78,205,196,0.1); }
.plan-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24rpx; }
.plan-name { font-size: 34rpx; font-weight: bold; color: #fff; display: block; }
.plan-duration { font-size: 24rpx; color: #87CEEB; }
.plan-price { text-align: right; }
.price { font-size: 44rpx; font-weight: bold; color: #FFD93D; }
.unit { font-size: 22rpx; color: #87CEEB; }
.plan-stats { display: flex; gap: 20rpx; margin-bottom: 24rpx; }
.stat { background: rgba(255,255,255,0.05); border-radius: 16rpx; padding: 16rpx; flex: 1; text-align: center; }
.stat-num { font-size: 36rpx; font-weight: bold; color: #ff6b6b; display: block; }
.stat-label { font-size: 22rpx; color: #87CEEB; }
.plan-features { margin-bottom: 24rpx; }
.feature { font-size: 26rpx; color: #B0E0E6; display: block; line-height: 1.8; }
.btn { background: #FFD93D; color: #1a3a5c; border: none; border-radius: 999rpx; padding: 16rpx 40rpx; font-size: 30rpx; font-weight: bold; }
.btn.disabled { background: rgba(255,255,255,0.2); color: #87CEEB; }
.btn.cancel { background: rgba(255,255,255,0.1); color: #fff; flex: 1; }
.btn.confirm { background: #4ECDC4; color: #0d1f33; flex: 1; }
.login-hint { text-align: center; margin-top: 40rpx; color: #B0E0E6; font-size: 28rpx; }
.login-btn { margin-top: 24rpx; }
.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; }
.modal { background: #1a3a5c; border-radius: 24rpx; padding: 40rpx; width: 600rpx; }
.modal-title { font-size: 34rpx; font-weight: bold; color: #fff; display: block; margin-bottom: 24rpx; }
.input { background: rgba(255,255,255,0.1); border-radius: 16rpx; padding: 20rpx; color: #fff; font-size: 28rpx; margin-bottom: 20rpx; }
.modal-actions { display: flex; gap: 20rpx; margin-top: 12rpx; }
.btn.one-tap { background: #FFD93D; color: #1a3a5c; width: 100%; margin-bottom: 16rpx; }
.btn.one-tap[disabled] { background: rgba(255,255,255,0.2); color: #87CEEB; }
.divider { display: block; text-align: center; color: #87CEEB; font-size: 24rpx; margin-bottom: 20rpx; }
</style>
