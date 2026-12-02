<template>
  <view class="page">
    <view class="result-icon" :class="finalStatus === 'SUCCESS' ? 'success' : 'pending'">
      {{ finalStatus === 'SUCCESS' ? '✓' : '⏳' }}
    </view>
    <text class="result-title">{{ finalStatus === 'SUCCESS' ? '支付成功' : '支付处理中' }}</text>
    <text class="result-desc">{{ finalStatus === 'SUCCESS' ? '会员已开通，祝您使用愉快' : '正在确认支付结果，请稍候' }}</text>

    <view v-if="subscription" class="card">
      <view class="row">
        <text class="label">当前套餐</text>
        <text class="value">{{ planName }}</text>
      </view>
      <view class="row">
        <text class="label">到期时间</text>
        <text class="value">{{ paidEndsAt || '-' }}</text>
      </view>
    </view>

    <view v-if="finalStatus !== 'SUCCESS'" class="actions">
      <button class="btn primary" @click="checkAgain">刷新结果</button>
    </view>
    <view class="actions">
      <button class="btn" @click="goHome">返回首页</button>
    </view>
  </view>
</template>

<script>
import { getOrderStatus } from '@/utils/api.js';

export default {
  data() {
    return {
      outTradeNo: '',
      finalStatus: 'PENDING',
      subscription: null,
      timer: null,
    };
  },
  computed: {
    planName() {
      const t = this.subscription?.plan_type;
      const map = { monthly: '月度会员', quarterly: '季度会员', annual: '年度会员', free_trial: '免费试用' };
      return map[t] || '未订阅';
    },
    paidEndsAt() {
      const end = this.subscription?.paid_ends_at;
      if (!end) return null;
      return new Date(end).toLocaleString();
    },
  },
  onLoad(query) {
    this.outTradeNo = query.outTradeNo || '';
    this.checkStatus();
  },
  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },
  methods: {
    async checkStatus() {
      try {
        const res = await getOrderStatus(this.outTradeNo);
        this.finalStatus = res?.status || 'PENDING';
        this.subscription = res?.subscription || null;
        // 成功则停止轮询
        if (this.finalStatus === 'SUCCESS') {
          if (this.timer) { clearInterval(this.timer); this.timer = null; }
        } else {
          // 未成功，5 秒轮询（最多轮询若干次，防止无限轮询）
          if (!this.timer) {
            let count = 0;
            this.timer = setInterval(async () => {
              count++;
              if (count > 12) {
                clearInterval(this.timer);
                this.timer = null;
                return;
              }
              const r = await getOrderStatus(this.outTradeNo);
              this.finalStatus = r?.status || 'PENDING';
              this.subscription = r?.subscription || null;
              if (this.finalStatus === 'SUCCESS') {
                clearInterval(this.timer);
                this.timer = null;
              }
            }, 5000);
          }
        }
      } catch (e) {
        console.error('check status error', e);
      }
    },
    checkAgain() {
      this.checkStatus();
    },
    goHome() {
      uni.reLaunch({ url: '/pages/index/index' });
    },
  },
};
</script>

<style>
.page { padding: 60rpx 40rpx; text-align: center; }
.result-icon { font-size: 120rpx; font-weight: bold; margin-bottom: 30rpx; }
.result-icon.success { color: #4ECDC4; }
.result-icon.pending { color: #FFD93D; }
.result-title { font-size: 40rpx; font-weight: bold; color: #fff; display: block; margin-bottom: 16rpx; }
.result-desc { font-size: 28rpx; color: #B0E0E6; display: block; margin-bottom: 40rpx; }
.card { background: rgba(255,255,255,0.1); border-radius: 24rpx; padding: 24rpx; margin-bottom: 40rpx; border: 1rpx solid rgba(255,255,255,0.2); text-align: left; }
.row { display: flex; justify-content: space-between; padding: 12rpx 0; }
.label { color: #87CEEB; font-size: 28rpx; }
.value { color: #fff; font-size: 28rpx; }
.actions { margin-top: 20rpx; }
.btn { border: none; border-radius: 999rpx; padding: 20rpx 60rpx; font-size: 30rpx; font-weight: bold; margin: 8rpx auto; width: 80%; }
.btn.primary { background: #FFD93D; color: #1a3a5c; }
.btn { background: rgba(255,255,255,0.1); color: #fff; }
</style>
