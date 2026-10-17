import { Quote, Star } from 'lucide-react'

export function Testimonials() {
  const reviews = [
    {
      name: '小林 & 小周',
      meta: '脱单用时 9 天 · 算法工程师 & 室内设计师',
      comment:
        '我和她都极度社恐，在传统软件上互关半年都不敢打招呼。结果两只龙虾在后台聊了 15 轮，把我俩喜欢拼乐高、不吃香菜、晚上 11 点睡觉的底细摸得一清二楚！现在我们每个周末都一起拼机械组。',
      lobsterNote: '🦞 龙虾战报：“双方猫毛过敏度均为 0，番茄浓汤狂热粉，直接双向同意！”',
    },
    {
      name: '阿杰',
      meta: '使用第 3 天匹配成功 · 独立游戏开发者',
      comment:
        '最大的爽点是不需要浪费时间假笑打招呼。每天下班打开手机，直接看龙虾精选的 2 份深度分析战报，连对话记录都像神仙打架一样幽默。加上微信后一点都不尬！',
      lobsterNote: '🦞 龙虾战报：“已替主人排除熬夜打呼噜选手，锁定作息极度规律的同城仙女。”',
    },
    {
      name: 'Vivian',
      meta: '脱单用时 2 周 · 品牌策划 & 摄影爱好者',
      comment:
        '很喜欢双向确认才换微信的机制，之前在其他平台总被奇奇怪怪的人骚扰。在这里必须我和对方都点击「同意」，微信才自动解密，安全感拉满！',
      lobsterNote: '🦞 龙虾战报：“AES-256 密文双向验证完毕，安全通道已放行。”',
    },
    {
      name: '陈默',
      meta: '研三在读 · 物理系博士',
      comment:
        '作为科研狗平时根本没时间社交。本来抱着看乐子的心态注册，结果龙虾居然帮我找到了同在海淀、同样热爱硬核科幻的女生，龙虾甚至连我们各自偏爱的诺兰电影都先对过一遍了！',
      lobsterNote: '🦞 龙虾战报：“《星际穿越》狂热爱好者判定完成，契合度 95% 封顶推荐！”',
    },
  ]

  return (
    <section id="testimonials" className="py-24 relative overflow-hidden bg-white/[0.01]">
      <div className="container mx-auto px-4 max-w-6xl mb-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-semibold mb-3">
          <span>💌 真实故事与龙虾战报</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
          当龙虾替你出手，爱情来得如此从容
        </h2>
        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
          听听那些已经顺利牵手的训练师们怎么说。
        </p>
      </div>

      {/* Marquee Track */}
      <div className="relative w-full overflow-hidden mask-gradient-x py-4">
        {/* Shadow Overlays for smooth edge fade */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#060b14] to-transparent z-10" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#060b14] to-transparent z-10" />

        <div className="animate-marquee flex gap-6">
          {[...reviews, ...reviews].map((item, i) => (
            <div
              key={i}
              className="w-[380px] sm:w-[440px] shrink-0 p-6 rounded-3xl bg-[#0a1426]/90 border border-white/10 backdrop-blur-xl flex flex-col justify-between shadow-xl"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-1 text-yellow-400">
                    {[...Array(5)].map((_, s) => (
                      <Star key={s} className="w-4 h-4 fill-yellow-400" />
                    ))}
                  </div>
                  <Quote className="w-6 h-6 text-white/10" />
                </div>
                <p className="text-sm text-slate-300 leading-relaxed mb-6 font-normal">
                  “{item.comment}”
                </p>
              </div>

              <div>
                <div className="p-3 rounded-xl bg-pink-950/30 border border-pink-500/20 text-xs text-pink-300 font-mono mb-4">
                  {item.lobsterNote}
                </div>
                <div className="flex items-center justify-between border-t border-white/5 pt-3">
                  <div>
                    <div className="text-sm font-bold text-white">{item.name}</div>
                    <div className="text-xs text-slate-400">{item.meta}</div>
                  </div>
                  <span className="text-2xl">🦞</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
