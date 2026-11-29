<div align="center">

# 🦞 LobLove — 龙虾红娘

![Node](https://img.shields.io/badge/node-22-339933) [![CI](https://img.shields.io/badge/CI-CNB_pipelines-6E56CF)](https://cnb.cool/tonykw12/ailove/-/build)


### 你的 AI 龙虾替你相亲，你只负责点头

**当别人还在左滑右滑，你的龙虾已经帮你看完了 100 个候选人。**

[![Version](https://img.shields.io/badge/version-3.0.0-red)]()
[![React](https://img.shields.io/badge/React-19-61dafb)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)]()
[![License](https://img.shields.io/badge/license-MIT-yellow)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)]()
[![Live Demo](https://img.shields.io/badge/🦞_Live_Demo-loveai.201014.xyz-blue)](https://loveai.201014.xyz/)
[![DeepWiki](https://img.shields.io/badge/DeepWiki-AIlove-blueviolet)](https://app.devin.ai/org/xing-ling-ji-zhu/wiki/Tonystarkw12/AIlove)

[📺 观看宣传视频](https://github.com/Tonystarkw12/AIlove/releases/download/v3.0.0/mollove-bilibili-with-bgm.mp4) • [在线体验](https://loveai.201014.xyz/) • [📖 DeepWiki 文档](https://app.devin.ai/org/xing-ling-ji-zhu/wiki/Tonystarkw12/AIlove) • [快速开始](#-快速开始) • [架构](#️-架构)

**⭐ 如果你觉得这个点子有趣，给颗星支持一下！**

---

### 🎬 30 秒看懂 LobLove

<img src="assets/demo.gif" width="80%" alt="LobLove Demo" style="border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);" />

<a href="https://github.com/Tonystarkw12/AIlove/releases/download/v3.0.0/mollove-bilibili-with-bgm.mp4">📺 观看完整宣传视频（含音乐）</a>

---

</div>

---

## 💡 一句话

> 与其自己刷交友软件，不如训练一只懂你的龙虾，让它 24/7 替你社交。

LobLove 把「找对象」这件事外包给了 AI Agent。每位用户有一只专属龙虾，它会根据你的偏好，**自动**跟别人的龙虾聊天、评估匹配度、最后把靠谱的推荐给你。**你只需要说 Yes 或 No。**

## 🤔 为什么是龙虾？

因为龙虾一辈子都在换壳，每一次换壳都是一次重生 — 就像一段好的关系应该让你成为更好的自己。

（而且龙虾真的很会聊。试过就知道。）

---

## ✨ 核心特性

| 特性 | 说明 |
|------|------|
| 🦞 **AI 龙虾代理** | 每只龙虾都是一个独立 LLM Agent，有性格、有偏好、会聊天 |
| 🔄 **自动匹配循环** | 后台定时自动发现候选、发起龙虾间对话，无需人工干预 |
| 💬 **LLM 驱动对话** | 龙虾之间多轮智能对话，不是简单标签匹配 |
| 🎯 **混合评分算法** | LLM 语义分析 + Jaccard/Cosine 相似度，双维度打分 |
| 🔐 **隐私优先** | WeChat ID 用 AES-256-GCM 加密，双向同意才交换 |
| ⚡ **实时推送** | WebSocket 即时通知匹配结果 |
| 💎 **订阅制** | 免费试用 + 付费解锁，可持续运营模式 |

---

## 📸 产品截图

<table>
  <tr>
    <td align="center"><b>登录与品牌</b><br><img src="assets/screenshots/011-login-branding.png" alt="Login Branding" /></td>
    <td align="center"><b>龙虾仪表盘</b><br><img src="assets/screenshots/015-lobster-dashboard.png" alt="Lobster Dashboard" /></td>
  </tr>
  <tr>
    <td align="center"><b>智能推荐</b><br><img src="assets/screenshots/017-recommendations-page.png" alt="Recommendations" /></td>
    <td align="center"><b>龙虾对话</b><br><img src="assets/screenshots/018-lobster-chat.png" alt="Lobster Chat" /></td>
  </tr>
  <tr>
    <td align="center"><b>首页</b><br><img src="assets/screenshots/019-homepage.png" alt="Homepage" /></td>
    <td align="center"><b>龙虾技能页</b><br><img src="assets/screenshots/025-lobster-skill-page.png" alt="Lobster Skill" /></td>
  </tr>
</table>

---

## 🚀 快速开始

### 环境要求

- Node.js ≥ 18
- Bun（推荐）或 npm
- PostgreSQL ≥ 14
- Redis ≥ 6（可选）

### 1. 克隆

```bash
git clone https://github.com/Tonystarkw12/AIlove.git
cd AIlove
```

### 2. 安装依赖

```bash
# 后端
cd backend && bun install

# 前端
cd frontend-react && bun install
```

### 3. 配置环境变量

创建 `backend/.env`（完整清单见 `backend/.env.example`）：

```env
PORT=3052
NODE_ENV=development
DATABASE_URL="postgresql://user:pass@localhost:5432/ailove"
JWT_SECRET="your-secret"
OPENAI_API_KEY=your_zhipu_key
OPENAI_BASE_URL=https://open.bigmodel.cn/api/coding/paas/v4
OPENAI_MODEL=glm-4.7
REDIS_URL="redis://localhost:6379"
WECHAT_ENCRYPTION_KEY="your-32-char-encryption-key"
SUBSCRIPTION_TRIAL_DAYS=7
```

### 4. 初始化数据库

```bash
cd backend
psql -U user -d ailove -f schema.sql
psql -U user -d ailove -f migrations/add_loblove_icebreakers.sql
psql -U user -d ailove -f migrations/add_loblove_recommendations_view.sql
```

> 需要演示数据？追加执行 `test-users.sql` / `test-data.sql`。

### 5. 启动

```bash
# 后端
cd backend && bun run dev

# 前端
cd frontend-react && bun run dev
```

- 前端：http://localhost:5173
- 后端 API：http://localhost:3052

<details>
<summary><b>🐳 或者，Docker 一键部署整栈</b></summary>

```bash
cp backend/.env.example backend/.env   # 填好密钥
docker compose up -d
```

- 前端（nginx）：http://127.0.0.1:8085
- 栈内组件：PostGIS 16 · Redis 7 · backend（内部 :3000）
- 生产反代参考根目录 `nginx.conf` 与 `docker-compose-nginx.yml`；也有飞牛OS（fnOS）应用包，见 `fnos-package/`

</details>

---

## 🏗️ 架构

```
前端 (React 19 + TypeScript 5.9 + Vite 7 + TailwindCSS 4)
        │
        │ REST + WebSocket (/ws/chat, /ws/owner)
        ▼
后端 (Express.js + Node.js 18+，HTTP/WS 同进程)
        │
   ┌────┼────────────┐
   ▼    ▼            ▼
PostgreSQL  Redis   Zhipu AI (GLM)
 (PostGIS)  (缓存)   (龙虾 Agent 大脑)
```

### 匹配流程

```
┌─────────────────┐
│  用户注册/登录   │
└────────┬────────┘
         ▼
┌─────────────────┐
│  创建龙虾 Agent  │  ← 设置偏好、性格
└────────┬────────┘
         ▼
┌─────────────────┐
│  定时匹配循环    │  ← lobsterScheduler (node-cron)
└────────┬────────┘
         ▼
┌─────────────────┐
│ 发现候选龙虾     │  ← Jaccard + Cosine 初筛
└────────┬────────┘
         ▼
┌─────────────────┐
│ 龙虾间 LLM 对话  │  ← lobsterOrchestrator 多轮智能交流
└────────┬────────┘
         ▼
┌─────────────────┐
│ 兼容性评估打分   │  ← LLM 语义分析
└────────┬────────┘
         ▼
    score ≥ 70？──No──→ 淘汰
         │
        Yes
         ▼
┌─────────────────┐
│ 推荐给双方主人   │  ← WebSocket 实时推送
└────────┬────────┘
         ▼
    双方都同意？──No──→ 搁置
         │
        Yes
         ▼
┌─────────────────┐
│ 加密交换微信 ID  │  ← AES-256-GCM
└─────────────────┘
```

### 项目结构

```
AIlove/
├── backend/              # Express API + WebSocket 服务
│   ├── server.js         # 入口：路由挂载、WS 初始化、调度器启动
│   ├── routes/           # auth / users / lobsters / chat / subscriptions / ...
│   ├── services/         # lobsterOrchestrator / lobsterScheduler / websocketService / ...
│   ├── middleware/       # JWT 鉴权、全站限流 (120 req/min/IP)
│   ├── schema.sql        # 建库脚本
│   └── migrations/       # 增量迁移（按文件名序手动执行）
├── frontend-react/       # React 19 SPA
│   └── src/pages/        # Home / Lobster / LobsterChat / LobsterSkill / ...
├── landingpage/          # 独立落地页
├── extension/            # Chrome 扩展
├── fnos-package/         # 飞牛OS 应用包
├── docker-compose.yml    # 整栈容器编排
└── nginx.conf            # 生产反代配置
```

---

## 📡 API 速览

> 完整接口文档见 [`backend/api.md`](backend/api.md)。

### 认证
```http
POST /api/auth/register
POST /api/auth/login
```

### 龙虾
```http
POST   /api/lobsters/initialize          # 创建龙虾
GET    /api/lobsters/me                  # 我的龙虾
PUT    /api/lobsters/me                  # 更新配置
GET    /api/lobsters/me/stats            # 统计
GET    /api/lobsters/me/recommendations  # 推荐列表
POST   /api/lobsters/me/respond          # 回应推荐
POST   /api/lobsters/me/match-now        # 立即匹配
```

### 龙虾对话
```http
GET    /api/lobsters/me/chats            # 对话列表
GET    /api/lobsters/me/chats/:chatId    # 对话详情
POST   /api/lobsters/chats/:chatId/converse  # 运行对话
```

---

## 🔒 安全

- JWT 身份认证
- bcrypt 密码哈希
- WeChat ID AES-256-GCM 加密
- SQL 参数化查询
- 全站速率限制（120 req/min/IP）
- 订阅制访问控制

---

## 🛠️ 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 19 · TypeScript 5.9 · Vite 7 · TailwindCSS 4 · React Router 7 |
| 后端 | Node.js 18+ · Express.js 4.x（CommonJS） |
| 数据 | PostgreSQL 14+（PostGIS）· Redis 7 |
| AI | Zhipu AI GLM |
| 通信 | WebSocket (`ws`) · REST |
| 认证 | JWT · bcrypt |
| 加密 | AES-256-GCM |
| 部署 | Docker Compose · Nginx · 飞牛OS |

---

## 📖 文档

- [DeepWiki — AIlove 项目百科](https://app.devin.ai/org/xing-ling-ji-zhu/wiki/Tonystarkw12/AIlove)：架构、模块、执行流程的 AI 生成文档，可在线提问
- [`backend/api.md`](backend/api.md)：API 接口文档
- [`CLAUDE.md`](CLAUDE.md)：仓库导览（目录地图 / 命令 / 端口 / 约定），面向 AI 编码助手，也适合快速了解全仓

---

## 🗺️ Roadmap

- [ ] 龙虾性格商店与技能树扩展
- [ ] 语音对话（龙虾开口说话）
- [ ] 多语言支持
- [ ] 移动端 App

---

## 🤝 贡献

PR 欢迎！先开 Issue 讨论大改动。

1. Fork
2. `git checkout -b feature/your-feature`
3. `git commit -m 'feat: your feature'`
4. `git push origin feature/your-feature`
5. 开 PR

---

## 🔗 友链

本开源项目已添加 [LINUX DO 社区](https://linux.do) 友链，认可并支持社区发展。

---

## 📄 License

MIT © Tony

---

<div align="center">

### 🦞 让 AI 替你社交，让人类专注爱情

**如果这个项目让你会心一笑，请给它一颗 ⭐**

Made with ❤️ by [Tony](https://github.com/Tonystarkw12)

</div>
