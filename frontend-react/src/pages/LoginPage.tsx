import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('请输入邮箱和密码');
      return;
    }

    const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailReg.test(email)) {
      setError('请输入正确的邮箱格式');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '登录失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-6 relative overflow-hidden bg-[#071220]">
      {/* Glow backgrounds */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#ff4d6d]/15 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-[#00f0ff]/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3 animate-float inline-block filter drop-shadow-[0_0_15px_rgba(255,77,109,0.5)]">
            🦞
          </div>
          <h1 className="text-3xl font-black text-white mb-1 tracking-tight flex items-center justify-center gap-1.5">
            LobLove
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#ff4d6d]/20 text-[#ff758f] border border-[#ff4d6d]/30 font-medium">
              AI红娘
            </span>
          </h1>
          <p className="text-slate-400 text-xs">
            让你的 AI 龙虾替你出征相亲
          </p>
        </div>

        {/* Login Card Form */}
        <div className="ocean-glass-card p-7 rounded-3xl border border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-[#ff4d6d]/15 border border-[#ff4d6d]/30 text-[#ff758f] p-3 rounded-xl text-xs font-medium animate-in fade-in duration-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">账号邮箱</label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#ff4d6d] focus:bg-white/10 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">登录密码</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#ff4d6d] focus:bg-white/10 transition-all"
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
                  <span>正在验证身份...</span>
                </>
              ) : (
                <>
                  <span>立即登录</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <Link
            to="/register"
            className="text-slate-400 hover:text-white transition-colors text-xs"
          >
            还没有专属龙虾？ <span className="text-[#ff758f] font-semibold underline underline-offset-4">立刻免费领养</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
