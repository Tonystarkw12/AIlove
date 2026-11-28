import type { Subscription } from './lobsterTypes';

interface LobsterSubscriptionCardProps {
  subscription: Subscription;
  trialCountdown: string;
  daysRemaining: number | null;
}

// "订阅状态" card: plan label + live countdown + manage/upgrade link
export function LobsterSubscriptionCard({ subscription, trialCountdown, daysRemaining }: LobsterSubscriptionCardProps) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-white/20">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[#B0E0E6] text-sm">
            {subscription.plan_type === 'free_trial' ? '免费试用' :
             subscription.plan_type === 'monthly' ? '月度会员' :
             subscription.plan_type === 'quarterly' ? '季度会员' :
             subscription.plan_type === 'annual' ? '年度会员' : '付费会员'}
          </span>
          {trialCountdown && (
            <div className="text-[#ff6b6b] font-bold text-lg">
              {subscription.plan_type === 'free_trial' ? '试用剩余 ' : '剩余 '}{trialCountdown}
            </div>
          )}
          {daysRemaining !== null && daysRemaining > 0 && !trialCountdown && (
            <div className="text-[#ff6b6b] font-bold text-lg">
              剩余 {daysRemaining} 天
            </div>
          )}
        </div>
        <a href="/subscription" className="bg-[#ff6b6b] hover:bg-[#ff5252] text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors">
          {subscription.plan_type === 'free_trial' ? '升级会员' : '管理订阅'}
        </a>
      </div>
    </div>
  );
}
