import { basename } from 'node:path';

export const TOOL_PREFIX = 'mcp__win__';

export const WRITE_TOOLS = new Set([
  'action_batch',
  'input_batch',
  'click',
  'scroll',
  'type_text',
  'press_keys',
  'hover',
  'drag',
  'launch_app',
]);

export const APPROVAL_REQUIRED_TOOLS = Object.freeze([
  'click',
  'scroll',
  'type_text',
  'press_keys',
  'hover',
  'drag',
  'launch_app',
  'manage_window',
  'action_batch',
  'input_batch',
  'clipboard',
  'system',
  'chrome_cdp',
]);

export const READ_ONLY_TOOLS = Object.freeze([
  'list_windows',
  'focus_window',
  'screenshot',
  'inspect_ui',
  'get_focused_text',
  'read_screen_text',
  'find_text',
  'wait',
]);

const SECRET_VALUE_RE = /^(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{12,}|AIza[0-9A-Za-z_-]{16,}|AKIA[0-9A-Z]{12,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|Bearer\s+\S{8,}|(?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*\S+)/i;
const HIGH_ENTROPY_TOKEN_RE = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9._~+/=-]{20,}$/;

const MANAGE_LABELS = {
  move: ['移动窗口', 'move window'],
  resize: ['调整窗口大小', 'resize window'],
  set_bounds: ['设置窗口位置与尺寸', 'set window bounds'],
  minimize: ['最小化窗口', 'minimize window'],
  maximize: ['最大化窗口', 'maximize window'],
  restore: ['还原窗口', 'restore window'],
  close: ['关闭窗口', 'close window'],
  tile: ['平铺窗口', 'tile window'],
};

const CDP_LABELS = {
  open_url: ['打开网页', 'open URL'],
  activate_tab: ['切换标签页', 'activate tab'],
  close_tab: ['关闭标签页', 'close tab'],
  click: ['点击网页控件', 'click web element'],
  fill: ['填写网页控件', 'fill web input'],
  press_key: ['发送网页按键', 'press web key'],
};

export function isWriteInvocation(publicName, args = {}) {
  if (typeof publicName !== 'string' || !publicName.startsWith(TOOL_PREFIX)) return false;
  const raw = publicName.slice(TOOL_PREFIX.length);
  if (WRITE_TOOLS.has(raw)) return true;
  if (raw === 'manage_window') return typeof args.action === 'string' && args.action !== 'get_work_area';
  if (raw === 'chrome_cdp') return typeof args.action === 'string' && !['list_tabs', 'inspect_page', 'read_text'].includes(args.action);
  if (raw === 'clipboard') return ['set', 'clear', 'restore'].includes(args.action);
  if (raw === 'system') {
    const hasWrite = key => args[key] !== undefined && args[key] !== null;
    return hasWrite('brightness') || hasWrite('volume') || hasWrite('mute') || args.lock === true;
  }
  return false;
}

function truncateText(text, maxLen = 24) {
  const clean = String(text).replace(/\r\n|\r|\n/g, '↵').replace(/\t/g, '⇥');
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen)}…`;
}

function looksSensitiveValue(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (SECRET_VALUE_RE.test(trimmed)) return true;
  if (!/\s/.test(trimmed) && HIGH_ENTROPY_TOKEN_RE.test(trimmed)) return true;
  return false;
}

function formatTextPreview(value, { forceMask = false, maxLen = 24 } = {}) {
  const text = typeof value === 'string' ? value : '';
  const len = text.length;
  if (!len) return { zh: '空文本', en: 'empty text' };
  if (forceMask || looksSensitiveValue(text)) {
    return { zh: `[敏感内容已脱敏，共 ${len} 字符]`, en: `[redacted, ${len} chars]` };
  }
  const preview = truncateText(text, maxLen);
  const suffixZh = len > maxLen ? `（共 ${len} 字符）` : '';
  const suffixEn = len > maxLen ? ` (${len} chars)` : '';
  return { zh: `「${preview}」${suffixZh}`, en: `"${preview}"${suffixEn}` };
}

function formatWindowRef(args) {
  const partsZh = [];
  const partsEn = [];
  if (Number.isInteger(args.hwnd)) {
    partsZh.push(`窗口 #${args.hwnd}`);
    partsEn.push(`window #${args.hwnd}`);
  }
  if (typeof args.process === 'string' && args.process.trim()) {
    const proc = truncateText(args.process.trim(), 32);
    partsZh.push(`进程 ${proc}`);
    partsEn.push(`process ${proc}`);
  }
  if (typeof args.title === 'string' && args.title.trim()) {
    const title = truncateText(args.title.trim(), 24);
    partsZh.push(`标题「${title}」`);
    partsEn.push(`title "${title}"`);
  }
  return { zh: partsZh.join(' / '), en: partsEn.join(' / ') };
}

