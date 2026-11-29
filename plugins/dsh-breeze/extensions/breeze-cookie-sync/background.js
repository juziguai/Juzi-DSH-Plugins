// Breeze Cookie Sync — 每 6 小时把 breezeblue.ai / breeze.blue 的 Cookie 推给本机 DSH 插件。
const ENDPOINT = 'http://127.0.0.1:18766/v1/cookies';
const TOKEN = 'juzi-breeze-sync-v1';
const ALARM = 'breeze-cookie-sync';
const SAME_SITE = { no_restriction: 'None', lax: 'Lax', strict: 'Strict', unspecified: 'Lax', none: 'None' };
const DOMAIN_RE = /(breezeblue\.ai|breeze\.blue)/i;

async function collect() {
  const all = await chrome.cookies.getAll({});
  const seen = new Set();
  const out = [];
  for (const c of all) {
    if (!c || !DOMAIN_RE.test(c.domain || '')) continue;
    const key = `${c.domain}|${c.path || '/'}|${c.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name: c.name,
      value: c.value,
      domain: c.domain,
      path: c.path || '/',
      expires: c.expirationDate || -1,
      httpOnly: Boolean(c.httpOnly),
      secure: Boolean(c.secure),
      sameSite: SAME_SITE[String(c.sameSite || 'unspecified').toLowerCase()] || 'Lax',
    });
  }
  return out;
}

async function sync() {
  let cookies = [];
  try {
    cookies = await collect();
  } catch (error) {
    return save({ ok: false, error: '读取 Cookie 失败：' + String(error) });
  }
  if (!cookies.length) {
    return save({ ok: false, error: '没有找到 breezeblue.ai 的 Cookie，请先在浏览器登录 Breeze' });
  }
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-breeze-sync': TOKEN },
      body: JSON.stringify({ cookies, exported_at: new Date().toISOString() }),
    });
    const data = await response.json().catch(() => ({}));
    return save({
      ok: response.ok && data.ok !== false,
      status: response.status,
      count: data.count || cookies.length,
      authExpiresAt: data.authExpiresAt || null,
      data,
    });
  } catch (error) {
    return save({ ok: false, error: '连不上本地插件（端口 18766）：' + String(error) });
  }
}

async function save(result) {
  const payload = { ...result, at: new Date().toISOString() };
  await chrome.storage.local.set({ last: payload });
  return payload;
}

function ensureAlarm() {
  chrome.alarms.create(ALARM, { periodInMinutes: 360 });
}

chrome.runtime.onInstalled.addListener(() => { ensureAlarm(); sync().catch(() => {}); });
chrome.runtime.onStartup.addListener(() => { ensureAlarm(); sync().catch(() => {}); });
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM) sync().catch(() => {}); });
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === 'sync') {
    sync().then(result => sendResponse(result)).catch(error => sendResponse({ ok: false, error: String(error) }));
    return true;
  }
  if (message && message.type === 'last') {
    chrome.storage.local.get('last').then(state => sendResponse(state.last || null));
    return true;
  }
  return false;
});
