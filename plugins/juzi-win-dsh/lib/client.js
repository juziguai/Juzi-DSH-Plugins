window.__ModuleLoader__.load({
  id: '@juzi/juzi-win-dsh',
  factory: require => {
    const React = require('react');
    const h = React.createElement;
    const BUNDLE_KEY = '@juzi/juzi-win-dsh';
    const STATUS_API = 'api/juzi.win.status';

    const CSS = `
.jw-panels{--jw-text:var(--dsw-alias-label-primary,#202631);--jw-muted:var(--dsw-alias-label-secondary,#6f7785);--jw-line:var(--dsw-alias-border-l3,#e5e7eb);--jw-surface:var(--dsw-alias-bg-layer-1,transparent);--jw-subtle:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));--jw-accent:var(--dsw-alias-brand-primary,#3971df);--jw-ok:var(--dsw-alias-state-success-primary,#009b43);--jw-warn:var(--dsw-alias-state-warning-primary,#b77200);--jw-err:var(--dsw-alias-state-error-primary,#d93025);display:grid;gap:24px;margin:0;font-size:13px;line-height:1.6;color:var(--jw-text);min-width:0}
.jw-panels *{box-sizing:border-box}
.jw-panel{display:grid;gap:10px;min-width:0}
.jw-panel h3{margin:0;font-size:14px;font-weight:500;color:var(--jw-text)}
.jw-panel h4{margin:0 0 6px;font-size:13px;font-weight:500;color:var(--jw-text)}
.jw-panel p{margin:0;color:var(--jw-muted);font-size:12.5px;line-height:1.6}
.jw-card{min-width:0;border:0.5px solid var(--jw-line);border-radius:var(--dsw-radius-md,10px);background:var(--jw-surface);overflow:hidden}
.jw-card>*+*{border-top:0.5px solid var(--jw-line)}
.jw-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px}
.jw-row-body{flex:1;min-width:180px;display:grid;gap:3px}
.jw-title-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.jw-row strong{font-weight:500;color:var(--jw-text)}
.jw-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:none}
.jw-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:30px;padding:4px 12px;border-radius:var(--dsw-radius-sm,7px);border:0.5px solid var(--jw-line);background:transparent;color:var(--jw-text);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}
.jw-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 6%,transparent)}
.jw-btn-primary{border-color:var(--jw-accent);background:var(--jw-accent);color:#fff}
.jw-btn-primary:hover:not(:disabled){opacity:.9;background:var(--jw-accent)}
.jw-btn:disabled{opacity:.5;cursor:default}
.jw-btn:focus-visible{outline:2px solid var(--jw-accent);outline-offset:2px}
.jw-badge{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:500;line-height:1.4;background:var(--jw-subtle);color:var(--jw-muted)}
.jw-badge-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.jw-badge[data-tone=ok]{color:var(--jw-ok);background:color-mix(in srgb,var(--jw-ok) 12%,transparent)}
.jw-badge[data-tone=warn]{color:var(--jw-warn);background:color-mix(in srgb,var(--jw-warn) 12%,transparent)}
.jw-badge[data-tone=error]{color:var(--jw-err);background:color-mix(in srgb,var(--jw-err) 12%,transparent)}
.jw-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;padding:14px 16px}
.jw-metric{display:grid;gap:2px;padding:10px 12px;border-radius:var(--dsw-radius-sm,8px);background:var(--jw-subtle);min-width:0}
.jw-metric-label{font-size:11.5px;color:var(--jw-muted)}
.jw-metric-val{font-size:13px;font-weight:500;color:var(--jw-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jw-block{padding:14px 16px;display:grid;gap:8px}
.jw-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.jw-tag{display:inline-flex;align-items:center;padding:2px 7px;border-radius:var(--dsw-radius-xs,5px);border:0.5px solid var(--jw-line);background:var(--jw-subtle);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;color:var(--jw-text)}
.jw-tag[data-kind=write]{border-color:color-mix(in srgb,var(--jw-warn) 38%,var(--jw-line))}
.jw-notice{padding:12px 16px;font-size:12.5px;line-height:1.6;color:var(--jw-muted);background:color-mix(in srgb,var(--jw-warn) 9%,transparent)}
.jw-notice[data-tone=error]{color:var(--jw-err);background:color-mix(in srgb,var(--jw-err) 9%,transparent)}
.jw-notice[data-tone=ok]{color:var(--jw-ok);background:color-mix(in srgb,var(--jw-ok) 9%,transparent)}
.jw-hints{margin:0;padding:14px 16px 14px 32px;display:grid;gap:8px;color:var(--jw-muted);font-size:12.5px}
.jw-hints strong{color:var(--jw-text);font-weight:500}
.jw-hints code,.jw-notice code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;padding:1px 5px;border-radius:4px;background:var(--jw-subtle);color:var(--jw-text)}
html[data-ds-dark-theme] .jw-panels,body[data-ds-dark-theme] .jw-panels{--jw-ok:#5bd187;--jw-warn:#f0b44c;--jw-err:#ff7b82}
`;

    const CONFIRM_MODE_LABELS = {
      always: '严格确认（always）',
      allowlist: '白名单放行（allowlist）',
      off: '仅宿主审批（off）',
    };

    const PROBE_ERRORS = {
      python_not_found: '未找到配置的 Python 解释器，请确认 PATH 或在插件配置中指定绝对路径。',
      timeout: 'Python 运行环境探测超时，请检查解释器是否阻塞或被安全软件拦截。',
      invalid_probe_output: 'Python 探测输出异常，请检查解释器是否正常可用。',
      probe_failed: 'Python 运行环境探测失败，请检查解释器路径与权限。',
    };

    async function fetchStatus(probe, signal) {
      const url = probe ? `${STATUS_API}?probe=1` : STATUS_API;
      const combinedSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? (signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000))
        : signal;
      const response = await fetch(url, {
        signal: combinedSignal,
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || '读取插件状态失败');
      return data;
    }

    function resolveBadge(status, loading, error) {
      if (loading && !status) return { tone: 'muted', text: '正在读取状态…' };
      if (error) return { tone: 'error', text: '状态接口不可用' };
      if (!status) return { tone: 'muted', text: '等待连接' };
      if (!status.isWindows) return { tone: 'warn', text: `非 Windows 平台（${status.platform}）` };
      if (status.mcp?.ready) return { tone: 'ok', text: 'Windows 桌面控制已就绪' };
      if (status.mcp?.registeredTools > 0) return { tone: 'warn', text: 'Windows · MCP 工具部分就绪' };
      return { tone: 'warn', text: 'Windows · 等待 MCP 工具注册' };
    }

    function Badge({ tone, text }) {
      return h('span', { className: 'jw-badge', 'data-tone': tone },
        h('span', { className: 'jw-badge-dot', 'aria-hidden': true }),
        text);
    }

    function ProbeResult({ probe }) {
      if (!probe) return null;
      if (!probe.ok) {
        return h('div', { className: 'jw-notice', 'data-tone': 'error', role: 'alert' },
          PROBE_ERRORS[probe.error] || PROBE_ERRORS.probe_failed);
      }
      if (!probe.pillowAvailable) {
        return h('div', { className: 'jw-notice', 'data-tone': 'warn', role: 'status' },
          `已检测到 Python ${probe.pythonVersion}，但缺少 Pillow 截图依赖。请在 PowerShell 运行 `,
          h('code', null, "python -m pip install 'Pillow>=11.2.1'"),
          ' 后重新启用插件。');
      }
      return h('div', { className: 'jw-notice', 'data-tone': 'ok', role: 'status' },
        `环境检测通过：Python ${probe.pythonVersion} · Pillow (PIL) 已就绪${probe.cached ? '（近期缓存）' : ''}。`);
    }

    function RuntimeCard({ status, loading, error, probing, onRefresh, onProbe }) {
      const badge = resolveBadge(status, loading, error);
      const registered = status?.mcp?.registeredTools ?? 0;
      const expected = status?.mcp?.expectedTools ?? 21;
      const timeoutSec = Math.round((status?.timeoutMs ?? 120000) / 1000);
      const pyLabel = status?.pythonConfigured === 'auto'
        ? 'auto（PATH 默认）'
        : (status?.pythonConfigured || 'auto');

      return h('section', { className: 'jw-panel', 'aria-label': 'Windows 桌面控制运行状态' },
        h('h3', null, '运行状态与环境健康'),
        h('div', { className: 'jw-card' },
          h('div', { className: 'jw-row' },
            h('div', { className: 'jw-row-body' },
              h('div', { className: 'jw-title-line' },
                h('strong', null, 'Windows Desktop Control'),
                h(Badge, badge)),
              h('p', null, status?.isWindows === false
                ? '本插件专为 Windows 桌面（win32）提供 UIA / OCR / WGC / CDP 控制能力；非 Windows 系统不会激活本地桌面操作。'
                : '通过本地 stdio MCP 服务（win）向模型提供窗口读写、UIA 控件树、OCR 识字与受控键鼠操作。')),
            h('div', { className: 'jw-actions' },
              h('button', { type: 'button', className: 'jw-btn', disabled: loading || probing, onClick: onRefresh }, '刷新状态'),
              h('button', { type: 'button', className: 'jw-btn jw-btn-primary', disabled: probing || status?.isWindows === false, onClick: onProbe },
                probing ? '检测中…' : '检测运行环境'))),
          error ? h('div', { className: 'jw-notice', 'data-tone': 'error', role: 'alert' }, error) : null,
          h(ProbeResult, { probe: status?.probe }),
          h('div', { className: 'jw-metrics' },
            h('div', { className: 'jw-metric' },
              h('span', { className: 'jw-metric-label' }, '已注册 MCP 工具'),
              h('span', { className: 'jw-metric-val', title: status?.mcp?.missingTools?.join('、') || undefined }, `${registered} / ${expected}`)),
            h('div', { className: 'jw-metric' },
              h('span', { className: 'jw-metric-label' }, 'Python 解释器'),
              h('span', { className: 'jw-metric-val', title: pyLabel }, pyLabel)),
            h('div', { className: 'jw-metric' },
              h('span', { className: 'jw-metric-label' }, '单次调用超时'),
              h('span', { className: 'jw-metric-val' }, `${timeoutSec} 秒`)),
            h('div', { className: 'jw-metric' },
              h('span', { className: 'jw-metric-label' }, '插件版本'),
              h('span', { className: 'jw-metric-val' }, status?.pluginVersion ? `v${status.pluginVersion}` : '—')))));
    }

    function PolicyCard({ status }) {
      const writeTools = status?.approvalRequiredTools ?? [
        'click', 'scroll', 'type_text', 'press_keys', 'hover', 'drag',
        'launch_app', 'manage_window', 'action_batch', 'input_batch',
        'clipboard', 'system', 'chrome_cdp',
      ];
      const readTools = status?.readOnlyTools ?? [
        'list_windows', 'focus_window', 'screenshot', 'inspect_ui',
        'get_focused_text', 'read_screen_text', 'find_text', 'wait',
      ];
      const modeText = CONFIRM_MODE_LABELS[status?.confirmMode] || '严格确认（always）';

      return h('section', { className: 'jw-panel', 'aria-label': '高风险操作审批策略' },
        h('h3', null, '高风险操作审批策略'),
        h('div', { className: 'jw-card' },
          h('div', { className: 'jw-row' },
            h('div', { className: 'jw-row-body' },
              h('div', { className: 'jw-title-line' },
                h('strong', null, 'DSH 原生写操作审批门禁'),
                h(Badge, { tone: status?.approvalEnabled === false ? 'warn' : 'ok', text: modeText })),
              h('p', null, '当会话审批策略为 ask 时，宿主会拦截桌面写操作并展示动作摘要。网页填充值、剪贴板写入值和识别出的密码或令牌会隐藏。'))),
          h('div', { className: 'jw-block' },
            h('h4', null, '触发原生审批的写操作（共 ' + writeTools.length + ' 项）'),
            h('p', null, '其中 manage_window（不含 get_work_area）、clipboard（set/clear/restore）、system（亮度/音量/静音/锁屏）与 chrome_cdp（写动作）仅在写入分支触发审批。'),
            h('div', { className: 'jw-tags' },
              writeTools.map(tool => h('span', { className: 'jw-tag', 'data-kind': 'write', key: tool }, tool)))),
          h('div', { className: 'jw-block' },
            h('h4', null, '免审批的只读观测工具（共 ' + readTools.length + ' 项）'),
            h('p', null, '用于窗口枚举、UIA 控件树读取、OCR 识字与等待状态变化（focus_window 仅切前台，不触发写审批）。'),
            h('div', { className: 'jw-tags' },
              readTools.map(tool => h('span', { className: 'jw-tag', key: tool }, tool))))));
    }

    function TroubleshootingCard() {
      return h('section', { className: 'jw-panel', 'aria-label': '快速排查提示' },
        h('h3', null, '排查与使用提示'),
        h('div', { className: 'jw-card' },
          h('ul', { className: 'jw-hints' },
            h('li', null, h('strong', null, 'UAC 提权与受保护窗口：'),
              '普通权限下无法操作管理员权限窗口（如任务管理器、UAC 对话框）；密码管理器与锁屏界面受安全边界保护，调用会返回 ',
              h('code', null, 'forbidden_window'), '。'),
            h('li', null, h('strong', null, 'Chrome / Edge 后台网页控制（CDP）：'),
              '在浏览器打开 ', h('code', null, 'chrome://inspect/#remote-debugging'),
              ' 并允许远程调试后，可通过 ', h('code', null, 'chrome_cdp'), ' 免截图、免抢鼠标直接读写网页控件。'),
            h('li', null, h('strong', null, '自定义 Python 解释器：'),
              '若使用虚拟环境或非默认 PATH 解释器，请在 profile patch 中配置 ', h('code', null, 'python'),
              ' 绝对路径，并确认已安装 ', h('code', null, 'Pillow>=11.2.1'), '。'))));
    }

    function apply(ctx) {
      const resetListeners = new Set();
      if (typeof ctx?.effect === 'function' && typeof document !== 'undefined') {
        ctx.effect(() => {
          const style = document.createElement('style');
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => style.remove();
        });
      }
      if (typeof ctx?.on === 'function') {
        ctx.on('connection/reset', () => resetListeners.forEach(fn => fn()));
      }

      function WinConfigPanel() {
        const [status, setStatus] = React.useState(null);
        const [loading, setLoading] = React.useState(true);
        const [probing, setProbing] = React.useState(false);
        const [error, setError] = React.useState(null);
        const [tick, setTick] = React.useState(0);

        React.useEffect(() => {
          const onReset = () => setTick(v => v + 1);
          resetListeners.add(onReset);
          return () => resetListeners.delete(onReset);
        }, []);

        React.useEffect(() => {
          const controller = new AbortController();
          setLoading(true);
          fetchStatus(false, controller.signal)
            .then(data => {
              if (!controller.signal.aborted) {
                setStatus(data);
                setError(null);
              }
            })
            .catch(err => {
              if (!controller.signal.aborted) {
                setError(err instanceof Error ? err.message : '读取插件状态失败');
              }
            })
            .finally(() => {
              if (!controller.signal.aborted) setLoading(false);
            });
          return () => controller.abort();
        }, [tick]);

        async function handleProbe() {
          setProbing(true);
          setError(null);
          try {
            const data = await fetchStatus(true);
            setStatus(data);
          } catch (err) {
            setError(err instanceof Error ? err.message : '运行环境检测失败');
          } finally {
            setProbing(false);
          }
        }

        return h('div', { className: 'jw-panels', 'data-plugin-panel': BUNDLE_KEY },
          h(RuntimeCard, {
            status,
            loading,
            error,
            probing,
            onRefresh: () => setTick(v => v + 1),
            onProbe: handleProbe,
          }),
          h(PolicyCard, { status }),
          h(TroubleshootingCard));
      }

      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: BUNDLE_KEY,
      }, WinConfigPanel));
    }

    return { apply, inject: ['slots'] };
  },
});
