import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const pluginDir = new URL('../plugins/dsh-breeze/', import.meta.url);

function pcmWav() {
  const wav = Buffer.alloc(46);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(24000, 24);
  wav.writeUInt32LE(48000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(2, 40);
  return wav;
}

async function freePort() {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  return port;
}

function httpCall(port, { method = 'GET', path, headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path, headers }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {
          /* 非 JSON */
        }
        resolve({ status: res.statusCode, json, text });
      });
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body));
  });
}

async function waitForPing(port) {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    try {
      const res = await httpCall(port, { path: '/v1/ping' });
      if (res.status === 200) return res.json;
    } catch {
      /* 还没监听 */
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw Error('sync server did not start on ' + port);
}

const cookieJson = [
  {
    name: 'breeze_blue_session',
    value: 'sess',
    domain: '.breezeblue.ai',
    path: '/',
    expires: 4102444800,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
  },
];

test('DSH Host exposes account, login, check-in, cookie sync and local TTS bridge', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'breeze-full-'));
  const savedHome = process.env.DSH_HOME;
  process.env.DSH_HOME = temp;
  const data = join(temp, 'breeze');
  mkdirSync(data);
  const syncPort = await freePort();
  const configFile = join(data, 'config.json');
  const stateFile = join(data, 'state.json');
  const authFile = join(data, 'auth.json');
  writeFileSync(configFile, JSON.stringify({
    voiceId: 'legacy-voice',
    autoRead: true,
    speed: 1.2,
    syncPort,
    autoCheckin: false,
    apiBase: 'https://api.breeze.blue',
  }));

  const host = await import(new URL('lib/index.js', pluginDir));
  assert.equal(host.config().defaultVoiceId, 'legacy-voice');
  assert.equal(host.config().syncPort, syncPort);
  assert.equal(host.config().speed, 1.2);
  assert.equal(host.config().pythonPath, process.env.PYTHON || 'python');
  assert.equal(host.EMOTION_PRESETS.length, 6);

  const tools = new Map();
  const routes = new Map();
  const cleanups = [];
  host.apply({
    effect: fn => cleanups.push(fn()),
    tools: { register: tool => { tools.set(tool.name, tool); return () => tools.delete(tool.name); } },
    connection: {
      fetch: { register: route => { routes.set(route.path, route); return () => routes.delete(route.path); } },
    },
  });
  t.after(() => {
    cleanups.reverse().forEach(cleanup => {
      if (typeof cleanup === 'function') cleanup();
    });
    if (savedHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = savedHome;
    rmSync(temp, { recursive: true, force: true });
  });

  assert.deepEqual([...tools.keys()].sort(), [
    'breeze_checkin', 'breeze_login', 'breeze_speak', 'breeze_status', 'breeze_tts', 'breeze_voices',
  ]);
  assert.deepEqual(routes.get('/api/juzi.breeze.cookies').methods, ['POST']);
  assert.deepEqual(routes.get('/api/juzi.breeze.checkin').methods, ['POST']);
  assert.deepEqual(routes.get('/api/juzi.breeze.export').methods, ['POST']);
  assert.deepEqual(routes.get('/api/juzi.breeze.login').methods, ['POST']);
  assert.deepEqual(routes.get('/api/juzi.breeze.status').methods, ['GET', 'POST']);
  assert.deepEqual(routes.get('/api/juzi.breeze.clip_take').methods, ['GET', 'POST']);

  const wav = pcmWav();
  let returnCorruptWav = false;
  const testKey = ['brz', 'TestOnlyFullKey'].join('_');
  t.mock.method(globalThis, 'fetch', async (value, options = {}) => {
    const url = new URL(value);
    if (url.origin === 'https://api.breeze.blue') {
      if (options.headers['xi-api-key'] !== testKey) {
        return Response.json({ detail: 'invalid_api_key' }, { status: 401 });
      }
      if (url.pathname === '/v1/balance') {
        return Response.json({
          balance: 42,
          topups: [{ amount: 12, description: '签到奖励' }],
          charges: [{ amount: 0.5, description: '语音合成' }],
        });
      }
      if (url.pathname === '/v1/entitlements') return Response.json({ plan_code: 'free' });
      if (url.pathname.startsWith('/v1/voices')) {
        return Response.json({ voices: [{ voice_id: 'legacy-voice', name: '示例音色' }] });
      }
      if (url.pathname === '/v1/text-to-speech/legacy-voice') {
        assert.equal(url.searchParams.get('delivery'), 'sync');
        assert.equal(url.searchParams.get('output_format'), 'wav_24000');
        assert(['测试语音', '你好'].includes(JSON.parse(options.body).text));
        if (returnCorruptWav) {
          return new Response('not-a-wav', { headers: { 'content-type': 'audio/wav' } });
        }
        return new Response(wav, { headers: { 'content-type': 'audio/wav' } });
      }
      assert.fail('unexpected api request: ' + url.pathname);
    }
    if (url.origin === 'https://breezeblue.ai') {
      assert.match(String(options.headers.cookie || ''), /breeze_blue_session=sess/);
      if (url.pathname === '/api/credits/summary') {
        return Response.json({
          balance: 42,
          daily_claim_available: true,
          daily_claim_claimed_today: false,
          daily_claim_amount: 5,
          daily_claim_discord_amount: 5,
          daily_claim_standard_amount: 2,
          daily_claim_next_reset_at: '2026-11-30T00:00:00.000Z',
        });
      }
      if (url.pathname === '/api/credits/daily-claim') {
        assert.equal(JSON.parse(options.body).reward_tier, 'discord');
        return Response.json({
          claimed: true,
          credits_issued: 5,
          balance: 47,
          daily_claim_next_reset_at: '2026-11-30T00:00:00.000Z',
        });
      }
      assert.fail('unexpected web request: ' + url.pathname);
    }
    assert.fail('unexpected fetch: ' + url.href);
  });

  const call = (action, body, query = '', headers = {}) => {
    const path = '/api/juzi.breeze.' + action;
    const options = body === undefined
      ? { headers }
      : { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) };
    return routes.get(path).fetch(new Request('http://dsh.invalid' + path + query, options));
  };

  assert.equal((await (await call('status')).json()).configured, false);
  const badKeyA = ['brz', 'InvalidKey999'].join('_');
  const badKeyB = ['brz', 'WrongOverwrite'].join('_');
  const badKeyC = ['brz', 'WrongToolKey'].join('_');
  const badLogin = await call('login', { apiKey: badKeyA });
  assert.equal(badLogin.status, 400);
  assert.equal(JSON.parse(readFileSync(configFile)).apiKey, undefined);

  const login = await call('login', { apiKey: testKey });
  const loginBody = await login.json();
  assert.equal(login.status, 200);
  assert.equal(loginBody.configured, true);
  assert.equal(loginBody.balance, 42);
  assert(!JSON.stringify(loginBody).includes(testKey));
  assert.equal(JSON.parse(readFileSync(configFile)).apiKey, testKey);

  // 无效 Key 不得覆盖已保存的有效 Key（含面板路由与 Agent 工具）
  const badOverwrite = await call('login', { apiKey: badKeyB });
  assert.equal(badOverwrite.status, 400);
  assert.equal(JSON.parse(readFileSync(configFile)).apiKey, testKey);
  const badToolLogin = await tools.get('breeze_login').execute({ mode: 'key', api_key: badKeyC });
  assert.equal(badToolLogin.ok, false);
  assert.equal(badToolLogin.saved, false);
  assert.equal(JSON.parse(readFileSync(configFile)).apiKey, testKey);

  // 面板路由加固：非 JSON Content-Type / 非对象 JSON Body 均拒绝
  const plainPost = await routes.get('/api/juzi.breeze.config').fetch(
    new Request('http://dsh.invalid/api/juzi.breeze.config', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: '{"autoRead":false}',
    }),
  );
  assert.equal(plainPost.status, 400);
  assert.equal((await plainPost.json()).error, 'json_required');
  const arrayPost = await call('config', ['not-an-object']);
  assert.equal(arrayPost.status, 400);
  assert.equal((await arrayPost.json()).error, 'invalid_request_body');

  const cookies = await call('cookies', { cookies: cookieJson });
  const cookiesBody = await cookies.json();
  assert.equal(cookiesBody.ok, true);
  assert.equal(cookiesBody.count, 1);
  assert.equal(cookiesBody.verified, true);
  assert.equal(cookiesBody.balance, 42);
  assert.equal(cookiesBody.dailyClaim.available, true);
  const authSaved = JSON.parse(readFileSync(authFile));
  assert.equal(authSaved.source, 'panel');
  assert.equal(authSaved.cookies[0].name, 'breeze_blue_session');

  const status = await (await call('status', undefined, '?force=1')).json();
  assert.equal(status.autoRead, true);
  assert.equal(status.balance, 42);
  assert.equal(status.plan, 'free');
  assert.equal(status.topups[0].amount, 12);
  assert.equal(status.charges[0].amount, 0.5);
  assert.equal(status.voices[0].id, 'legacy-voice');
  assert.equal(status.cookieCount, 1);

  // GET config 必须只读，且 POST config 不得覆写宿主路径或非官方 apiBase
  await call('config', undefined, '?autoRead=false&speed=1.9&pythonPath=evil.exe');
  assert.equal(host.config().autoRead, true);
  assert.equal(host.config().speed, 1.2);
  await call('config', {
    autoRead: false,
    speed: 1.5,
    pythonPath: 'evil.exe',
    chromeProfileDir: 'C:\\evil',
    apiBase: 'https://evil.invalid',
  });
  const patched = await (await call('status', undefined, '?fast=1')).json();
  assert.equal(patched.autoRead, false);
  assert.equal(patched.speed, 1.5);
  assert.equal(host.config().pythonPath, process.env.PYTHON || 'python');
  assert.equal(host.config().chromeProfileDir, '');
  assert.equal(host.config().apiBase, 'https://api.breeze.blue');

  const checkin = await tools.get('breeze_checkin').execute({});
  assert.equal(checkin.status, 'ok');
  assert.equal(checkin.mode, 'http');
  assert.equal(checkin.claimed, true);
  assert.equal(checkin.credits, 5);
  assert.equal(checkin.balance, 47);
  const state = JSON.parse(readFileSync(stateFile));
  assert.equal(state.lastCheckinResult, 'ok');
  assert.ok(state.lastCheckin);

  const clip = await tools.get('breeze_tts').execute({ text: '测试语音', autoPlay: true });
  assert.deepEqual(readFileSync(clip.path), wav);
  assert.equal(clip.bytes, wav.length);
  assert.equal(clip.sampleRate, 24000);
  assert.equal(clip.durationSeconds, 0);
  assert.equal(clip.voiceId, 'legacy-voice');
  returnCorruptWav = true;
  await assert.rejects(
    () => tools.get('breeze_tts').execute({ text: '测试语音', autoPlay: false }),
    /breeze_invalid_wav/,
  );
  returnCorruptWav = false;
  const queued = await (await call('clip_take', {})).json();
  assert.equal(queued.file, clip.file);
  const audio = await call('audio', undefined, '?name=' + encodeURIComponent(clip.file), { range: 'bytes=0-3' });
  assert.equal(audio.status, 206);
  assert.equal(await audio.text(), 'RIFF');

  const pkg = JSON.parse(readFileSync(new URL('package.json', pluginDir), 'utf8'));
  const ping = await waitForPing(syncPort);
  assert.equal(ping.ok, true);
  assert.equal(ping.service, 'juzi-breeze-cookie-sync');
  assert.equal(ping.version, pkg.version);
  assert.equal(ping.configured, true);
  assert.equal(ping.authExpiresAt, '2100-01-01T00:00:00.000Z');

  const noToken = await httpCall(syncPort, {
    method: 'POST', path: '/v1/cookies',
    headers: { 'content-type': 'application/json' },
    body: { cookies: cookieJson },
  });
  assert.equal(noToken.status, 403);
  assert.equal(noToken.json.error, 'bad_token');

  const synced = await httpCall(syncPort, {
    method: 'POST', path: '/v1/cookies',
    headers: { 'content-type': 'application/json', 'x-breeze-sync': 'juzi-breeze-sync-v1' },
    body: { cookies: cookieJson },
  });
  assert.equal(synced.status, 200);
  assert.equal(synced.json.count, 1);
  assert.equal(JSON.parse(readFileSync(authFile)).source, 'chrome-extension');

  const blocked = await httpCall(syncPort, {
    method: 'POST', path: '/v1/tts',
    headers: { 'content-type': 'application/json', origin: 'https://example.invalid' },
    body: { text: '你好' },
  });
  assert.equal(blocked.status, 403);
  const wrongType = await httpCall(syncPort, {
    method: 'POST', path: '/v1/tts', headers: {}, body: { text: '你好' },
  });
  assert.equal(wrongType.status, 415);
  const bridged = await httpCall(syncPort, {
    method: 'POST', path: '/v1/tts',
    headers: { 'content-type': 'application/json' },
    body: { text: '你好', emotion: 'happy', speed: 1.1 },
  });
  assert.equal(bridged.status, 200);
  assert.equal(bridged.json.ok, true);
  assert.equal(bridged.json.voiceId, 'legacy-voice');
  assert.ok(existsSync(bridged.json.path));
  assert.deepEqual(readFileSync(bridged.json.path), wav);
});

