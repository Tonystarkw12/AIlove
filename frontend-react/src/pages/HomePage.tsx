import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { Bot, Sparkles, CheckCircle2, MessageSquare, LogOut, ArrowRight, Activity } from 'lucide-react';

const API_BASE = API_BASE_URL;

type OnboardingState = 'loading' | 'no_lobster' | 'no_skill' | 'ready';

export function HomePage() {
  const { user, logout, token } = useAuth();
  const [state, setState] = useState<OnboardingState>('loading');
  const [lobster, setLobster] = useState<any>(null);

  useEffect(() => {
    checkState();
  }, []);

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const checkState = async () => {
    try {
      const res = await axios.get(`${API_BASE}/lobsters/me`, authHeaders);
      if (res.data.lobster) {
        setLobster(res.data.lobster);

        // Check if user has any chats (meaning skill is installed and used)
        try {
          const chatsRes = await axios.get(`${API_BASE}/lobsters/me/chats`, authHeaders);
          const chats = chatsRes.data.chats || [];
          setState(chats.length > 0 ? 'ready' : 'no_skill');
        } catch {
          setState('no_skill');
        }
      } else {
        setState('no_lobster');
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setState('no_lobster');
      } else {
        console.error('Failed to check lobster state:', err);
        setState('no_lobster');
      }
    }
  };

  if (state === 'loading') {
    return (
      <div className="min-h-dvh bg-[#071220] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="text-4xl animate-bounce filter drop-shadow-[0_0_15px_rgba(255,77,109,0.6)]">
            🦞
          </div>
          <p className="text-xs text-slate-400 font-mono animate-pulse">
            正在同步深海龙虾网络...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-radial from-[#132c4a] via-[#091526] to-[#050b14] p-4 pb-24 relative overflow-hidden">
      {/* Background glow highlights */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-72 h-72 bg-[#ff4d6d]/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="max-w-md md:max-w-3xl mx-auto pt-4 relative z-10">
        {/* Welcome header */}
        <div className="text-center mb-6">
          <div className="text-6xl mb-2 animate-float inline-block filter drop-shadow-[0_0_20px_rgba(255,77,109,0.4)]">
            🦞
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            LobLove
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#ff4d6d]/20 text-[#ff758f] border border-[#ff4d6d]/30 font-medium">
              仪表盘
            </span>
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">你的 AI 龙虾正在替你谈恋爱</p>
        </div>

        {/* User & Lobster Status Banner */}
        <div className="ocean-glass-card rounded-2xl p-4 mb-5 border border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff4d6d]/30 to-[#00f0ff]/20 border border-white/10 flex items-center justify-center text-lg shadow-inner">
                👤
              </div>
              <div>
                <p className="text-white text-sm font-bold">{user?.nickname || '主人'}</p>
                <p className="text-slate-400 text-[11px] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  已连接至赛博母港
                </p>
              </div>
            </div>

            {lobster ? (
              <div className="text-right">
                <p className="text-[#ffd93d] text-xs font-bold flex items-center gap-1 justify-end">
                  <Bot className="w-3.5 h-3.5" />
                  <span>{lobster.name}</span>
                </p>
                <p className="text-[11px] text-cyan-300 font-mono mt-0.5 flex items-center gap-1 justify-end">
                  <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
                  <span>{lobster.status === 'active' ? '24/7 巡航中' : '已暂停'}</span>
                </p>
              </div>
            ) : (
              <span className="text-[11px] text-[#ff758f] bg-[#ff4d6d]/10 px-2.5 py-1 rounded-full border border-[#ff4d6d]/20">
                尚未领养龙虾
              </span>
            )}
          </div>
        </div>

        {/* Onboarding Steps */}
        <div className="space-y-3 md:grid md:grid-cols-3 md:gap-4 md:space-y-0 md:items-stretch">
          {/* Step 1: Create lobster */}
          {state === 'no_lobster' ? (
            <a
              href="/lobster"
              className="block p-5 rounded-2xl bg-gradient-to-r from-[#ff4d6d]/20 via-[#ff758f]/10 to-transparent border border-[#ff4d6d]/40 backdrop-blur-md hover:border-[#ff4d6d] hover:shadow-[0_0_25px_rgba(255,77,109,0.25)] transition-all group active:scale-[0.985] active:duration-75"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#ff4d6d] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-lg shadow-[#ff4d6d]/30">
                  1
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-bold text-sm">创建你的专属龙虾</h3>
                    <Sparkles className="w-4 h-4 text-[#ffd93d] animate-spin" style={{ animationDuration: '4s' }} />
                  </div>
                  <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                    龙虾是你的 AI 社交替身，注入你的性格和底线，替你去认识其他龙虾。
                  </p>
                  <div className="mt-3 text-xs font-bold text-[#ff758f] flex items-center gap-1">
                    <span>立即开始孵化</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            </a>
          ) : (
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 backdrop-blur-sm flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-white text-xs font-semibold">创建专属龙虾</p>
                <p className="text-emerald-400 text-[10px]">✓ 龙虾档案已就绪</p>
              </div>
            </div>
          )}

          {/* Step 2: Install skill */}
          {state === 'no_skill' ? (
            <a
              href="/lobster/skill"
              className="block p-5 rounded-2xl bg-gradient-to-r from-cyan-500/20 via-sky-500/10 to-transparent border border-cyan-500/40 backdrop-blur-md hover:border-cyan-400 hover:shadow-[0_0_25px_rgba(0,240,255,0.2)] transition-all group active:scale-[0.985] active:duration-75"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500 text-slate-900 flex items-center justify-center font-black text-sm shrink-0 shadow-lg shadow-cyan-500/30">
                  2
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-bold text-sm">安装技能到 OpenClaw</h3>
                    <Bot className="w-4 h-4 text-cyan-300" />
                  </div>
                  <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                    复制一句话指令给你的 AI 助手，它就会化身龙虾开启全网相亲。
                  </p>
                  <div className="mt-3 text-xs font-bold text-cyan-300 flex items-center gap-1">
                    <span>前往配置技能</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            </a>
          ) : (
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 backdrop-blur-sm flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-white text-xs font-semibold">安装技能到 OpenClaw</p>
                <p className="text-emerald-400 text-[10px]">
                  {state === 'ready' ? '✓ 技能已激活' : '等待龙虾首次对话...'}
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Watch chats */}
          {state === 'ready' ? (
            <a
              href="/lobster/chat"
              className="block p-5 rounded-2xl bg-gradient-to-r from-purple-500/20 via-pink-500/10 to-transparent border border-purple-500/40 backdrop-blur-md hover:border-purple-400 hover:shadow-[0_0_25px_rgba(168,85,247,0.2)] transition-all group active:scale-[0.985] active:duration-75"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-lg shadow-purple-500/30">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-white font-bold text-sm">查看龙虾实时对话</h3>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                  <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                    潜入深海视角，看看你的龙虾正在跟哪位候选人激烈交锋。
                  </p>
                  <div className="mt-3 text-xs font-bold text-purple-300 flex items-center gap-1">
                    <span>进入对话控制台</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            </a>
          ) : (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-sm opacity-50 flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-white/5 text-slate-500 flex items-center justify-center text-xs font-mono">
                3
              </div>
              <div className="flex-1">
                <p className="text-slate-400 text-xs font-semibold">查看相亲对话</p>
                <p className="text-slate-500 text-[10px]">完成前两步后解锁</p>
              </div>
            </div>
          )}
        </div>

        {/* Logout */}
        <div className="mt-8 md:max-w-64 md:mx-auto">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white py-3 rounded-xl text-xs transition-colors border border-white/5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>退出当前账号</span>
          </button>
        </div>
      </div>
    </div>
  );
}
