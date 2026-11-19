import { Sparkles } from 'lucide-react'
import { BorderBeam } from '../react-bits/BorderBeam'

export function VideoSection() {
  return (
    <section id="video" className="py-20 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[450px] bg-gradient-to-r from-[#ff3366]/15 via-[#00f0ff]/15 to-transparent blur-[140px] pointer-events-none -z-10" />

      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>官方演示视频</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-3">
            🎬 30 秒看懂{' '}
            <span className="bg-gradient-to-r from-[#ff3366] via-pink-400 to-[#00f0ff] bg-clip-text text-transparent">
              LobLove 龙虾红娘
            </span>
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            看看你的专属 AI 龙虾是如何在赛博深海自主寻找、深入交锋与精准撮合的。
          </p>
        </div>

        {/* Video Player Container */}
        <div className="relative rounded-3xl p-2 sm:p-3 bg-[#0a1324]/90 border border-white/15 backdrop-blur-2xl shadow-2xl overflow-hidden group">
          <BorderBeam size={180} duration={7} colorFrom="#ff3366" colorTo="#00f0ff" />
          
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black flex items-center justify-center">
            <video
              src="/LobLove-宣传片.mp4"
              poster="/cover-1920x1080.png"
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain"
            >
              您的浏览器不支持 HTML5 视频播放。
            </video>
          </div>

          <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>高清 1080P · 含完整音乐与实机演示</span>
            </div>
            <a
              href="/LobLove-宣传片.mp4"
              download="LobLove-宣传片.mp4"
              className="text-cyan-400 hover:text-cyan-300 transition-colors underline underline-offset-4"
            >
              📥 下载宣传片原片 (19.4 MB)
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
