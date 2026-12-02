// 平台判定：根据当前构建端返回支付渠道与支付调起方式
// uni-app 条件编译在打包时生效，运行时用此模块统一决策

let _platform = '';

/**
 * 获取当前运行端与支付渠道。
 * - 支付宝小程序 → channel=alipay
 * - 微信小程序 → channel=wechat
 * - 抖音小程序 → channel=douyin
 * - H5 → channel=alipay（H5 走支付宝网站支付，需后端按 UA 自适应）
 */
export function getPlatform() {
  if (_platform) return _platform;
  // #ifdef MP-ALIPAY
  _platform = 'alipay';
  // #endif
  // #ifdef MP-WEAPP
  _platform = 'weapp';
  // #endif
  // #ifdef MP-TT
  _platform = 'tt';
  // #endif
  // #ifndef MP-ALIPAY || MP-WEAPP || MP-TT
  _platform = 'h5';
  // #endif
  return _platform;
}

/**
 * 返回后端支付渠道标识。
 */
export function getPaymentChannel() {
  const p = getPlatform();
  if (p === 'weapp') return 'wechat';
  if (p === 'tt') return 'douyin';
  return 'alipay';
}

/**
 * 返回后端下单 mode 参数。
 * 小程序统一走 jsapi；H5 走 auto（按 UA 自适应 PC/WAP）。
 */
export function getPayMode() {
  const p = getPlatform();
  if (p === 'h5') return 'auto';
  return 'jsapi';
}

/**
 * 是否小程序端（需要 openid 才能支付）。
 */
export function isMiniapp() {
  return ['alipay', 'weapp', 'tt'].includes(getPlatform());
}
