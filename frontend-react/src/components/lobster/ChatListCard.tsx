import type { LobsterChat } from './chatTypes';

interface ChatListCardProps {
  chat: LobsterChat;
  onOpen: (chatId: string) => void;
}

// One row in the chat list: partner + status + optional compatibility score
export function ChatListCard({ chat, onOpen }: ChatListCardProps) {
  return (
    <button
      onClick={() => onOpen(chat.chat_id)}
      className="w-full bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/15 transition-colors text-left"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-[#ff6b6b]/50 rounded-full flex items-center justify-center text-lg mr-3">
            🦞
          </div>
          <div>
            <h4 className="text-white font-bold">{chat.other_owner_name}</h4>
            <p className="text-[#87CEEB] text-xs">
              {chat.session_status === 'active' ? '正在对话...' :
               chat.outcome === 'recommended' ? '推荐认识' : '已结束'}
            </p>
          </div>
        </div>
        {chat.compatibility_score && (
          <span className="text-[#4ECDC4] font-bold">{chat.compatibility_score}%</span>
        )}
      </div>
    </button>
  );
}
