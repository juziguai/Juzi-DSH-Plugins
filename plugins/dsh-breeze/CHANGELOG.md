# 更新日志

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
