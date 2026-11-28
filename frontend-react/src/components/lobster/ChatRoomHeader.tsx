import type { LobsterChat } from './chatTypes';
import type { WsStatus } from '../../hooks/useLobsterChatSocket';

interface ChatRoomHeaderProps {
  chat: LobsterChat;
  isActive: boolean;
  wsStatus: WsStatus;
}

// Chat room header card: partner identity, live/ended badge, connection state,
// plus the compatibility analysis shown once the session has completed.
export function ChatRoomHeader({ chat, isActive, wsStatus }: ChatRoomHeaderProps) {
  return (
    <>
      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-white/20">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              🦞 {chat.other_lobster_name || '未知龙虾'}
            </h2>
            <p className="text-[#87CEEB] text-sm">与 {chat.other_owner_name} 的龙虾</p>
          </div>
          <div className="text-right">
            {isActive ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#4ECDC4]/20 text-[#4ECDC4] text-sm font-bold">
                <span className="w-2 h-2 bg-[#4ECDC4] rounded-full mr-2 animate-pulse"></span>
                正在对话...
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-gray-500/20 text-gray-400 text-sm font-bold">
                对话已结束
              </span>
            )}
            <div className="mt-1">
              <span className={`text-xs ${wsStatus === 'connected' ? 'text-[#4ECDC4]' : 'text-gray-500'}`}>
                {wsStatus === 'connected' ? '● 实时连接' : wsStatus === 'connecting' ? '○ 连接中...' : '○ 未连接'}
              </span>
            </div>
          </div>
        </div>
        {chat.compatibility_score && (
          <div className="mt-2 flex items-center">
            <span className="text-[#4ECDC4] font-bold">匹配度: {chat.compatibility_score}%</span>
          </div>
        )}
      </div>

      {/* Compatibility Analysis */}
      {chat.compatibility_analysis && chat.session_status === 'completed' && (
        <div className="bg-[#4ECDC4]/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-[#4ECDC4]/30">
          <h3 className="text-white font-bold mb-2">📊 匹配分析</h3>
          <p className="text-[#B0E0E6] text-sm">{chat.compatibility_analysis}</p>
        </div>
      )}
    </>
  );
}
