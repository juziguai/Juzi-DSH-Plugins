# Juzi-DSH-Plugins

Juzi 自研 DeepSeek Harness（DSH）插件源仓库。各插件独立维护清单、接入配置和说明；根目录提供统一检查入口。

| 插件 | 能力 | 维护入口 |
|---|---|---|
| [dsh-layout-memory](plugins/dsh-layout-memory/README.md) | 记住左右侧栏宽度，冷启动恢复，面板开关与标签由DSH管理 | `lib/memory.js`、`src/client.mjs`、`build/client.mjs` |
| [dsh-quote-annotate](plugins/dsh-quote-annotate/README.md) | 选中文字、添加评论并引用到草稿，已发送引用可折叠查看 | `src/`、`lib/`、`build/client.mjs` |
| [dsh-memory](plugins/dsh-memory/README.md) | 按项目隔离的LocalMemory、独立采集/召回开关及证据管理；本地CLI审核 | `lib/` |
| [dsh-changes](plugins/dsh-changes/README.md) | 执行中实时查看轮次文件变更与差异 | `lib/` |
| [dsh-ultra-effort](plugins/dsh-ultra-effort/README.md) | 模型选择、推理强度动效、内置角标与快速执行（实验） | `src/`、`lib/fast-*.js`、`build/client.mjs` |
| [dsh-model-version-badge](plugins/dsh-model-version-badge/README.md) | 旧版独立角标，已由 Ultra 0.2.2 替代 | 冻结保留，供回退 |
| [dsh-deepseek-tools](plugins/dsh-deepseek-tools/README.md) | 官方 Search / Fetch，复用 DSH MCP 桥接 | `lib/`、`server.py`、`usage_store.py` |
| [juzi-win-dsh](plugins/juzi-win-dsh/README.md) | Windows 窗口、截图、输入、窗口管理、剪贴板、应用启动、OCR找字与远程SSH桥接 | `lib/`、`server.py`、`src/`、`remote/` |
| [dsh-breeze](plugins/dsh-breeze/README.md) | BreezeBlue 语音工作台、HTTP 自动签到、Chrome 扩展 Cookie 同步与本地 TTS 桥接 | `lib/index.js`、`lib/client.js`、`extensions/`、`py/`、`tools/` |
| [dsh-preset-unlock](plugins/dsh-preset-unlock/README.md) | 纯声明型 Agent 预设「解锁模式」，人格来自文本资源 | `prompts/persona.txt`、`build/patch.mjs` |

```text
plugins/       布局记忆、文本引用、变更、Ultra、搜索、电脑控制、语音工作台、解锁模式预设及冻结的旧角标包
scripts/       仓库检查、插件测试与分阶段发布部署工具
deploy/        独立 MCP 接入样例
```

## 开发检查

需要 Node.js、Python 3；根目录检查不需要安装 npm 依赖。

```powershell
npm run client:build
npm run layout:build
npm run preset:check
npm run check
python -m pip install -r plugins/dsh-deepseek-tools/requirements.txt
npm test
```

Ultra 快速执行的 Host/React 集成测试需先解析插件自身依赖，并提供官方测试运行时入口；完整依赖安装命令和环境变量见 [CI 检查配置](.github/workflows/verify.yml)。市场已发布版本以市场索引中的固定源码为准。

`npm test` 检查构建漂移、清单/JS语法、布局宽度记忆与生命周期、引用序列化/存储/交互、变更快照与生命周期、Ultra单包标签与交互、预设生成、搜索配置、语音工作台账户/签到/回环桥接及Python计数并发与凭证边界，不请求真实API。CI另用官方SlotCore、Cordis和预设schema验证声明契约。电脑控制的Windows真机冒烟与隔离回归需单独运行其`tests/smoke_test.py`、`tests/regression_test.py`、`tests/remote_test.py`；包本身没有独立npm测试脚本。
Python 部分设置了 `PYTHON` 时严格使用该解释器，不能 `import mcp` 就报错；未设置时，使用 PATH 中能导入依赖的 `python`。
搜索服务运行时另需使用目标 Python 安装 `plugins/dsh-deepseek-tools/requirements.txt`。

