// 全量 scope 清单 — 与后端 pluginTokenService.SCOPES 保持一致
export const SCOPES = ['profile:read', 'preferences:read', 'data:push'];

// Scope → 中文说明徽章（授权页与卡片共用）
const SCOPE_LABELS: Record<string, string> = {
  'profile:read': '基本信息（昵称/头像/年龄段）',
  'preferences:read': '择偶偏好（目标/生活方式/理想型）',
  'data:push': '向龙虾档案推送兴趣数据',
};

export function scopeLabel(scope: string): string {
  return SCOPE_LABELS[scope] || scope;
}

export function ScopeBadges({ scopes }: { scopes: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {scopes.map(scope => (
        <span key={scope} className="px-2 py-1 rounded-lg bg-[#4ECDC4]/20 text-[#4ECDC4] text-xs font-bold">
          {scopeLabel(scope)}
        </span>
      ))}
    </div>
  );
}