test('cookie parser accepts Cookie-Editor JSON and Netscape text, dropping unrelated domains', async () => {
  const host = await import(new URL('lib/index.js', pluginDir));
  const fromJson = host.parseAndNormalizeCookies(JSON.stringify([
    { name: 'session', value: 'a', domain: '.breezeblue.ai', path: '/', sameSite: 'no_restriction' },
    { name: 'junk', value: 'b', domain: 'example.com', path: '/' },
  ]));
  assert.equal(fromJson.length, 1);
  assert.equal(fromJson[0].name, 'session');
  assert.equal(fromJson[0].sameSite, 'None');
  const netscape = [
    '# Netscape HTTP Cookie File',
    '.breezeblue.ai\tTRUE\t/\tTRUE\t4102444800\tsb-auth\ttoken-value',
    '.breezeblue.ai\tTRUE\t/\tTRUE\t4102444800\tsb-auth\ttoken-duplicate',
    'example.com\tFALSE\t/\tFALSE\t-1\tjunk\tvalue',
  ].join('\n');
  const fromText = host.parseAndNormalizeCookies(netscape);
  assert.equal(fromText.length, 1);
  assert.equal(fromText[0].name, 'sb-auth');
  assert.equal(fromText[0].value, 'token-value');

  assert.equal(host.parseWavMeta(pcmWav()).sampleRate, 24000);
  assert.equal(host.parseWavMeta(null).durationSeconds, 0);
  assert.equal(host.resolveInstruction({ emotion: 'happy' }), host.EMOTION_PRESETS.find(p => p.id === 'happy').instruction);
});

