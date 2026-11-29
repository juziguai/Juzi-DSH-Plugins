# 大肥鱼-语音 · dsh-breeze

给 DeepSeek Harness 打造的 **BreezeBlue 账户与大肥鱼全栈语音工作台插件**：对话点读与自动朗读、音色工坊（一句话设计 / 样本克隆 / 0 积分公共试听）、情绪预设与语速控制、积分账单明细、HTTP 静默每日签到、Chrome 扩展自动同步 Cookie、大肥鱼智能语音陪伴与本地回环 TTS 桥接（`127.0.0.1:18766/v1/tts`）。

侧边栏入口：**大肥鱼-语音**。

## 组成模块

| 模块 | 位置 | 作用 |
|---|---|---|
| 宿主插件 | `lib/index.js` | Agent 工具注册（`breeze_tts` / `breeze_speak` 等）+ 音色设计/克隆/试听代理 + 智能陪伴 + 定时单飞签到 + 本地回环同步与 TTS 桥接服务 |
| Web 客户端 | `lib/client.js` | 侧边栏工作台（账户账单、TTS 试音与 WAV 下载、音色工坊、陪伴设置）+ 输入框右侧快捷语音弹层 + 零空闲占位播报条 + 对话消息点读按钮 + 插件管理器原生配置卡片 |
| Chrome 扩展 | `extensions/breeze-cookie-sync/` | `v1.1.0`，每 6 小时把 `breezeblue.ai` / `breeze.blue` Cookie 推送给本地插件 |
| 兜底脚本 | `py/breeze_checkin.py` | Cookie 缺失或失效时用 Playwright 隔离浏览器兜底签到 |
| CLI 工具 | `tools/import_cookies.py` | 把浏览器导出的 Cookie JSON 或 Netscape `cookies.txt` 转成插件登录态 |

## 3 步上手

1. **安装/重载插件**：在 DSH 插件管理器添加本目录（或与独立版切换），对 `@juzi/dsh-breeze` 关闭再开启，或重启 DSH。插件声明的宿主范围是 `>=0.2.1-rc.3 <0.2.3-0`，Node.js 需支持 `AbortSignal.any`（>=20.3.0）。
2. **配置 API Key**：打开 DSH 侧边栏「大肥鱼-语音」→ 粘贴 `brz_...` → 点击「保存并校验」（先校验有效再保存，页面只显示密钥尾号）。
3. **接入登录态**（三种方式任选其一）：
   - **推荐（全自动）**：`chrome://extensions` → 开启开发者模式 → 加载已解压的扩展程序 → 选择 `extensions/breeze-cookie-sync` → 打开已登录的 Breeze 页面 → 点击扩展图标「立即同步」；
   - **面板直接粘贴（零命令行）**：在面板点击「粘贴 Cookie」→ 粘贴浏览器扩展（如用户自行安装的 Cookie-Editor）导出的 JSON 数组或 Netscape `cookies.txt` → 点击「保存并验证 Cookie」；
   - **CLI 备用**：运行 `python tools/import_cookies.py "文件.json"`。

## 核心功能

| 模块 | 能力 | 实现 |
|---|---|---|
| **账户与积分账单** | 余额 / 套餐 / 充值与消费流水 | `GET /v1/balance`（含最近 10 笔 `topups` 与 `charges`）、`GET /v1/entitlements` |
| **HTTP 自动签到** | 免浏览器静默签到 + 到账通知 | 每 30 分钟查 `GET /api/credits/summary`，可领时 `POST /api/credits/daily-claim`（单飞互斥锁 + 8h 窗口保护） |
| **对话点读与自动播报** | 消息气泡点读 / 回复自动朗读 / Agent 播报队列 | `POST /api/juzi.breeze.speak`、`GET /api/juzi.breeze.clip_take`、`GET /api/juzi.breeze.clip_get` |
| **情绪预设与语速** | 6 档精选情绪预设 + `0.5x~2.0x` 语速 + WAV 下载 | `EMOTION_PRESETS`（日常自然/元气开心/撒娇粘人/深夜困倦/小脾气吐槽/温柔安慰）、`voice_settings.speed`、`?download=1` |
| **音色工坊** | 0 积分公共试听 / 一句话设计 / 样本克隆 / 删除 | `/api/juzi.breeze.{preview,design,design_audio,design_save,clone,delete_voice}` |
| **大肥鱼智能陪伴** | 情绪感知语音安慰 + 午/晚餐语音提醒 | `/api/juzi.breeze.companion`（优先调用宿主 `ctx.llm`，6s 超时回退精选台词）、`/api/juzi.breeze.meal` |
| **本地 TTS 桥接** | 供 `WeChatAgent` 等本机服务零配置调用 | `POST http://127.0.0.1:18766/v1/tts`（直接返回本地 WAV 路径与时长） |

