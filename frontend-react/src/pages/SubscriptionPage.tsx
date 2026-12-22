import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { PlanCard } from '../components/subscription/PlanCard';
import type { Plan } from '../components/subscription/PlanCard';

const API_BASE = API_BASE_URL;

interface Subscription {
  plan_type: string;
  status: string;
  trial_ends_at: string | null;
  paid_ends_at: string | null;
  daysRemaining?: number;
}

export function SubscriptionPage() {
  const { token } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  useEffect(() => {
    // 支付宝支付完成后会同步跳回本页，先校验真实支付结果
    const params = new URLSearchParams(window.location.search);
    if (params.get('out_trade_no') || params.get('outTradeNo')) {
      checkPaymentResult();
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  // 支付成功后支付宝会同步跳回 return_url（携带 out_trade_no 等参数）。
  // 前台同步跳转结果不可信，必须调用订单查询接口确认真实支付结果。
  const checkPaymentResult = async () => {
    const params = new URLSearchParams(window.location.search);
    const outTradeNo = params.get('out_trade_no') || params.get('outTradeNo');
    if (!outTradeNo) return;
    try {
      const res = await axios.get(`${API_BASE}/subscriptions/order/${outTradeNo}`, authHeaders);
      if (res.data?.status === 'SUCCESS') {
        alert('支付成功，会员已开通！');
        window.history.replaceState({}, '', window.location.pathname);
        fetchData();
      } else {
        alert('支付处理中，请稍后在本页查看结果');
      }
    } catch (err) {
      console.error('Payment result check failed:', err);
    }
  };

  const fetchData = async () => {
    try {
      const [plansRes, subRes] = await Promise.all([
        axios.get(`${API_BASE}/subscriptions/plans`),
        axios.get(`${API_BASE}/subscriptions/me`, authHeaders).catch(() => null),
      ]);
      if (plansRes.data.plans) setPlans(plansRes.data.plans);
      if (subRes?.data) setSubscription(subRes.data);
    } catch (err) {
      console.error('Failed to fetch subscription data:', err);
    } finally {
      setLoading(false);
    }
  };

  const upgrade = async (planType: string) => {
    setUpgrading(planType);
    try {
      // 后端创建支付宝订单，返回收银台跳转 URL（PC/WAP 自适应）
      const res = await axios.post(`${API_BASE}/subscriptions/upgrade`, { planType }, authHeaders);
      const { redirectUrl } = res.data;
      if (redirectUrl) {
        // 跳转支付宝收银台，支付完成后由 return_url 同步跳回本页
        window.location.href = redirectUrl;
      } else {
        alert('升级失败，请稍后重试');
        setUpgrading(null);
      }
    } catch (err: unknown) {
      console.error('Upgrade failed:', err);
      alert('升级失败，请稍后重试');
      setUpgrading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#FFD93D]">会员加载中...</div>
      </div>
    );
  }

  const daysRemaining = subscription?.daysRemaining ?? (
    subscription?.trial_ends_at
      ? Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null
  );

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4 pb-20">
      <div className="max-w-md md:max-w-3xl mx-auto pt-4">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">💎</div>
          <h1 className="text-2xl font-bold text-white">龙虾会员</h1>
        </div>

        {/* Current Status */}
        {subscription && (
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-6 border border-white/20">
            <h2 className="text-lg font-bold text-white mb-2">当前状态</h2>
            <div className="flex items-center justify-between">
              <div>
                <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                  subscription.status === 'active' ? 'bg-[#4ECDC4]/20 text-[#4ECDC4]' :
                  subscription.status === 'free_trial' ? 'bg-[#FFD93D]/20 text-[#FFD93D]' :
                  'bg-[#ff6b6b]/20 text-[#ff6b6b]'
                }`}>
                  {subscription.plan_type === 'free_trial' ? '免费试用' :
                   subscription.plan_type === 'monthly' ? '月度会员' :
                   subscription.plan_type === 'quarterly' ? '季度会员' :
                   subscription.plan_type === 'annual' ? '年度会员' : '未订阅'}
                </span>
              </div>
              {daysRemaining !== null && daysRemaining > 0 && (
                <span className="text-[#FFD93D] font-bold">剩余 {daysRemaining} 天</span>
              )}
            </div>
          </div>
        )}

        {/* Plans */}
        <h2 className="text-xl font-bold text-white mb-4">选择会员计划</h2>
        <div className="space-y-4 md:grid md:grid-cols-3 md:gap-4 md:space-y-0 md:items-stretch">
          {plans.filter(p => p.type !== 'free_trial').map(plan => (
            <PlanCard
              key={plan.type}
              plan={plan}
              isCurrent={subscription?.plan_type === plan.type}
              upgrading={upgrading === plan.type}
              onUpgrade={upgrade}
            />
          ))}
        </div>

        {/* Value comparison */}
        <div className="mt-6 bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
          <h3 className="text-lg font-bold text-white mb-2">💡 省钱小贴士</h3>
          <div className="text-[#B0E0E6] text-sm space-y-1">
            <p>月度 ¥29/月 × 12 = ¥348/年</p>
            <p>年度 ¥199/年 = 立省 <span className="text-[#4ECDC4] font-bold">¥149</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