function createMockReact() {
  let stateSlots = [];
  let cursor = 0;
  return {
    resetRender() {
      cursor = 0;
    },
    clearState() {
      stateSlots = [];
      cursor = 0;
    },
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat() };
    },
    useState(initial) {
      const idx = cursor++;
      if (!(idx in stateSlots)) {
        stateSlots[idx] = typeof initial === 'function' ? initial() : initial;
      }
      const setState = next => {
        stateSlots[idx] = typeof next === 'function' ? next(stateSlots[idx]) : next;
      };
      return [stateSlots[idx], setState];
    },
    useRef(initial) {
      const idx = cursor++;
      if (!(idx in stateSlots)) stateSlots[idx] = { current: initial };
      return stateSlots[idx];
    },
    useEffect() {},
    useSyncExternalStore(_subscribe, getSnapshot) {
      return getSnapshot();
    },
  };
}

function collectNodes(node, out = []) {
  if (node == null || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, out);
    return out;
  }
  if (typeof node === 'object') {
    out.push(node);
    if (Array.isArray(node.children)) collectNodes(node.children, out);
  }
  return out;
}

function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && Array.isArray(node.children)) return textOf(node.children);
  return '';
}

test('Web module keeps its DSH 0.2.2 native slots, SidebarIcon protocol, and zero-idle ComposerVoiceBar', async () => {
  let module;
  const storage = new Map();
  const openedPanels = [];
  let ttsDeferred = null;
  let failNextTts = false;
  let lastConfigPost = null;
  let configFailureStatus = null;
  let finishConfig = null;
  let delayConfig = false;
  let finishStatus = null;
  let delayStatus = false;
  const configEndpoints = [];

  const mockReact = createMockReact();
  const document = {
    createElement: () => ({ dataset: {}, remove() {} }),
    head: { appendChild() {} },
    addEventListener() {},
    removeEventListener() {},
  };
  class MockAudio {
    constructor() {
      this.preload = '';
      this.src = '';
      this.paused = true;
      this.onended = null;
      this.onerror = null;
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = '';
    }
    load() {}
  }

  const mockFetch = async (url, options = {}) => {
    const href = String(url);
    if (href.includes('api/juzi.breeze.clip_take')) {
      return Response.json({ clip: null });
    }
    if (href.includes('api/juzi.breeze.tts')) {
      if (failNextTts) {
        failNextTts = false;
        return Response.json({ ok: false, error: '合成额度不足' }, { status: 500 });
      }
      return await new Promise(resolve => {
        ttsDeferred = () =>
          resolve(
            Response.json({
              ok: true,
              file: 'reply.wav',
              url: 'api/juzi.breeze.audio?name=reply.wav',
              bytes: 46,
              durationSeconds: 1.2,
              voiceId: 'v-custom',
            }),
          );
      });
    }
    if (/api\/juzi\.breeze\.(config|settings)$/.test(href) && options.method === 'POST') {
      const endpoint = href.split('.').at(-1);
      configEndpoints.push(endpoint);
      lastConfigPost = JSON.parse(options.body);
      if (endpoint === 'config' && configFailureStatus) {
        return Response.json({ ok: false, error: '配置服务暂不可用' }, { status: configFailureStatus });
      }
      const response = Response.json({ ok: true, config: lastConfigPost });
      if (delayConfig) return new Promise(resolve => { finishConfig = () => resolve(response); });
      return response;
    }
    if (href.includes('api/juzi.breeze.status')) {
      const response = Response.json({
        configured: true,
        apiKeyMasked: 'brz_****8899',
        balance: 36.5,
        cookieCount: 2,
        cookieSyncAt: '2026-11-29T10:00:00.000Z',
        authExpiresAt: '2026-12-20T00:00:00.000Z',
        dailyClaim: { available: false, claimedToday: true, amount: 5 },
        voices: [
          { id: 'v-custom', name: '定制女声', origin: 'cloned' },
          { id: 'v-public', name: '标准旁白', origin: 'public' },
        ],
        config: {
          hasApiKey: true,
          defaultVoiceId: 'v-custom',
          defaultVoiceName: '定制女声',
          autoRead: false,
          readMode: 'summary',
        },
      });
      if (delayStatus) return new Promise(resolve => { finishStatus = () => resolve(response); });
      return response;
    }
    return Response.json({ ok: true });
  };

  const window = {
    __ModuleLoader__: {
      load(entry) {
        module = entry;
      },
    },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
  };
  runInNewContext(readFileSync(new URL('lib/client.js', pluginDir), 'utf8'), {
    window,
    document,
    Audio: MockAudio,
    fetch: mockFetch,
    URLSearchParams,
    AbortController,
    AbortSignal,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  });

  assert.equal(module.id, '@juzi/dsh-breeze');
  const plugin = module.factory(name => {
    assert.equal(name, 'react');
    return mockReact;
  });
  const registered = new Map();
  const specs = new Map();
  plugin.apply({
    effect: fn => fn(),
    layout: { openPanel: id => openedPanels.push(id) },
    slots: {
      inject: (_name, fn) => fn(),
      register: (spec, component) => {
        registered.set(spec.name, component);
        specs.set(spec.name, spec);
      },
    },
  });

  assert.deepEqual([...registered.keys()], [
    'main',
    'shell.overlay',
    'sidebar.panellist',
    'conversation.chat.assistant-actions',
    'conversation.input.right',
    'conversation.input.dock',
    'plugins.bundle.config',
  ]);
  assert.equal(specs.get('main').key, '@juzi/dsh-breeze');
  assert.equal(specs.get('conversation.input.right').id, 'juzi-breeze-voice-trigger');
  assert.equal(specs.get('conversation.input.right').order, 20);
  assert.equal(specs.get('conversation.input.dock').id, 'juzi-breeze-composer-bar');
  assert.equal(specs.get('plugins.bundle.config').key, '@juzi/dsh-breeze');

  // 1) sidebar.panellist SidebarIcon({ size, active }) protocol
  const SidebarIcon = registered.get('sidebar.panellist');
  const sizedEl = SidebarIcon({ size: 16, active: true });
  assert.equal(sizedEl.props.size, 16);
  assert.equal(sizedEl.props.active, true);
  const svgActive = sizedEl.type(sizedEl.props);
  assert.equal(svgActive.type, 'svg');
  assert.equal(svgActive.props.width, 16);
  assert.equal(svgActive.props.height, 16);
  assert.equal(svgActive.props['data-active'], 'true');

  const defaultEl = SidebarIcon();
  assert.equal(defaultEl.props.size, 18);
  assert.equal(defaultEl.props.active, false);

  // 2) Zero-idle ComposerVoiceBar -> active playback (loading -> playing -> paused -> idle) & error dismissal
  const ComposerVoiceBar = registered.get('conversation.input.dock');
  const AssistantReadAction = registered.get('conversation.chat.assistant-actions');
  assert.equal(ComposerVoiceBar(), null);

  const actionBtn = AssistantReadAction({
    messageId: 'msg-1',
    useChat: () => '这是一段测试朗读内容',
  });
  actionBtn.props.onClick({ stopPropagation() {} });
  // Wait for clip_take microtask to advance into tts request (loading state)
  await new Promise(resolve => setTimeout(resolve, 20));
  const loadingDock = ComposerVoiceBar();
  assert.ok(loadingDock, 'ComposerVoiceBar should render while generating');
  assert.equal(loadingDock.props['data-state'], 'loading');
  assert.match(textOf(loadingDock), /合成中/);

  // Resolve TTS fetch -> playing state
  assert.equal(typeof ttsDeferred, 'function');
  ttsDeferred();
  await new Promise(resolve => setTimeout(resolve, 20));
  const playingDock = ComposerVoiceBar();
  assert.ok(playingDock, 'ComposerVoiceBar should render while playing');
  assert.equal(playingDock.props['data-state'], 'playing');
  const pauseBtn = collectNodes(playingDock).find(n => n.type === 'button' && textOf(n) === '暂停');
  assert.ok(pauseBtn, 'playing bar should expose pause control');
  pauseBtn.props.onClick();

  const pausedDock = ComposerVoiceBar();
  assert.equal(pausedDock.props['data-state'], 'paused');
  const stopBtn = collectNodes(pausedDock).find(n => n.type === 'button' && textOf(n) === '停止');
  assert.ok(stopBtn, 'paused bar should expose stop control');
  stopBtn.props.onClick();
  assert.equal(ComposerVoiceBar(), null, 'ComposerVoiceBar returns null after stop');

  // Playback error state shows compact error bar and dismisses back to null
  failNextTts = true;
  actionBtn.props.onClick({ stopPropagation() {} });
  await new Promise(resolve => setTimeout(resolve, 20));
  const errorDock = ComposerVoiceBar();
  assert.ok(errorDock, 'ComposerVoiceBar should show active voice error');
  assert.equal(errorDock.props['data-error'], 'true');
  assert.match(textOf(errorDock), /合成额度不足/);
  const dismissBtn = collectNodes(errorDock).find(n => n.type === 'button' && textOf(n) === '关闭');
  assert.ok(dismissBtn);
  dismissBtn.props.onClick();
  assert.equal(ComposerVoiceBar(), null);

  // 3) ComposerVoiceTrigger in conversation.input.right
  const ComposerVoiceTrigger = registered.get('conversation.input.right');
  mockReact.clearState();
  const closedTree = ComposerVoiceTrigger();
  assert.equal(closedTree.props['data-window-drag-exclude'], 'true');
  const triggerBtn = collectNodes(closedTree).find(
    n => n.type === 'button' && n.props.className === 'jbx-trigger-btn',
  );
  assert.ok(triggerBtn);
  triggerBtn.props.onClick({ stopPropagation() {} });

  mockReact.resetRender();
  const openTree = ComposerVoiceTrigger();
  const popover = collectNodes(openTree).find(n => n.props && n.props.role === 'dialog');
  assert.ok(popover, 'clicking trigger should open voice quick popover');
  assert.equal(popover.props['data-window-drag-exclude'], 'true');
  assert.match(textOf(popover), /自动朗读/);
  assert.match(textOf(popover), /朗读模式/);
  const openStudioBtn = collectNodes(popover).find(
    n => n.type === 'button' && textOf(n) === '打开完整语音工作台',
  );
  assert.ok(openStudioBtn);
  openStudioBtn.props.onClick();
  assert.deepEqual(openedPanels, ['@juzi/dsh-breeze']);

  // 4) PluginBundleConfig in plugins.bundle.config
  const PluginBundleConfig = registered.get('plugins.bundle.config');
  mockReact.clearState();
  const cfgTree = PluginBundleConfig();
  const refreshBtn = collectNodes(cfgTree).find(
    n => n.type === 'button' && textOf(n) === '立即刷新状态',
  );
  assert.ok(refreshBtn);
  await refreshBtn.props.onClick();

  mockReact.resetRender();
  const loadedCfgTree = PluginBundleConfig();
  const cfgText = textOf(loadedCfgTree);
  assert.match(cfgText, /API 已连接/);
  assert.match(cfgText, /余额 36\.5/);
  assert.match(cfgText, /今日已签到/);
  assert.match(cfgText, /Cookie 已同步/);
  const fullModeBtn = collectNodes(loadedCfgTree).find(
    n => n.type === 'button' && textOf(n) === '全文',
  );
  assert.ok(fullModeBtn);
  const configButton = label => {
    mockReact.resetRender();
    return collectNodes(PluginBundleConfig()).find(n => n.type === 'button' && textOf(n) === label);
  };
  configFailureStatus = 503;
  await fullModeBtn.props.onClick();
  assert.deepEqual(configEndpoints, ['config']);
  assert.equal(configButton('全文').props['data-active'], undefined);
  assert.equal(storage.has('juzi.breeze.readMode'), false);
  assert.equal(JSON.parse(storage.get('juzi.breeze.statusCache')).config.readMode, 'summary');
  mockReact.resetRender();
  const alert = collectNodes(PluginBundleConfig()).find(n => n.props.role === 'alert');
  assert.match(textOf(alert), /配置服务暂不可用/);

  delayStatus = true;
  const staleRefresh = configButton('立即刷新状态').props.onClick();
  configFailureStatus = 404;
  delayConfig = true;
  const save = configButton('全文').props.onClick();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(configEndpoints, ['config', 'config', 'settings']);
  assert.equal(configButton('全文').props['data-active'], undefined);
  finishConfig();
  await save;
  finishStatus();
  await staleRefresh;
  assert.deepEqual(lastConfigPost, { readMode: 'full' });
  assert.equal(configButton('全文').props['data-active'], true);
  assert.equal(JSON.parse(storage.get('juzi.breeze.readMode')), 'full');
  assert.equal(JSON.parse(storage.get('juzi.breeze.statusCache')).config.readMode, 'full');

  configFailureStatus = null;
  delayConfig = false;
  mockReact.clearState();
  const Studio = registered.get('main');
  const slider = () => {
    mockReact.resetRender();
    return collectNodes(Studio()).find(n => n.type === 'input' && n.props['aria-label'] === '语速调节');
  };
  const savesBeforeDrag = configEndpoints.length;
  slider().props.onChange({ target: { value: '1.2' } });
  slider().props.onChange({ target: { value: '1.4' } });
  assert.equal(slider().props.value, 1.4);
  assert.equal(configEndpoints.length, savesBeforeDrag);
  await new Promise(resolve => setTimeout(resolve, 225));
  assert.equal(configEndpoints.length, savesBeforeDrag + 1);
  assert.deepEqual(lastConfigPost, { speed: 1.4 });
  assert.equal(JSON.parse(storage.get('juzi.breeze.speed')), 1.4);
});