function sanitizeLaunchTarget(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return '未指定目标';
  const trimmed = rawPath.trim();
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^[a-zA-Z]:[\\/]/.test(trimmed)) {
    const [head] = trimmed.split(/[?#]/);
    return truncateText(head, 40);
  }
  const normalized = trimmed.replaceAll('\\', '/');
  return truncateText(basename(normalized) || normalized, 40);
}

function sanitizeUrlForApproval(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '未指定链接';
  try {
    const parsed = new URL(rawUrl.trim());
    const suffix = parsed.search || parsed.hash ? '（参数已省略）' : '';
    return `${parsed.origin}${truncateText(parsed.pathname, 32)}${suffix}`;
  } catch {
    return truncateText(rawUrl.trim().split(/[?#]/)[0], 40);
  }
}

function formatCdpTarget(args) {
  if (Number.isInteger(args.ref)) return `[ref=${args.ref}]`;
  if (typeof args.text === 'string' && args.text.trim()) return `「${truncateText(args.text.trim(), 20)}」`;
  if (typeof args.selector === 'string' && args.selector.trim()) return truncateText(args.selector.trim(), 28);
  if (typeof args.title_contains === 'string' && args.title_contains.trim()) return `标签「${truncateText(args.title_contains.trim(), 20)}」`;
  if (typeof args.url_contains === 'string' && args.url_contains.trim()) return `链接含 ${truncateText(args.url_contains.trim(), 24)}`;
  return '当前目标标签页';
}

function formatClick(args) {
  const btnZh = args.button === 'right' ? '右键' : '左键';
  const btnEn = args.button === 'right' ? 'right' : 'left';
  const kindZh = args.double ? '双击' : '单击';
  const kindEn = args.double ? 'double-click' : 'click';
  const coord = Number.isFinite(args.x) && Number.isFinite(args.y) ? `(${args.x}, ${args.y})` : '未指定坐标';
  const win = formatWindowRef(args);
  return {
    zh: `鼠标${kindZh}（${btnZh}） · 坐标 ${coord}${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Mouse ${btnEn} ${kindEn} at ${coord}${win.en ? ` (${win.en})` : ''}`,
  };
}

function formatScroll(args) {
  const clicks = Number.isFinite(args.clicks) ? args.clicks : 3;
  const dirZh = clicks >= 0 ? '向上' : '向下';
  const dirEn = clicks >= 0 ? 'up' : 'down';
  const at = Number.isFinite(args.x) && Number.isFinite(args.y) ? `(${args.x}, ${args.y})` : null;
  return {
    zh: `鼠标滚轮${dirZh}滚动 ${Math.abs(clicks)} 格${at ? ` · 坐标 ${at}` : ' · 当前位置'}`,
    en: `Scroll ${dirEn} ${Math.abs(clicks)}${at ? ` at ${at}` : ''}`,
  };
}

function formatHover(args) {
  const coord = Number.isFinite(args.x) && Number.isFinite(args.y) ? `(${args.x}, ${args.y})` : '未指定坐标';
  const ms = Number.isFinite(args.duration_ms) ? `${args.duration_ms}ms` : '500ms';
  const win = formatWindowRef(args);
  return {
    zh: `鼠标悬停 · 坐标 ${coord} · ${ms}${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Hover at ${coord} (${ms})${win.en ? ` · ${win.en}` : ''}`,
  };
}

function formatDrag(args) {
  const btnZh = args.button === 'right' ? '右键' : args.button === 'middle' ? '中键' : '左键';
  const btnEn = args.button || 'left';
  const from = `(${args.from_x ?? '?'}, ${args.from_y ?? '?'})`;
  const to = `(${args.to_x ?? '?'}, ${args.to_y ?? '?'})`;
  const win = formatWindowRef(args);
  return {
    zh: `鼠标拖拽（${btnZh}） · ${from} → ${to}${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Drag (${btnEn}) ${from} -> ${to}${win.en ? ` · ${win.en}` : ''}`,
  };
}

function formatTypeText(args) {
  const methodZh = args.method === 'unicode' ? 'Unicode 直输' : '剪贴板粘贴';
  const methodEn = args.method === 'unicode' ? 'unicode' : 'paste';
  const preview = formatTextPreview(args.text);
  const win = formatWindowRef(args);
  return {
    zh: `输入文本（${methodZh}） · ${preview.zh}${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Type text (${methodEn}): ${preview.en}${win.en ? ` · ${win.en}` : ''}`,
  };
}

function formatPressKeys(args) {
  const keys = typeof args.keys === 'string' && args.keys.trim() ? truncateText(args.keys.trim(), 32) : '未指定按键';
  const win = formatWindowRef(args);
  return {
    zh: `发送按键 · ${keys}${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Press keys: ${keys}${win.en ? ` · ${win.en}` : ''}`,
  };
}

function formatLaunchApp(args) {
  const target = sanitizeLaunchTarget(args.path);
  const hasArgs = typeof args.args === 'string' && args.args.trim().length > 0;
  return {
    zh: `启动应用 · ${target}${hasArgs ? '（附带参数）' : ''}`,
    en: `Launch app: ${target}${hasArgs ? ' (with args)' : ''}`,
  };
}

function formatManageWindow(args) {
  const [labelZh, labelEn] = MANAGE_LABELS[args.action] ?? [`窗口操作 ${args.action || ''}`, `window ${args.action || 'action'}`];
  const win = formatWindowRef(args);
  const extra = args.tile ? ` · ${args.tile}` : '';
  return {
    zh: `${labelZh}${win.zh ? ` · ${win.zh}` : ''}${extra}`,
    en: `${labelEn}${win.en ? ` (${win.en})` : ''}${extra}`,
  };
}

function formatActionBatch(args) {
  const actions = Array.isArray(args.actions) ? args.actions : [];
  const names = actions.slice(0, 4).map(step => (typeof step?.tool === 'string' ? step.tool : '?'));
  const trail = actions.length > 4 ? ` 等 ${actions.length} 步` : `（共 ${actions.length} 步）`;
  const trailEn = actions.length > 4 ? ` (+${actions.length - 4} more)` : ` (${actions.length} steps)`;
  return {
    zh: `批量桌面连招 · ${names.join(' → ') || '空批次'}${trail}`,
    en: `Desktop action batch: ${names.join(' -> ') || 'empty'}${trailEn}`,
  };
}

function formatInputBatch(args) {
  const actions = Array.isArray(args.actions) ? args.actions : [];
  let types = 0;
  let keys = 0;
  for (const step of actions) {
    if (step?.tool === 'type_text') types += 1;
    else if (step?.tool === 'press_keys') keys += 1;
  }
  const win = formatWindowRef(args);
  return {
    zh: `批量窗口输入 · 共 ${actions.length} 步（输入 ${types} / 按键 ${keys}，文本已隐藏）${win.zh ? ` · ${win.zh}` : ''}`,
    en: `Input batch: ${actions.length} steps (${types} type, ${keys} keys, text hidden)${win.en ? ` · ${win.en}` : ''}`,
  };
}

function formatClipboard(args) {
  if (args.action === 'set') {
    const len = typeof args.text === 'string' ? args.text.length : 0;
    return {
      zh: `写入系统剪贴板（共 ${len} 字符，内容已隐藏）`,
      en: `Write clipboard (${len} chars, content hidden)`,
    };
  }
  if (args.action === 'clear') return { zh: '清空系统剪贴板', en: 'Clear clipboard' };
  return { zh: '恢复系统剪贴板备份', en: 'Restore clipboard backup' };
}

function formatSystem(args) {
  const itemsZh = [];
  const itemsEn = [];
  if (args.brightness != null) { itemsZh.push(`亮度→${args.brightness}%`); itemsEn.push(`brightness=${args.brightness}%`); }
  if (args.volume != null) { itemsZh.push(`音量→${args.volume}%`); itemsEn.push(`volume=${args.volume}%`); }
  if (args.mute != null) { itemsZh.push(args.mute ? '静音' : '取消静音'); itemsEn.push(args.mute ? 'mute' : 'unmute'); }
  if (args.lock === true) { itemsZh.push('锁定屏幕'); itemsEn.push('lock screen'); }
  return {
    zh: `系统控制 · ${itemsZh.join('、') || '修改系统状态'}`,
    en: `System control: ${itemsEn.join(', ') || 'modify state'}`,
  };
}

function formatChromeCdp(args) {
  const action = args.action;
  const [labelZh, labelEn] = CDP_LABELS[action] ?? [`浏览器操作 ${action || ''}`, `browser ${action || 'action'}`];
  if (action === 'open_url') {
    const url = sanitizeUrlForApproval(args.url);
    return { zh: `浏览器 CDP · ${labelZh} ${url}`, en: `Chrome CDP: ${labelEn} ${url}` };
  }
  if (action === 'press_key') {
    const key = typeof args.key === 'string' && args.key.trim() ? truncateText(args.key.trim(), 24) : '未指定按键';
    return { zh: `浏览器 CDP · ${labelZh} ${key}`, en: `Chrome CDP: ${labelEn} ${key}` };
  }
  if (action === 'fill') {
    // A locator can refer to a password field or contain the value itself.
    let target = ['当前控件', 'current element'];
    if (Number.isInteger(args.ref)) target = [`[ref=${args.ref}]`, `[ref=${args.ref}]`];
    else if (args.selector) target = ['CSS 选择器定位', 'CSS selector'];
    else if (args.text) target = ['文本定位', 'text match'];
    const preview = formatTextPreview(args.value, { forceMask: true });
    return { zh: `浏览器 CDP · ${labelZh} ${target[0]} · ${preview.zh}`, en: `Chrome CDP: ${labelEn} ${target[1]} (${preview.en})` };
  }
  const target = formatCdpTarget(args);
  return { zh: `浏览器 CDP · ${labelZh} ${target}`, en: `Chrome CDP: ${labelEn} ${target}` };
}

const FORMATTERS = {
  click: formatClick,
  scroll: formatScroll,
  hover: formatHover,
  drag: formatDrag,
  type_text: formatTypeText,
  press_keys: formatPressKeys,
  launch_app: formatLaunchApp,
  manage_window: formatManageWindow,
  action_batch: formatActionBatch,
  input_batch: formatInputBatch,
  clipboard: formatClipboard,
  system: formatSystem,
  chrome_cdp: formatChromeCdp,
};

export function formatWinApproval(publicName, args = {}) {
  const safeArgs = args && typeof args === 'object' ? args : {};
  const raw = typeof publicName === 'string' && publicName.startsWith(TOOL_PREFIX)
    ? publicName.slice(TOOL_PREFIX.length)
    : String(publicName ?? 'unknown');
  const formatter = FORMATTERS[raw];
  const detail = formatter
    ? formatter(safeArgs)
    : { zh: `桌面写操作 · ${raw}`, en: `Desktop write action: ${raw}` };
  return {
    tool: raw,
    title: 'Windows 电脑控制写操作确认',
    summary: detail.zh,
    reason: `电脑控制写操作需要宿主批准：${detail.zh}`,
    displayReason: {
      zh: `电脑控制写操作：${detail.zh}`,
      en: `Windows desktop action: ${detail.en}`,
    },
  };
}
