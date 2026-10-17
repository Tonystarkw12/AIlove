# AI 姻缘坊 浏览器插件

网页版 https://loveai.201014.xyz 的插件封装：popup 内登录（JWT），直接展示个人信息，一键进入网页版并自动登录。

## 功能

- 邮箱密码登录（`POST /api/auth/login`），token 存 `chrome.storage.local`
- 展示昵称、邮箱、VIP、积分、等级、精灵球、今日/累计匹配、资料完整度、标签等（`GET /api/users/me/status` + `GET /api/users/me/profile`）
- 「打开网页版」按钮：content script 在站点加载前把 token 写入其 localStorage，网页版自动登录（站点 `AuthContext` 从 localStorage 读 token）
- token 过期（401）自动清除并回到登录页

## 安装（Chrome/Edge，未打包模式）

1. 打开 `chrome://extensions`
2. 右上角开启「开发者模式」
3. 「加载已解压的扩展程序」→ 选择本目录（`extension/`）

## 打包 .crx

```bash
# 私钥在 repo 根：ailove-extension.pem（必须放 extension/ 目录外）
google-chrome --pack-extension=/home/tony/ailove-realtime/extension \
  --pack-extension-key=/home/tony/ailove-realtime/ailove-extension.pem \
  --no-sandbox --user-data-dir=/tmp/chrome-crx-pack
# 产物：/home/tony/ailove-realtime/extension.crx（CRX3 格式）
```

- `ailove-extension.pem` 是扩展的更新身份标识（同一 key = 同一 extension ID）。**保密，勿提交、勿丢失**；丢了就无法再对同一 ID 发更新。
- 私钥丢失可重新生成：`openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out ailove-extension.pem`（ID 会变）。
- 注意：Windows/macOS 的 Chrome 拒绝安装非商店 .crx（需企业策略 `ExtensionInstallSources` 或上架 Web Store）；Linux Chrome 可拖入安装。本地开发用「加载已解压的扩展程序」即可。

## 文件

- `manifest.json` — MV3，`host_permissions: https://loveai.201014.xyz/*`
- `popup.html` / `popup.js` — 登录 + 信息展示
- `content.js` — token 同步到网页版 localStorage（document_start）

## 说明

- 站点 nginx 设置 `X-Frame-Options: SAMEORIGIN`，无法用 iframe 直接嵌网页版，故 popup 为原生实现、直连 API。
- 登录/信息接口与网页版完全一致，后端无需任何改动。
