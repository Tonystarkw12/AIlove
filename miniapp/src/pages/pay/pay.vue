<template>
  <view class="page">
    <view class="card">
      <text class="card-title">订单确认</text>
      <view class="row">
        <text class="label">会员套餐</text>
        <text class="value">{{ planName }}</text>
      </view>
      <view class="row">
        <text class="label">时长</text>
        <text class="value">{{ duration }}</text>
      </view>
      <view class="row">
        <text class="label">支付金额</text>
        <text class="price">¥{{ amount }}</text>
      </view>
      <view class="row">
        <text class="label">订单号</text>
        <text class="value">{{ outTradeNo }}</text>
      </view>
    </view>

    <view class="tip">
      <text>支付由对应平台安全收银台完成，支付成功后会员自动开通</text>
    </view>

    <button class="btn pay" :disabled="paying" @click="onPay">{{ paying ? '支付中...' : '确认支付' }}</button>
    <button class="btn cancel" @click="goBack">取消</button>
  </view>
</template>

<script>
import { getOrderStatus } from '@/utils/api.js';

export default {
  data() {
    return {
      payParams: null,
      outTradeNo: '',
      planType: '',
      paying: false,
    };
  },
  computed: {
    planName() {
      const map = { monthly: '月度会员', quarterly: '季度会员', annual: '年度会员' };
      return map[this.planType] || '会员订阅';
    },
    duration() {
      const map = { monthly: '30天', quarterly: '90天', annual: '365天' };
      return map[this.planType] || '';
    },
    amount() {
      const map = { monthly: '29', quarterly: '69', annual: '199' };
      return map[this.planType] || '';
    },
  },
  onLoad(query) {
    // 调起参数由上一页序列化传入（JSON 字符串）
    try {
      this.payParams = JSON.parse(query.payParams || '{}');
    } catch (e) {
      this.payParams = {};
    }
    this.outTradeNo = query.outTradeNo || this.payParams.outTradeNo || '';
    this.planType = query.planType || '';
  },
  methods: {
    onPay() {
      if (this.paying) return;
      this.paying = true;

      // #ifdef MP-ALIPAY
      my.tradePay({
        tradeNO: this.payParams.tradeNO,
        success: (res) => this.handleResult(res.resultCode === '9000'),
        fail: (err) => this.handleFail(err),
      });
      // #endif

      // #ifdef MP-WEAPP
      wx.requestPayment({
        timeStamp: this.payParams.timeStamp,
        nonceStr: this.payParams.nonceStr,
        package: this.payParams.package,
        signType: this.payParams.signType,
        paySign: this.payParams.paySign,
        success: () => this.handleResult(true),
        fail: (err) => this.handleFail(err),
      });
      // #endif

      // #ifdef MP-TT
      tt.pay({
        orderInfo: this.payParams.orderInfo || '',
        success: (res) => this.handleResult(res.errMsg === 'pay:ok'),
        fail: (err) => this.handleFail(err),
      });
      // #endif
    },
    handleResult(ok) {
      this.paying = false;
      if (ok) {
        uni.redirectTo({ url: `/pages/result/result?outTradeNo=${this.outTradeNo}` });
      } else {
        uni.showToast({ title: '支付未完成，请重试', icon: 'none' });
      }
    },
    handleFail(err) {
      console.error('pay fail', err);
      this.paying = false;
      uni.showToast({ title: '支付失败，请重试', icon: 'none' });
    },
    async goBack() {
      // 支付可能已成功，返回前先查一次状态
      try {
        const res = await getOrderStatus(this.outTradeNo);
        if (res?.status === 'SUCCESS') {
          uni.redirectTo({ url: `/pages/result/result?outTradeNo=${this.outTradeNo}` });
          return;
        }
      } catch (e) {
        // 忽略，直接返回
      }
      uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/index/index' }) });
    },
  },
};
</script>

<style>
.page { padding: 30rpx; }
.card { background: rgba(255,255,255,0.1); border-radius: 24rpx; padding: 30rpx; border: 1rpx solid rgba(255,255,255,0.2); }
.card-title { font-size: 34rpx; font-weight: bold; color: #fff; display: block; margin-bottom: 24rpx; }
.row { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid rgba(255,255,255,0.1); }
.row:last-child { border-bottom: none; }
.label { color: #87CEEB; font-size: 28rpx; }
.value { color: #fff; font-size: 28rpx; }
.price { color: #FFD93D; font-size: 32rpx; font-weight: bold; }
.tip { margin: 30rpx 0; color: #B0E0E6; font-size: 26rpx; line-height: 1.6; }
.btn { border: none; border-radius: 999rpx; padding: 20rpx 40rpx; font-size: 30rpx; font-weight: bold; margin-bottom: 20rpx; }
.btn.pay { background: #FFD93D; color: #1a3a5c; }
.btn.pay[disabled] { background: rgba(255,255,255,0.2); color: #87CEEB; }
.btn.cancel { background: rgba(255,255,255,0.1); color: #fff; }
</style>
