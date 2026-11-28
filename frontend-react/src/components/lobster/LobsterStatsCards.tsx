import type { Lobster, LobsterStats } from './lobsterTypes';

interface LobsterStatsCardsProps {
  stats: LobsterStats;
  lobster: Lobster | null;
}

// "龙虾数据" card: evaluated/chats/introductions counters + pending consents notice
export function LobsterStatsCards({ stats, lobster }: LobsterStatsCardsProps) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-white/20">
      <h2 className="text-lg font-bold text-white mb-3">龙虾数据</h2>
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-[#ff6b6b]">{lobster?.total_matches_evaluated || 0}</div>
          <div className="text-[#87CEEB] text-xs">已评估</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-[#4ECDC4]">{stats.activeChats}</div>
          <div className="text-[#87CEEB] text-xs">对话中</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-[#FFD93D]">{lobster?.total_introductions_facilitated || 0}</div>
          <div className="text-[#87CEEB] text-xs">已介绍</div>
        </div>
      </div>
      {stats.pendingConsents > 0 && (
        <div className="mt-3 bg-[#ff6b6b]/20 rounded-xl p-3 text-center">
          <span className="text-[#ff6b6b] font-bold">
            有 {stats.pendingConsents} 个待确认的微信交换请求
          </span>
          <a href="/consents" className="block mt-2 text-white underline">去处理 →</a>
        </div>
      )}
    </div>
  );
}
