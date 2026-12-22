import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { useLobsterChatSocket } from '../hooks/useLobsterChatSocket';
import { ChatListCard } from '../components/lobster/ChatListCard';
import { ChatRoomHeader } from '../components/lobster/ChatRoomHeader';
import { MessageList } from '../components/lobster/MessageList';
import { RespondActions } from '../components/lobster/RespondActions';
import type { ChatMessage, LobsterChat } from '../components/lobster/chatTypes';

const API_BASE = API_BASE_URL;

export function LobsterChatPage() {
  const { token } = useAuth();
  const [chats, setChats] = useState<LobsterChat[]>([]);
  const [selectedChat, setSelectedChat] = useState<LobsterChat | null>(null);
  const [loading, setLoading] = useState(true);
  const [chatStatus, setChatStatus] = useState<string>('');

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchChats = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/lobsters/me/chats`, authHeaders);
      setChats(res.data.chats || []);
    } catch (err) {
      console.error('Failed to fetch chats:', err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  const handleWsMessage = useCallback((msg: Record<string, unknown>) => {
    if (msg.type === 'lobster:message' && msg.chat_id === selectedChat?.chat_id) {
      setSelectedChat(prev => {
        if (!prev) return prev;
        const newMessage: ChatMessage = {
          sender: msg.sender as 'a' | 'b' | 'system',
          content: msg.content as string,
          timestamp: msg.timestamp as string
        };
        return { ...prev, messages: [...prev.messages, newMessage] };
      });
    } else if (msg.type === 'lobster:chat_started' && !selectedChat) {
      // Refresh chat list when a new chat starts
      fetchChats();
    } else if (msg.type === 'lobster:chat_ended' && msg.chat_id === selectedChat?.chat_id) {
      setChatStatus('ended');
      setSelectedChat(prev => prev ? { ...prev, session_status: 'completed' } : prev);
      fetchChats();
    } else if (msg.type === 'authenticated' || msg.type === 'subscribed') {
      // Expected messages, no action needed
    } else if (msg.type === 'active_chats') {
      // Could highlight active chats
    }
  }, [selectedChat?.chat_id, fetchChats]);

  const { wsStatus, subscribe } = useLobsterChatSocket(
    token,
    selectedChat?.chat_id,
    handleWsMessage
  );

  const openChat = async (chatId: string) => {
    try {
      const res = await axios.get(`${API_BASE}/lobsters/me/chats/${chatId}`, authHeaders);
      setSelectedChat(res.data.chat);
      setChatStatus(res.data.chat.session_status === 'active' ? 'active' : 'ended');

      // Subscribe to this chat via WebSocket
      subscribe(chatId);
    } catch (err) {
      console.error('Failed to open chat:', err);
    }
  };

  const respondToRecommendation = async (response: 'approved' | 'rejected') => {
    try {
      await axios.post(`${API_BASE}/lobsters/me/respond`, {
        chatId: selectedChat?.chat_id,
        response
      }, authHeaders);
      if (response === 'approved') {
        alert('已批准！等待对方确认后龙虾会帮你们交换微信号');
      }
      fetchChats();
      setSelectedChat(null);
    } catch (err) {
      alert('操作失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#ff6b6b]">加载中...</div>
      </div>
    );
  }

  if (selectedChat) {
    const isActive = selectedChat.session_status === 'active' || chatStatus === 'active';
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4 pb-20">
        <div className="max-w-md md:max-w-3xl mx-auto pt-4">
          <button
            onClick={() => { setSelectedChat(null); setChatStatus(''); }}
            className="text-[#87CEEB] mb-4 flex items-center"
          >
            ← 返回对话列表
          </button>

          <ChatRoomHeader chat={selectedChat} isActive={isActive} wsStatus={wsStatus} />

          {/* Conversation */}
          <MessageList messages={selectedChat.messages} isActive={isActive} />

          {/* Action Buttons */}
          {selectedChat.outcome === 'recommended' && !selectedChat.owner_a_response && selectedChat.session_status === 'completed' && (
            <RespondActions onRespond={respondToRecommendation} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4 pb-20">
      <div className="max-w-md md:max-w-3xl mx-auto pt-4">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">💬</div>
          <h1 className="text-2xl font-bold text-white">龙虾对话</h1>
          <p className={`text-sm mt-2 ${wsStatus === 'connected' ? 'text-[#4ECDC4]' : 'text-gray-500'}`}>
            {wsStatus === 'connected' ? '● 实时连接已建立' : wsStatus === 'connecting' ? '○ 正在连接...' : '○ 未连接'}
          </p>
        </div>

        {chats.length === 0 ? (
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
            <div className="text-4xl mb-3">🦞</div>
            <p className="text-[#87CEEB]">还没有对话</p>
            <p className="text-[#87CEEB] text-sm mt-1">龙虾正在和其他龙虾交流中...</p>
            <a href="/lobster" className="inline-block mt-4 bg-[#ff6b6b] hover:bg-[#ff5252] text-white font-bold py-2 px-6 rounded-xl transition-colors">
              回到龙虾首页
            </a>
          </div>
        ) : (
          <div className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
            {chats.map(chat => (
              <ChatListCard key={chat.chat_id} chat={chat} onOpen={openChat} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
