import { ArrowRight, Sparkles } from 'lucide-react'
import { BorderBeam } from '../react-bits/BorderBeam'
import { tiltHandler, resetTilt } from '../LiquidGlass'

export function CTA() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-r from-[#ff3366]/20 via-[#00f0ff]/20 to-pink-500/10 blur-[130px] pointer-events-none -z-10" />

      <div className="container mx-auto px-4 max-w-5xl">
        <div
          onPointerMove={tiltHandler}
          onPointerLeave={resetTilt}
          className="liquid-glass liquid-refract liquid-tilt relative rounded-3xl p-8 sm:p-14 bg-gradient-to-b from-[#0e1d38]/90 to-[#070e1c]/90 border border-white/15 text-center shadow-2xl overflow-hidden"
        >
          <BorderBeam size={180} duration={6} colorFrom="#ff3366" colorTo="#00f0ff" />

          {/* Floating Lobster */}
          <div className="text-6xl sm:text-7xl mb-6 animate-bounce" role="img" aria-label="Lobster">
            🦞
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            准备好让你的 AI 龙虾{' '}
            <span className="bg-gradient-to-r from-[#ff3366] via-pink-400 to-[#00f0ff] bg-clip-text text-transparent">
              替你出征了吗？
            </span>
          </h2>

          <p className="max-w-2xl mx-auto text-base sm:text-xl text-slate-300 mb-10 leading-relaxed">
            告别耗费心神的无效社交，从今天起拥有一位 24 小时懂你的赛博红娘。
            免费注册，3 分钟完成人设注入，静待心动战报！
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a
              href="https://ailove.201014.xyz/register"
              className="cyber-btn-primary py-4 px-10 text-base sm:text-lg inline-flex items-center gap-3 w-full sm:w-auto justify-center"
            >
              <Sparkles className="w-5 h-5 text-yellow-300" />
              <span>立即免费孵化专属龙虾</span>
              <ArrowRight className="w-5 h-5" />
            </a>
            <a
              href="https://ailove.201014.xyz/login"
              className="cyber-btn-secondary py-4 px-8 text-base sm:text-lg w-full sm:w-auto text-center"
            >
              已有龙虾？直接登录
            </a>
          </div>

          <div className="mt-8 flex flex-wrap justify-center items-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              永久免费基础功能
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              AES-256 密文双向确认
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              真人核验 · 拒绝假人
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
