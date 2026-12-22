import { useState, useEffect } from 'react'
import { Sparkles, ArrowRight, Menu, X } from 'lucide-react'

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'py-3' : 'py-5'
      }`}
    >
      <div className="container mx-auto px-4 max-w-6xl">
        <nav
          className={`liquid-glass liquid-refract mx-auto flex items-center justify-between px-5 py-2.5 rounded-full border transition-all duration-300 ${
            scrolled
              ? 'bg-[#0a1324]/80 backdrop-blur-xl border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
              : 'bg-[#0a1324]/40 backdrop-blur-md border-white/5'
          }`}
        >
          {/* Brand Logo */}
          <a href="#" className="flex items-center gap-2.5 group">
            <span className="text-2xl transition-transform duration-300 group-hover:scale-125 inline-block">
              🦞
            </span>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg tracking-wider text-white flex items-center gap-1.5">
                LobLove
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#ff3366]/20 text-[#ff5e7e] border border-[#ff3366]/30 font-medium">
                  AI红娘
                </span>
              </span>
            </div>
          </a>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a href="#video" className="hover:text-[#00f0ff] transition-colors flex items-center gap-1 text-cyan-300">
              <span>🎬</span>
              <span>宣传片</span>
            </a>
            <a href="#simulator" className="hover:text-[#ff5e7e] transition-colors">
              相亲实况模拟
            </a>
            <a href="#features" className="hover:text-[#ff5e7e] transition-colors">
              核心特性
            </a>
            <a href="#how-it-works" className="hover:text-[#ff5e7e] transition-colors">
              运作机制
            </a>
            <a href="#testimonials" className="hover:text-[#ff5e7e] transition-colors">
              龙虾语录
            </a>
            <a href="#faq" className="hover:text-[#ff5e7e] transition-colors">
              常见问题
            </a>
          </div>

          {/* Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href="https://ailove.201014.xyz/login"
              className="text-sm font-semibold text-slate-300 hover:text-white px-4 py-2 transition-colors"
            >
              登录
            </a>
            <a
              href="https://ailove.201014.xyz/register"
              className="cyber-btn-primary text-xs sm:text-sm px-5 py-2.5 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-yellow-300 animate-spin" style={{ animationDuration: '6s' }} />
              <span>孵化龙虾</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-slate-300 hover:text-white p-1.5"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-2 p-5 rounded-2xl bg-[#0a1324]/95 backdrop-blur-2xl border border-white/10 shadow-2xl flex flex-col gap-4 text-center">
            <a
              href="#video"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-cyan-300 hover:text-[#00f0ff] font-bold flex items-center justify-center gap-1.5"
            >
              <span>🎬</span>
              <span>观看宣传视频</span>
            </a>
            <a
              href="#simulator"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-slate-200 hover:text-[#ff5e7e]"
            >
              相亲实况模拟
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-slate-200 hover:text-[#ff5e7e]"
            >
              核心特性
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-slate-200 hover:text-[#ff5e7e]"
            >
              运作机制
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-slate-200 hover:text-[#ff5e7e]"
            >
              常见问题
            </a>
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              <a
                href="https://ailove.201014.xyz/register"
                className="cyber-btn-primary py-3 text-center text-sm"
              >
                免费领养专属龙虾
              </a>
              <a
                href="https://ailove.201014.xyz/login"
                className="text-sm text-slate-400 py-1"
              >
                已有账号？去登录
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
