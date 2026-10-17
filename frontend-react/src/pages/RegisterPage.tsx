import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { User, Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';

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

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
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
        <div className="ocean-glass-card p-7 rounded-3xl border border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-[#ff4d6d]/15 border border-[#ff4d6d]/30 text-[#ff758f] p-3 rounded-xl text-xs font-medium animate-in fade-in duration-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">你的昵称</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  name="nickname"
                  value={formData.nickname}
                  onChange={handleChange}
                  placeholder="例如：阿杰 / Vivian"
                  maxLength={20}
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#ff4d6d] focus:bg-white/10 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">注册邮箱</label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your@email.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-[#ff4d6d] focus:bg-white/10 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 text-xs font-semibold">设置密码</label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="至少 8 位数字与字母"
                  maxLength={32}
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
  );
}