## DSH 0.2.2 原生融合

- **`conversation.input.right`（`juzi-breeze-voice-trigger`）**：在输入框右侧工具栏提供紧凑扬声器按钮（带自动朗读/播报状态点与 `data-window-drag-exclude`），点击弹层可快捷开关自动朗读、切换全文/概要模式、快切常用音色、停止播放或直达完整语音工作台。
- **零空闲占位 `conversation.input.dock`（`juzi-breeze-composer-bar`）**：空闲时返回 `null` 不占高度，避免与 Todo/Goal/引用栏拥挤；仅在合成、朗读、暂停或语音异常时展开迷你播报条并提供暂停/继续/停止/关闭控制。
- **`sidebar.panellist` 图标协议**：`SidebarIcon` 接收 `{ size, active }`（默认 `size: 18`），适配侧边栏与 `entry-customization` 的更多菜单。
- **`plugins.bundle.config`（`key: '@juzi/dsh-breeze'`）**：在 DSH 插件管理器详情页内嵌原生主题配置卡，展示 API 连接、余额、Cookie 同步与今日签到状态，并支持切换自动朗读、朗读模式、默认音色、一键刷新与打开完整工作台。

## Agent 工具

| 工具 | 说明 |
|---|---|
| `breeze_status` | 读取余额、充值与消费账单（`topups`/`charges`）、套餐、登录态有效期、`dailyClaim`、情绪预设与最近 TTS 列表 |
| `breeze_login` | `key` 保存 Key；`cookies` 直接导入 Cookie 文本；`web` 打开登录页；`export` CDP 导出；`window` 备用隔离窗口 |
| `breeze_checkin` | 立即执行签到（纯 HTTP 优先，失败回退 Playwright） |
| `breeze_tts` | 合成 WAV 语音（支持 `text`、`voiceId`/`voice_id`、`instruction`/`instructions`、`emotion`、`speed`、`autoPlay`），默认推入对话页播放队列 |
| `breeze_speak` | `breeze_tts` 的对话播报别名，兼容 `voice_id` / `instructions` / `emotion` / `speed` 参数习惯 |
| `breeze_voices` | 列出 BreezeBlue 可用音色（含自定义克隆/设计音色与公共音色、免积分试听 `preview_url`） |

## 本地接口

- `GET/POST /api/juzi.breeze.{status,pulse,voices,history,settings,config,audio,clip_take,clip_get,preview,design_audio,speak}`
  - `/api/juzi.breeze.audio?name=...` 支持 HTTP `Range` 拖拽播放，追加 `&download=1` 触发附件下载
  - `/api/juzi.breeze.preview?voiceId=...` 0 积分代理并缓存 Breeze 官方试听样本
- `POST /api/juzi.breeze.{cookies,login,import,export,checkin,tts,delete_audio,design,design_save,clone,delete_voice,companion,meal}`

## 本机回环（`127.0.0.1:18766`）

- `GET  /v1/ping`（或 `/health`）→ 服务状态、是否已配置 Key 与 `authExpiresAt`
- `POST /v1/cookies`（或 `/sync-cookies`）→ Chrome 扩展同步 Cookie（带 `x-breeze-sync: juzi-breeze-sync-v1`）
- `POST /v1/tts`（或 `/tts`）→ 本地 TTS 合成桥接，请求体 `{ text, voiceId?, instruction?, emotion?, speed?, enqueueClip? }`，返回 `{ ok, path, file, url, bytes, durationSeconds, sampleRate, voiceId }`

端口取 `breeze/config.json` 的 `syncPort`（默认 18766）；变更在下次加载插件时生效。

## 从独立版迁移

仓库版与独立版共用同一个 `DSH_HOME/breeze` 数据目录：`config.json` 中的 API Key、默认音色与朗读偏好，`auth.json` 的登录 Cookie，以及 `tts/` 的 WAV 历史都直接沿用。切换包时把 profile 依赖从独立版目录改到本目录即可，无需重新登录。

## 开发验证

```powershell
node --test scripts/breeze.test.mjs
node --check lib/index.js
node --check lib/client.js
node --check extensions/breeze-cookie-sync/background.js
node --check extensions/breeze-cookie-sync/popup.js
python -m py_compile py/breeze_checkin.py tools/import_cookies.py
```
