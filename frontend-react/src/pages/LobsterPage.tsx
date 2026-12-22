import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { useTrialCountdown } from '../hooks/useTrialCountdown';
import { InitOnboarding } from '../components/lobster/InitOnboarding';
import { LobsterStatsCards } from '../components/lobster/LobsterStatsCards';
import { LobsterSubscriptionCard } from '../components/lobster/LobsterSubscriptionCard';
import { LobsterTokenPanel } from '../components/lobster/LobsterTokenPanel';
import { getLobsterAvatarGradient } from '../components/lobster/avatarStyle';
import type { Lobster, LobsterStats, Subscription } from '../components/lobster/lobsterTypes';

const API_BASE = API_BASE_URL;

export function LobsterPage() {
  const { token } = useAuth();
  const [lobster, setLobster] = useState<Lobster | null>(null);
  const [stats, setStats] = useState<LobsterStats | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchLobsterData();
    // Initial authenticated fetch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const trialCountdown = useTrialCountdown(subscription?.trial_ends_at);

  const authHeaders = {
    headers: { Authorization: `Bearer ${token}` }
  };

  const fetchLobsterData = async () => {
    setError('');
    try {
      const lobsterRes = await axios.get(`${API_BASE}/lobsters/me`, authHeaders);
      setLobster(lobsterRes.data.lobster);
      setInitialized(Boolean(lobsterRes.data.lobster));

      const [statsRes, subRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/lobsters/me/stats`, authHeaders),
        axios.get(`${API_BASE}/subscriptions/me`, authHeaders),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (subRes.status === 'fulfilled') setSubscription(subRes.value.data);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setInitialized(false);
      } else {
        setError('龙虾数据加载失败，请检查网络后重试');
      }
    } finally {
      setLoading(false);
    }
  };

  const initializeLobster = async () => {
    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/lobsters/initialize`, {}, authHeaders);
      if (res.data.lobster) {
        setLobster(res.data.lobster);
        setInitialized(true);
      }
      await fetchLobsterData();
    } catch {
      setError('龙虾激活失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const togglePause = async () => {
    try {
      const endpoint = lobster?.status === 'active' ? 'pause' : 'resume';
      await axios.post(`${API_BASE}/lobsters/me/${endpoint}`, {}, authHeaders);
      setLobster(prev => prev ? { ...prev, status: endpoint === 'pause' ? 'paused' : 'active' } : null);
    } catch (err) {
      console.error('Failed to toggle lobster:', err);
    }
  };

  const triggerMatch = async () => {
    try {
      await axios.post(`${API_BASE}/lobsters/me/match-now`, {}, authHeaders);
      setNotice('匹配任务已启动，龙虾会在后台寻找合适对象');
      setError('');
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 402) {
        setError('订阅已过期，请升级后继续匹配');
      } else {
        setError('匹配触发失败，请稍后重试');
      }
    }
  };

  const daysRemaining = subscription?.daysRemaining ?? (
    subscription?.trial_ends_at
      ? Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null
  );

  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#ff6b6b]">龙虾加载中...</div>
      </div>
    );
  }

  if (!initialized) {
    return <InitOnboarding onInitialize={initializeLobster} />;
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4 pb-20">
      <div className="max-w-md md:max-w-3xl mx-auto pt-4 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        {/* Error/Notice */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 p-3 rounded-xl mb-4 text-sm text-center">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-green-500/20 border border-green-500/50 text-green-300 p-3 rounded-xl mb-4 text-sm text-center">
            {notice}
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-6 md:col-span-2">
          <div className={`w-20 h-20 mx-auto rounded-full bg-linear-to-br ${getLobsterAvatarGradient(lobster?.conversation_style)} flex items-center justify-center text-4xl shadow-lg mb-3`}>
            🦞
          </div>
          <h1 className="text-2xl font-bold text-white">{lobster?.name || '我的龙虾'}</h1>
          <p className="text-[#87CEEB] text-sm">
            {lobster?.status === 'active' ? '正在工作中...' : '已暂停'}
          </p>
        </div>

        {/* Subscription Status */}
        <div className="md:col-span-2">
        {subscription && (
          <LobsterSubscriptionCard
            subscription={subscription}
            trialCountdown={trialCountdown}
            daysRemaining={daysRemaining}
          />
        )}
        </div>

        {/* Stats */}
        <div className="md:col-span-2">
        {stats && <LobsterStatsCards stats={stats} lobster={lobster} />}
        </div>

        {/* Controls */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-white/20">
          <h2 className="text-lg font-bold text-white mb-3">龙虾控制</h2>
          <div className="flex gap-3">
            <button
              onClick={togglePause}
              className="flex-1 bg-[#4ECDC4] hover:bg-[#3dbdb5] text-white font-bold py-3 px-4 rounded-xl transition-colors"
            >
              {lobster?.status === 'active' ? '⏸️ 暂停' : '▶️ 恢复'}
            </button>
            <button
              onClick={triggerMatch}
              className="flex-1 bg-[#ff6b6b] hover:bg-[#ff5252] text-white font-bold py-3 px-4 rounded-xl transition-colors"
            >
              🔍 立即匹配
            </button>
          </div>
        </div>

        {/* Quick Links */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
          <h2 className="text-lg font-bold text-white mb-3">快捷入口</h2>
          <div className="space-y-3">
            <a href="/lobster/skill" className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <span className="text-[#B0E0E6]">🦞 龙虾技能</span>
              <span className="text-[#87CEEB]">→</span>
            </a>
            <a href="/lobster/chat" className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <span className="text-[#B0E0E6]">💬 龙虾对话</span>
              <span className="text-[#87CEEB]">→</span>
            </a>
            <a href="/subscription" className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <span className="text-[#B0E0E6]">💎 会员中心</span>
              <span className="text-[#87CEEB]">→</span>
            </a>
            <a href="/plugins" className="flex items-center justify-between p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
              <span className="text-[#B0E0E6]">🔗 插件广场</span>
              <span className="text-[#87CEEB]">→</span>
            </a>
          </div>
        </div>

        {/* Lobster Token + Install link */}
        <div className="md:col-span-2">
        {lobster?.lobster_token && <LobsterTokenPanel lobsterToken={lobster.lobster_token} />}
        </div>

      </div>
    </div>
  );
}