test('Chrome extension and fallback scripts ship with the plugin', () => {
  const pkg = JSON.parse(readFileSync(new URL('package.json', pluginDir), 'utf8'));
  assert.deepEqual(Object.keys(pkg.engines), ['dsh']);
  assert.ok(!pkg.files.includes('extensions/cookie-editor'));
  assert.ok(!existsSync(new URL('extensions/cookie-editor', pluginDir)));
  const manifest = JSON.parse(readFileSync(new URL('extensions/breeze-cookie-sync/manifest.json', pluginDir), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.permissions.includes('cookies'));
  assert.ok(manifest.permissions.includes('alarms'));
  assert.ok(manifest.host_permissions.includes('http://127.0.0.1:18766/*'));
  const background = readFileSync(new URL('extensions/breeze-cookie-sync/background.js', pluginDir), 'utf8');
  assert.match(background, /http:\/\/127\.0\.0\.1:18766\/v1\/cookies/);
  assert.match(background, /x-breeze-sync/);
  assert.match(background, /periodInMinutes: 360/);
  assert.ok(existsSync(new URL('py/breeze_checkin.py', pluginDir)));
  assert.ok(existsSync(new URL('tools/import_cookies.py', pluginDir)));
});

test('tools/import_cookies.py preserves #HttpOnly_ Netscape cookies and deduplicates', t => {
  const temp = mkdtempSync(join(tmpdir(), 'breeze-import-py-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const cookiesTxt = join(temp, 'cookies.txt');
  writeFileSync(
    cookiesTxt,
    [
      '# Netscape HTTP Cookie File',
      '#HttpOnly_.breezeblue.ai\tTRUE\t/\tTRUE\t4102444800.5\tbreeze_blue_session\tsecret_v1',
      '#HttpOnly_.breezeblue.ai\tTRUE\t/\tTRUE\t4102444800\tbreeze_blue_session\tsecret_dup',
      '.example.com\tTRUE\t/\tFALSE\t4102444800\tignored\t1',
    ].join('\n'),
    'utf8',
  );
  const scriptPath = fileURLToPath(new URL('tools/import_cookies.py', pluginDir));
  const python = process.env.PYTHON || 'python';
  const res = spawnSync(python, [scriptPath, cookiesTxt], {
    env: { ...process.env, DSH_HOME: temp, PYTHONUTF8: '1' },
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const auth = JSON.parse(readFileSync(join(temp, 'breeze', 'auth.json'), 'utf8'));
  assert.equal(auth.cookies.length, 1);
  assert.equal(auth.cookies[0].name, 'breeze_blue_session');
  assert.equal(auth.cookies[0].value, 'secret_v1');
  assert.equal(auth.cookies[0].domain, '.breezeblue.ai');
  assert.equal(auth.cookies[0].httpOnly, true);
  assert.equal(auth.cookies[0].expires, 4102444800.5);
});
