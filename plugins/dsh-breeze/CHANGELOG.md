# 更新日志

## [0.5.1] - 2026-11-29

### 新增

- 原生融入 DSH `0.2.2` 输入框右侧工具位（`conversation.input.right`）：挂载紧凑语音控制触发器与点击弹层（自动朗读、概要/全文模式、常用音色快切与工作台跳转），与官方语音输入麦克风对称呼应。
- `conversation.input.dock` 改为默认空闲零占位，仅在合成、播放、暂停或报错时展开迷你播报条，并补充暂停/继续与错误关闭控制。
- 接入 `plugins.bundle.config` 插件详情页快捷配置卡片，并适配 `sidebar.panellist` 的 `{ size, active }` 入口图标协议以兼容官方 `entry-customization`。

### 修复

- 配置写回失败时不再乐观覆盖本地缓存与 `localStorage`，保留 404 旧路由回退并加入序号锁防止慢返回的状态刷新覆盖最新保存；主面板语速滑块增加防抖合并。

## [0.5.0] - 2026-11-29

### 变更

- 补全独立版 0.3.0 的完整能力：Chrome 扩展 Cookie 自动同步（回环 `POST /v1/cookies`）、面板粘贴 Cookie、CDP 只读导出、HTTP 静默每日签到与 Playwright 兜底签到。
- 恢复 `breeze_login`（key/cookies/web/export/import/window）与 `breeze_checkin` Agent 工具；宿主启动后自动签到（30 分钟检查、8 小时窗口、单飞互斥）。
- 宿主回环服务同时承载本机 `/v1/tts` 语音桥接；`GET /v1/ping` 返回服务状态与登录态到期时间。
- 本机 `/v1/tts` 恢复零配置调用（撤销 0.4.0 的 `JUZI_BREEZE_TTS_TOKEN` 令牌门），与独立版行为一致。
- 打包范围包含 `py/`、`tools/` 与内置 `extensions/breeze-cookie-sync/`（不随包捆绑 GPL-3.0 第三方扩展）。
- 安全与边界加固：
  - 新增 WAV 头校验、面板路由 JSON Content-Type 与请求体对象校验；
  - `login` / `config` / `breeze_login` 改为先远程校验 API Key 有效再落盘，避免无效密钥覆盖已有配置；
  - `/api/juzi.breeze.{config,settings}` 的 `GET` 改为只读，且 Web 路由禁止覆写 `pythonPath`、`chromeProfileDir` 及非官方 `apiBase`；
  - 消除硬编码本机 Python 路径与私有默认音色 ID，默认使用 `PYTHON`/`python` 并从账户音色列表自动回退；
  - 修复 `tools/import_cookies.py` 跳过 `#HttpOnly_` Netscape Cookie 行的解析缺陷，运行时版本号改为读取 `package.json`。

## [0.4.0] - 2026-11-29

### 变更

- 纳入 Juzi DSH 插件仓库，保留语音工作台、点读和朗读、音色工坊、账单及 Agent 语音工具。
- 余额、套餐、音色和用量通过 BreezeBlue Developer API 读取。先校验 API Key，再保存到宿主配置。积分签到在 BreezeBlue 官网完成。
- 本机 TTS 桥接使用独立令牌启用，调用方在请求中携带 Bearer 令牌。
