export interface Plan {
  type: string;
  name: string;
  price: number;
  duration: string;
  maxChatsPerDay: number;
  maxIntrosPerMonth: number;
  features: string[];
}

interface PlanCardProps {
  plan: Plan;
  isCurrent: boolean;
  upgrading: boolean;
  onUpgrade: (planType: string) => void;
}

// One subscription plan tile: price, quotas, feature list, upgrade button
export function PlanCard({ plan, isCurrent, upgrading, onUpgrade }: PlanCardProps) {
  return (
    <div
      className={`bg-white/10 backdrop-blur-sm rounded-2xl p-5 border-2 transition-all ${
        isCurrent
          ? 'border-[#4ECDC4] bg-[#4ECDC4]/10'
          : 'border-white/20 hover:border-[#ff6b6b]/50'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xl font-bold text-white">{plan.name}</h3>
          <span className="text-[#87CEEB] text-sm">{plan.duration}</span>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-[#FFD93D]">¥{plan.price}</div>
          <div className="text-[#87CEEB] text-xs">
            {plan.type === 'monthly' ? '/月' : plan.type === 'quarterly' ? '/季' : '/年'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-white/5 rounded-lg p-2">
          <div className="text-[#ff6b6b] font-bold">{plan.maxChatsPerDay}</div>
          <div className="text-[#87CEEB] text-xs">对话/天</div>
        </div>
        <div className="bg-white/5 rounded-lg p-2">
          <div className="text-[#4ECDC4] font-bold">{plan.maxIntrosPerMonth}</div>
          <div className="text-[#87CEEB] text-xs">介绍/月</div>
        </div>
      </div>

      <ul className="space-y-1 mb-4">
        {plan.features.map((feature, i) => (
          <li key={i} className="text-[#B0E0E6] text-sm flex items-center">
            <span className="text-[#4ECDC4] mr-2">✓</span>
            {feature}
          </li>
        ))}
      </ul>

      <button
        onClick={() => onUpgrade(plan.type)}
        disabled={upgrading || isCurrent}
        className={`w-full py-3 rounded-xl font-bold transition-colors ${
          isCurrent
            ? 'bg-gray-500 text-gray-300 cursor-not-allowed'
            : 'bg-linear-to-r from-[#ff6b6b] to-[#ff8e53] hover:from-[#ff5252] hover:to-[#ff7b40] text-white'
        }`}
      >
        {upgrading ? '处理中...' : isCurrent ? '当前计划' : '立即升级'}
      </button>
    </div>
  );
}
