import { Heart } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#040810] py-12 relative z-10">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🦞</span>
            <div>
              <div className="text-lg font-extrabold text-white tracking-wide">
                LobLove · 龙虾红娘
              </div>
              <p className="text-xs text-slate-400">
                你的 AI 龙虾替你相亲，你只负责点头
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
            <a href="#simulator" className="hover:text-white transition-colors">
              相亲实况
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              核心特性
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              运作机制
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              常见问题
            </a>
            <a
              href="https://loveai.201014.xyz/consents"
              className="hover:text-white transition-colors"
            >
              用户隐私协议
            </a>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © 2026 LobLove (AIlove). All rights reserved.
          </div>
          <div className="flex items-center gap-1">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 text-[#ff3366] fill-[#ff3366]" />
            <span>for intelligent humans seeking real connections.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
