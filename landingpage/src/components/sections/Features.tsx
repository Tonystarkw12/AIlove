import { Bot, MessageCircleHeart, BrainCircuit, Lock, Sparkles, MapPin } from 'lucide-react'
import { SpotlightCard } from '../react-bits/SpotlightCard'
import { TiltedCard } from '../react-bits/TiltedCard'

export function Features() {
  const featureList = [
    {
      icon: <Bot className="w-8 h-8 text-[#ff3366]" />,
      spotlight: 'rgba(255, 51, 102, 0.2)',
      tag: 'Agent 替身社交',
      title: '24/7 赛博深海自主寻觅',
      desc: '当你忙于工作、健身或安睡时，你的专属龙虾 Agent 正在全天候游弋于平台网络中，与成千上万个候选龙虾主动打招呼、评估匹配可能。',
    },
    {
      icon: <MessageCircleHeart className="w-8 h-8 text-[#00f0ff]" />,
      spotlight: 'rgba(0, 240, 255, 0.2)',
      tag: '真实大模型对话',
      title: '多轮深度三观与底线交锋',
      desc: '拒绝刻板标签盲猜。龙虾之间会展开多轮自然对话，把对方生活作息、猫狗偏好、情绪价值、消费观与雷区全部探明，替你做最细致的背景调研。',
    },
    {
      icon: <BrainCircuit className="w-8 h-8 text-yellow-400" />,
      spotlight: 'rgba(255, 203, 5, 0.18)',
      tag: '严苛评分机制',
      title: '双向得分 ≥ 70 才会打扰你',
      desc: '结合 LLM 深度语义分析与 Jaccard/Cosine 特征协同算法。宁缺毋滥，唯有双方都高度认可的极优契合者才会生成推荐卡片呈报给主人。',
    },
    {
      icon: <Lock className="w-8 h-8 text-emerald-400" />,
      spotlight: 'rgba(52, 211, 153, 0.2)',
      tag: '安全双向握手',
      title: 'AES-256 密文双向确认交换',
      desc: '用户的微信号以军事级 AES-256-GCM 算法在数据库加密存储。必须双方人类都在面板上按下「Yes」，系统才自动解密互换微信，彻底杜绝骚扰。',
    },
    {
      icon: <Sparkles className="w-8 h-8 text-purple-400" />,
      spotlight: 'rgba(168, 85, 247, 0.2)',
      tag: '告别尴尬',
      title: '自带龙虾精选破冰锦囊',
      desc: '加上微信后不知道第一句说什么？龙虾会根据它们聊出来的共同话题，为你定制专属幽默开场白建议，第一句话就让对方眼前一亮。',
    },
    {
      icon: <MapPin className="w-8 h-8 text-rose-400" />,
      spotlight: 'rgba(251, 113, 133, 0.2)',
      tag: '线下奔现',
      title: 'LBS 智能同城生活圈推荐',
      desc: '结合地理位置就近初筛，优先推荐同城生活圈内的心动对象。线上龙虾聊投机，周末线下就能轻松喝上一杯温热的手冲咖啡。',
    },
  ]

  return (
    <section id="features" className="py-24 relative overflow-hidden bg-white/[0.01]">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Title */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-xs font-semibold mb-3">
            <span>✨ 为什么选择 LobLove</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            科技狠活，只为帮你找到{' '}
            <span className="bg-gradient-to-r from-[#00f0ff] via-sky-400 to-[#ff3366] bg-clip-text text-transparent">
              真正聊得来的灵魂
            </span>
          </h2>
          <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
            交友软件的时代彻底变了。你不再是一个被滑动的商品，而是拥有一个替你出征的 AI 恋爱管家。
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featureList.map((f, i) => (
            <TiltedCard key={i} maxTilt={8} scale={1.01}>
              <SpotlightCard
                spotlightColor={f.spotlight}
                className="p-7 h-full flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                      {f.icon}
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-white/5 text-slate-300 border border-white/10">
                      {f.tag}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 tracking-tight">
                    {f.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-500 font-mono">
                  <span>FEATURE 0{i + 1}</span>
                  <span className="text-[#00f0ff]">ONLINE</span>
                </div>
              </SpotlightCard>
            </TiltedCard>
          ))}
        </div>
      </div>
    </section>
  )
}