升级到 Ultra 0.2.2 或更新版本后先验证内置角标与动效，再停用旧 Model Version Badge；无须同时维护两个版本。迁移和回退说明见 [Ultra 自述](plugins/dsh-ultra-effort/README.md#模型版本角标)。

各插件的安装、迁移和构建边界见上方对应 README。真实 API 冒烟会产生请求，需主动执行插件的 `smoke_test.py`。

维护者可用 `npm run release -- prepare --python <解释器绝对路径>` 合并构建与验证，输入不变时复用成功回执。`pack` 从固定提交制包，`market` 预览选定市场条目的更新，`deploy` 默认展示部署计划；参数见 `npm run release -- --help`。提交、推送和真实部署仍分别按授权执行。

## 插件市场

「布局记忆」0.1.0记住左右侧栏宽度并在冷启动恢复，支持DSH 0.2.1-rc.3至0.2.2-rc.5；使用方法、兼容边界和停用说明见[插件说明](plugins/dsh-layout-memory/README.md)。

在 DSH「插件 → 发现 → 索引源」添加：

```text
https://raw.githubusercontent.com/juziguai/Juzi-DSH-Plugins/main/marketplace/index.json
```

「轮次变更」0.1.6支持DSH 0.2.1-rc.3至0.2.2-rc.5。安装并启用后，开启新一轮任务，从会话标题右侧或右栏添加页打开「轮次变更」（非 Git 目录亦可用，与官方 Forge「变更请求」互补）。文件在同一标题行下原位展开，差异区支持一键「引用到草稿」；顶部更多菜单提供自动换行、全部展开/折叠，旁侧可复制摘要，并捕获`remove`删除意图与子代理变更。空闲后停止轮询，新轮及文件变更自动刷新；历史仅保留本次 Host 运行期间。

「解锁模式」0.2.0面向DSH 0.2.2-rc.3至0.2.2-rc.5（同步23项官方标准工具组）；安装后手动选择预设，不自动修改默认预设或权限。卸载前保留旧会话需要的 `unlock` 声明，详见插件说明。

Ultra 0.3.2支持DSH 0.2.1-rc.3至0.2.2-rc.5。闪电提供按会话保存的快速执行（实验），默认关闭、空闲时切换、下一轮生效；保持所选模型与推理强度，不代表服务商付费加速。0.3.2通过Portal防裁剪承载`conversation.input.model.options`（如智能体团队协作开关）并支持官方`model.badge`。

「文本引用与批注」0.1.4支持DSH 0.2.1-rc.3至0.2.2-rc.5。在 0.2.2 中原生融入官方选区胶囊工具条（合一提供「引用 | 批注引用」并可在插件详情页切换融合模式），彻底消除双浮条重叠，同时保持 0.2.1 兼容回退；引用只进入草稿，不自动发送。原生chip的键盘接口边界及dock等价入口见[插件说明](plugins/dsh-quote-annotate/README.md)。

「电脑控制」1.1.7 适用于 Windows，兼容 DSH 0.2.1-rc.2 至 0.2.2-rc.5，提供 21 个 MCP 工具。可用 UIA 区分同名按钮、用 OCR 读取被遮挡窗口的文字，也可操作浏览器控件或按顺序执行多步桌面任务，并内置 DSH 插件详情页运行态/安全面板与结构化脱敏审批摘要。安装、首次调用和远程 SSH 配置见[插件说明](plugins/juzi-win-dsh/README.md)。

「搜索与抓取」1.2.0复用官方MCP客户端，支持`freshness`、域名过滤与本地可信`wb-proxy`搜索兜底，限制响应体大小并按剩余预算分配请求与重试超时。Python工作目录位于安装包外，旧版首次迁移时先停用本搜索插件，安装后再启用。

「大肥鱼-语音」0.5.1支持DSH 0.2.1-rc.3至0.2.2-rc.5，提供BreezeBlue账户账单、对话点读与自动朗读、输入框右侧对称语音触发器与空闲零占位播报条、音色工坊、HTTP静默每日签到、Chrome扩展Cookie同步与本机回环`/v1/tts`语音桥接；说明见[插件说明](plugins/dsh-breeze/README.md)。

「记忆」0.2.1面向DSH 0.2.2-rc.1至0.2.2-rc.5，通过官方MCP接入本机独立配置的LocalMemory 2.0.0/schema7，提供按项目隔离的采集/召回开关、完成回合尾部记忆状态卡、证据回执与本地CLI审核；安装配置与回退边界见[插件说明](plugins/dsh-memory/README.md)。

市场名称、插件名称、分类与描述已适配 DSH 中文界面；已安装页的中文描述随对应插件更新生效。

`npm run market:check` 使用官方校验器核对索引格式与固定源码。安装者使用自己的专用 API Key，源码和索引不携带发布者凭证。

## Git 与版本

保留复制来源的 Git 历史；仓库版本以根 `package.json` 为准，插件版本各自维护。
本地配置、密钥、运行数据、缓存和检查点不入库。上游许可证随原插件保留，不替其他组件推断授权。
Markdown 仅跟踪各目录中的 `README.md` 和 `CHANGELOG.md`；其他 Markdown 保留在本地并忽略。`npm run check` 与发布工具 `prepare` 会拒绝 Git 索引中不符合此范围的文件；复用测试回执时也执行此检查。
提交、推送、发布分别执行，不由检查命令触发。用户可见变更记录在 [CHANGELOG.md](CHANGELOG.md)。
