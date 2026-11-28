import { useEffect, useRef } from 'react';
import type { ChatMessage } from './chatTypes';

interface MessageListProps {
  messages: ChatMessage[];
  isActive: boolean;
}

// Scrolling conversation transcript with auto-scroll to newest message
export function MessageList({ messages, isActive }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
      <h3 className="text-white font-bold mb-3">龙虾对话</h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {messages.length > 0 ? (
          messages.map((msg, i) => (
            <div
              key={i}
              className={`p-3 rounded-xl ${
                msg.sender === 'a'
                  ? 'bg-[#ff6b6b]/20 ml-8'
                  : msg.sender === 'b'
                  ? 'bg-[#4ECDC4]/20 mr-8'
                  : 'bg-gray-500/20 text-center text-xs'
              }`}
            >
              <p className="text-[#B0E0E6] text-sm">{msg.content}</p>
              <p className="text-[#87CEEB] text-xs mt-1">
                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : ''}
              </p>
            </div>
          ))
        ) : (
          <p className="text-[#87CEEB] text-center py-8">
            {isActive ? '等待龙虾开始对话...' : '暂无对话记录'}
          </p>
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
