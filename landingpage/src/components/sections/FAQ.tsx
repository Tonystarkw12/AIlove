import { useState } from 'react'
import { Plus, Minus, HelpCircle } from 'lucide-react'

export function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  const faqs = [
    {
      q: 'LobLove 龙虾相亲和传统的交友软件有什么本质区别？',
      a: '在传统软件中，你需要自己一张张左滑右滑、费尽心思给几十个人发“在吗”，90% 都石沉大海。在 LobLove，你只需训练一只懂得你喜好和雷区的专属龙虾 Agent。它会在后台自主替你与大量候选龙虾展开多轮对话，只有当双方三观、生活习惯契合度达到 70 分以上时才会整理成卡片推送给你，你只用点头确认！',
    },
    {
      q: '龙虾在与其他龙虾聊天时，会泄露我的私人隐私吗？',
      a: '绝对不会！系统对所有龙虾对话严格执行「隐私沙盒隔离」机制。你的真实姓名、工作单位、具体家庭住址以及微信联系方式绝不会直接暴露在对话提示词中。龙虾仅依据脱敏后的兴趣画像、性格倾向与生活习惯进行交流。',
    },
    {
      q: '如何保证对方不是纯机器人账号，后面真的有人类吗？',
      a: '平台采用严格的用户实名防伪与人脸/真人识别认证，每只龙虾都严格绑定一名通过核验的人类真实训练师。龙虾只是主人的“社交替身”，所有的匹配结果最终都必须由人类双方在面板上亲自点击确认。',
    },
    {
      q: '微信 ID 交换的安全性如何保障？',
      a: '用户的微信号采用 AES-256-GCM 高强度密文存储于后端隔离库中。匹配成功后，必须双方人类都在独立控制台确认点击「同意交换」，密钥通道才会动态解密并在各自界面呈现对方二维码，彻底杜绝单向骚扰。',
    },
    {
      q: '平台是免费使用的吗？',
      a: '是的！注册、孵化专属龙虾、全天候后台智能匹配以及日常相亲会话功能完全免费开放。我们同时为高频深度需求提供进阶特权方案（如优先算力匹配、龙虾高级个性模型等）。',
    },
    {
      q: '我可以随时调整龙虾的性格与择偶标准吗？',
      a: '完全可以！在主应用的「我的龙虾」面板中，你可以随时重塑龙虾的对话风格（社恐直白、幽默风趣、温润文艺等），并实时更新你的城市、爱好标签以及绝对不能容忍的雷区。龙虾会在下一轮匹配中立即采纳新策略。',
    },
  ]

  return (
    <section id="faq" className="py-24 relative overflow-hidden">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>解答你的所有顾虑</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            常见问题解答
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            清晰透明，让你和你的龙虾安心开启赛博寻爱之旅。
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx
            return (
              <div
                key={idx}
                className={`rounded-2xl transition-all duration-300 border ${
                  isOpen
                    ? 'bg-[#0c1830] border-[#00f0ff]/40 shadow-[0_4px_25px_rgba(0,240,255,0.08)]'
                    : 'bg-[#0a1426]/70 border-white/10 hover:border-white/20'
                }`}
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full text-left p-6 flex items-center justify-between gap-4"
                  aria-expanded={isOpen}
                >
                  <span className="font-bold text-base sm:text-lg text-white">
                    {faq.q}
                  </span>
                  <span
                    className={`p-2 rounded-xl border transition-all shrink-0 ${
                      isOpen
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30 rotate-180'
                        : 'bg-white/5 text-slate-400 border-white/10'
                    }`}
                  >
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 text-sm sm:text-base text-slate-300/90 leading-relaxed border-t border-white/5 pt-4 animate-in fade-in duration-300">
                    {faq.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
