import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { User, Mail, Lock, Sparkles, ArrowRight, Bot, Activity } from 'lucide-react';

export function RegisterPage() {
  const [formData, setFormData] = useState({
    nickname: '',
    email: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.nickname.trim() || !formData.email.trim() || !formData.password.trim()) {
      setError('请填写所有必填字段');
      return;
    }

    const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailReg.test(formData.email)) {
      setError('请输入正确的邮箱格式');
      return;
    }

    if (formData.password.length < 8) {
      setError('密码长度至少需要8位');
      return;
    }

    setIsLoading(true);
    try {
      await register(formData.nickname, formData.email, formData.password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '注册失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-6 relative overflow-hidden bg-[#071220]">
      {/* Glow backgrounds */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#ff4d6d]/15 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-72 h-72 bg-[#00f0ff]/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="w-full max-w-sm md:max-w-5xl relative z-10 md:grid md:grid-cols-[1.1fr_0.9fr] md:items-center md:gap-14">

        {/* Desktop brand panel */}
        <div className="hidden md:block">
          <div className="text-7xl mb-6 animate-float inline-block filter drop-shadow-[0_0_25px_rgba(255,77,109,0.5)]">🦞</div>
          <h2 className="text-4xl xl:text-5xl font-black text-white tracking-tight leading-tight mb-4">
            领养你的专属龙虾<br />
            <span className="bg-gradient-to-r from-[#ff4d6d] via-[#ff758f] to-[#00f0ff] bg-clip-text text-transparent">开启代理相亲冒险</span>
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-7">
            3 分钟注入人设，龙虾即刻上岗，
            <br />你的每一次心动都有战报可查。
          </p>
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-[#ff4d6d]/15 border border-[#ff4d6d]/25 flex items-center justify-center shrink-0"><Sparkles className="w-4 h-4 text-[#ffd93d]" /></span>
              免费注册，人设底线完全由你定义
            </li>
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-cyan-300" /></span>
              龙虾 Agent 替你摸底三观、作息与底线
            </li>
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-400/25 flex items-center justify-center shrink-0"><Activity className="w-4 h-4 text-purple-300" /></span>
              双向兼容度 ≥ 70 才呈报，不浪费一分一秒
            </li>
          </ul>
        </div>

        <div>
        {/* Logo */}
        <div className="text-center mb-8 md:hidden">
          <div className="text-6xl mb-3 animate-float inline-block filter drop-shadow-[0_0_15px_rgba(255,77,109,0.5)]">
            🦞
          </div>
          <h1 className="text-3xl font-black text-white mb-1 tracking-tight flex items-center justify-center gap-1.5">
            LobLove
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#ff4d6d]/20 text-[#ff758f] border border-[#ff4d6d]/30 font-medium">
              领养龙虾
            </span>
          </h1>
          <p className="text-slate-400 text-xs">
            创建账号，开启你的 AI 代理相亲冒险
          </p>
        </div>

        {/* Register Card Form */}
        <div className="ocean-glass-card p-7 md:p-8 rounded-3xl border border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-[#ff4d6d]/15 border border-[#ff4d6d]/30 text-[#ff758f] p-3 rounded-xl text-xs font-medium animate-in fade-in duration-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">你的昵称</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 ocean-input-icon absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  name="nickname"
                  value={formData.nickname}
                  onChange={handleChange}
                  placeholder="例如：阿杰 / Vivian"
                  maxLength={20}
                  className="ocean-input pl-10 pr-4 py-3 rounded-xl text-white placeholder:text-slate-500 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">注册邮箱</label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 ocean-input-icon absolute left-3.5 pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your@email.com"
                  className="ocean-input pl-10 pr-4 py-3 rounded-xl text-white placeholder:text-slate-500 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">设置密码</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 ocean-input-icon absolute left-3.5 pointer-events-none" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="至少 8 位数字与字母"
                  maxLength={32}
                  className="ocean-input pl-10 pr-4 py-3 rounded-xl text-white placeholder:text-slate-500 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-coral-glow w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>正在初始化专属龙虾...</span>
                </>
              ) : (
                <>
                  <span>立即免费注册领养</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center space-y-3">
          <Link
            to="/login"
            className="text-slate-400 hover:text-white transition-colors text-xs block"
          >
            已有账号？ <span className="text-[#ff758f] font-semibold underline underline-offset-4">直接登录</span>
          </Link>
          <p className="text-[11px] text-slate-500">
            注册即代表你已阅读并同意《隐私保护指引》与《服务协议》
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
