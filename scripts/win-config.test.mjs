import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, dirname, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { createConfig } from '../plugins/juzi-win-dsh/lib/config.js';
import { APPROVAL_REQUIRED_TOOLS, READ_ONLY_TOOLS, formatWinApproval, isWriteInvocation } from '../plugins/juzi-win-dsh/lib/approval.js';
import { applyWinHost } from '../plugins/juzi-win-dsh/lib/host.js';
import { STATUS_PATH, collectMcpStatus } from '../plugins/juzi-win-dsh/lib/status.js';

test('computer control starts by absolute path outside its package directory', () => {
  const config = createConfig();
  assert(isAbsolute(config.args[0]));
  assert(existsSync(config.args[0]));
  assert(isAbsolute(config.cwd));
  assert(existsSync(config.cwd));
  const offset = relative(dirname(config.args[0]), config.cwd);
  assert(offset.startsWith('..') || isAbsolute(offset));
  assert.equal(createConfig({ python: 'C:/Python Runtime/python.exe' }).command,
    'C:/Python Runtime/python.exe');
});

test('Windows running MCP permits package replacement with external cwd', {
  skip: process.platform !== 'win32', timeout: 30000,
}, () => {
  const config = createConfig();
  const run = spawnSync(config.command, ['-c', String.raw`
import json, pathlib, shutil, subprocess, sys, tempfile
config = json.load(sys.stdin)
with tempfile.TemporaryDirectory(prefix='juzi-update-') as scratch:
    root = pathlib.Path(scratch)
    package = root / 'plugin with spaces'
    shutil.copytree(pathlib.Path(config['args'][0]).parent, package,
                    ignore=shutil.ignore_patterns('__pycache__', 'bundle', '.tmp-*'))
    moved = root / 'replaced'
    for inside in (True, False):
        child = subprocess.Popen([sys.executable, str(package / 'server.py')],
            cwd=str(package) if inside else config['cwd'],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            text=True, encoding='utf-8')
        def request(method, number, params=None):
            child.stdin.write(json.dumps({'jsonrpc':'2.0','id':number,
                'method':method,'params':params if params is not None else {'protocolVersion':'2024-11-05',
                'capabilities':{},'clientInfo':{'name':'cwd-regression','version':'1'}}})+'\n')
            child.stdin.flush()
            reply = json.loads(child.stdout.readline())
            assert 'error' not in reply, reply
            return reply['result']
        try:
            request('initialize', 1)
            tools = request('tools/list', 2)['tools']
            read_screen = next(tool for tool in tools if tool['name'] == 'read_screen_text')
            assert 'wgc' in read_screen['inputSchema']['properties']['capture_mode']['enum']
            if inside:
                try:
                    package.rename(moved)
                except OSError as error:
                    assert error.winerror in (5, 32), error
                else:
                    raise AssertionError('old cwd no longer reproduces directory lock')
            else:
                package.rename(moved)
                moved.rename(package)
                assert request('tools/list', 3)['tools'] == tools
                result = request('tools/call', 4, {'name':'manage_window',
                    'arguments':{'action':'get_work_area'}})
                assert not result.get('isError'), result
                payload = json.loads(result['content'][0]['text'])
                assert payload['ok'], payload
        finally:
            child.communicate(timeout=5)
        assert child.returncode == 0, child.returncode
    sys.path.insert(0, str(package / 'src'))
    import focused_text
    worker = None
    try:
        assert focused_text.read(0)['error'] == 'target_changed'
        worker = focused_text._reader.process
        package.rename(moved)
        moved.rename(package)
        assert focused_text.read(0)['error'] == 'target_changed'
        assert focused_text._reader.process is worker
    finally:
        focused_text.close()
    assert worker is not None and worker.poll() is not None
print('old cwd blocked; new cwd and live STA worker permit rename; MCP requests passed')
`], { input: JSON.stringify(config), encoding: 'utf8', timeout: 25000,
    env: { ...process.env, ...config.env } });
  assert.equal(run.error, undefined);
  assert.equal(run.status, 0, run.stderr || run.stdout);
});

test('formatWinApproval formats structured Chinese summaries and masks sensitive payloads', () => {
  const click = formatWinApproval('mcp__win__click', { x: 640, y: 360, button: 'right', double: true, hwnd: 1024 });
  assert.match(click.reason, /鼠标双击（右键）/);
  assert.match(click.reason, /\(640, 360\)/);
  assert.match(click.reason, /窗口 #1024/);
  assert.match(click.displayReason.en, /right double-click/);

  const drag = formatWinApproval('mcp__win__drag', { from_x: 10, from_y: 20, to_x: 300, to_y: 400, button: 'left' });
  assert.match(drag.summary, /鼠标拖拽.*\(10, 20\) → \(300, 400\)/);

  const keys = formatWinApproval('mcp__win__press_keys', { keys: 'ctrl+s', hwnd: 88 });
  assert.match(keys.summary, /发送按键 · ctrl\+s · 窗口 #88/);

  const launch = formatWinApproval('mcp__win__launch_app', { path: 'C:\\Users\\alice\\AppData\\Local\\Programs\\App\\demo.exe', args: '--token=xyz' });
  assert.match(launch.summary, /启动应用 · demo\.exe（附带参数）/);
  assert(!launch.reason.includes('alice'));
  assert(!launch.reason.includes('xyz'));

  const manage = formatWinApproval('mcp__win__manage_window', { action: 'tile', process: 'Code.exe', tile: 'left_half' });
  assert.match(manage.summary, /平铺窗口 · 进程 Code\.exe · left_half/);

  const batch = formatWinApproval('mcp__win__action_batch', {
    actions: [{ tool: 'focus_window' }, { tool: 'click' }, { tool: 'type_text' }, { tool: 'press_keys' }, { tool: 'screenshot' }],
  });
  assert.match(batch.summary, /批量桌面连招 · focus_window → click → type_text → press_keys 等 5 步/);

  const inputBatch = formatWinApproval('mcp__win__input_batch', {
    hwnd: 42,
    actions: [{ tool: 'type_text', arguments: { text: 'SuperSecret123!' } }, { tool: 'press_keys', arguments: { keys: 'enter' } }],
  });
  assert.match(inputBatch.summary, /批量窗口输入 · 共 2 步（输入 1 \/ 按键 1，文本已隐藏） · 窗口 #42/);
  assert(!inputBatch.reason.includes('SuperSecret123'));

  const clip = formatWinApproval('mcp__win__clipboard', { action: 'set', text: 'my-super-secret-clipboard-value' });
  assert.match(clip.summary, /写入系统剪贴板（共 31 字符，内容已隐藏）/);
  assert(!clip.reason.includes('my-super-secret-clipboard-value'));

  const sys = formatWinApproval('mcp__win__system', { brightness: 60, mute: true, lock: true });
  assert.match(sys.summary, /亮度→60%.*静音.*锁定屏幕/);

  const typedSecret = formatWinApproval('mcp__win__type_text', { text: 'sk-proj-abc1234567890xyz', method: 'unicode' });
  assert.match(typedSecret.summary, /敏感内容已脱敏/);
  assert(!typedSecret.reason.includes('sk-proj-'));

  const typedLong = formatWinApproval('mcp__win__type_text', { text: '这是一段超过二十四个字符的普通中文输入测试文本用于验证截断逻辑', method: 'paste' });
  assert.match(typedLong.summary, /….*共 31 字符/);

  const cdpFillSecret = formatWinApproval('mcp__win__chrome_cdp', { action: 'fill', selector: 'input[type="password"]', value: 'p@ssw0rd' });
  assert.match(cdpFillSecret.summary, /敏感内容已脱敏/);
  assert(!cdpFillSecret.reason.includes('p@ssw0rd'));

  const unclassified = 'aB!842';
  for (const locator of [{ ref: 2 }, { selector: `input[value="${unclassified}"]` }, { text: unclassified }]) {
    const approval = formatWinApproval('mcp__win__chrome_cdp', { action: 'fill', ...locator, value: unclassified });
    assert.match(approval.summary, /填写网页控件.*脱敏，共 6 字符/);
    for (const reason of [approval.reason, approval.displayReason.zh, approval.displayReason.en]) {
      assert(!reason.includes(unclassified));
    }
  }

  const cdpOpen = formatWinApproval('mcp__win__chrome_cdp', { action: 'open_url', url: 'https://example.com/auth/callback?code=secret123#frag' });
  assert.match(cdpOpen.summary, /https:\/\/example\.com\/auth\/callback（参数已省略）/);
  assert(!cdpOpen.reason.includes('secret123'));

  assert.equal(isWriteInvocation('mcp__win__list_windows', {}), false);
  assert.equal(isWriteInvocation('mcp__win__clipboard', { action: 'get' }), false);
  assert.equal(isWriteInvocation('mcp__win__clipboard', { action: 'set', text: 'x' }), true);
  assert.equal(isWriteInvocation('mcp__win__manage_window', { action: 'get_work_area' }), false);
  assert.equal(isWriteInvocation('mcp__win__chrome_cdp', { action: 'inspect_page' }), false);
  assert.equal(isWriteInvocation('mcp__win__chrome_cdp', { action: 'click', ref: 2 }), true);
});

test('Windows MCP readiness requires every expected tool, regardless of duplicates or other registered tools', () => {
  const names = [...READ_ONLY_TOOLS, ...APPROVAL_REQUIRED_TOOLS];
  const tools = names.map(name => ({ name: 'mcp__win__' + name }));
  const partial = collectMcpStatus({ definitions: () => [...tools.slice(1), tools[1], { name: 'mcp__win__other' }] });
  assert.deepEqual(partial, { ready: false, registeredTools: 20, expectedTools: 21, missingTools: [names[0]] });
  assert.deepEqual(collectMcpStatus({ schemas: () => tools }), {
    ready: true, registeredTools: 21, expectedTools: 21, missingTools: [],
  });
  assert.equal(collectMcpStatus({ definitions() { throw Error('unavailable'); } }).registeredTools, 0);
});

test('host registers enriched approval hook and read-only /api/juzi.win.status endpoint with probe cache', async () => {
  const hooks = new Map();
  const routes = new Map();
  const mountedPlugins = [];
  const winTools = [{ name: 'mcp__win__list_windows' }, { name: 'mcp__win__click' }, { name: 'bash' }];
  const services = {
    tools: { definitions: () => winTools },
    approval: { overrideOf: session => session.policy },
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route);
          return () => routes.delete(route.path);
        },
      },
    },
  };
  const ctx = {
    get: key => services[key],
    on: (event, fn) => { hooks.set(event, fn); },
    inject: (deps, callback) => {
      if (deps.every(dep => services[dep])) callback({ ...services });
    },
    plugin: (plugin, cfg) => { mountedPlugins.push({ plugin, cfg }); return { mounted: true }; },
  };

  let clock = 1000;
  let probeCalls = 0;
  const fakeMcp = { name: 'fake-mcp' };
  const result = applyWinHost(ctx, {
    python: 'C:\\Users\\secret-user\\venv\\Scripts\\python.exe',
    confirmMode: 'allowlist',
    allowlist: ['notepad.exe'],
  }, {
    mcpClient: fakeMcp,
    pluginVersion: '1.1.6',
    platform: 'win32',
    now: () => clock,
    probePython: async () => {
      probeCalls += 1;
      return { ok: true, pythonVersion: '3.12.4', pillowAvailable: true, error: null };
    },
  });

  assert.deepEqual(result, { mounted: true });
  assert.equal(mountedPlugins.length, 1);
  assert.equal(mountedPlugins[0].plugin, fakeMcp);
  assert.equal(mountedPlugins[0].cfg.serverName, 'win');

  const preExecute = hooks.get('tools/pre-execute');
  assert.equal(typeof preExecute, 'function');

  const askDecision = await preExecute(
    { name: 'mcp__win__click', arguments: { x: 100, y: 200 }, agent: { session: { policy: 'ask' } } },
    async () => ({ kind: 'allow' }),
  );
  assert.equal(askDecision.kind, 'ask');
  assert.match(askDecision.reason, /鼠标单击（左键） · 坐标 \(100, 200\)/);
  assert.match(askDecision.displayReason.zh, /电脑控制写操作/);

  const neverDecision = await preExecute(
    { name: 'mcp__win__click', arguments: { x: 100, y: 200 }, agent: { session: { policy: 'never' } } },
    async () => ({ kind: 'allow' }),
  );
  assert.deepEqual(neverDecision, { kind: 'allow' });

  const route = routes.get(STATUS_PATH);
  assert(route, 'expected /api/juzi.win.status route to be registered');
  assert.deepEqual(route.methods, ['GET']);

  const res1 = await route.fetch(new Request(`http://localhost${STATUS_PATH}`));
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.pluginVersion, '1.1.6');
  assert.equal(body1.platform, 'win32');
  assert.equal(body1.isWindows, true);
  assert.equal(body1.pythonConfigured, 'python.exe');
  assert(!JSON.stringify(body1).includes('secret-user'));
  assert.equal(body1.confirmMode, 'allowlist');
  assert.equal(body1.allowlistCount, 1);
  assert.equal(body1.approvalEnabled, true);
  assert(body1.approvalRequiredTools.includes('click'));
  assert.equal(body1.timeoutMs, 120000);
  assert.equal(body1.mcp.ready, false);
  assert.equal(body1.mcp.registeredTools, 2);
  assert(body1.mcp.missingTools.includes('screenshot'));
  assert.equal(body1.probe, null);
  assert.equal(probeCalls, 0);

  const res2 = await route.fetch(new Request(`http://localhost${STATUS_PATH}?probe=1`));
  const body2 = await res2.json();
  assert.equal(probeCalls, 1);
  assert.equal(body2.probe.ok, true);
  assert.equal(body2.probe.pythonVersion, '3.12.4');
  assert.equal(body2.probe.pillowAvailable, true);
  assert.equal(body2.probe.cached, false);

  clock += 2000;
  const res3 = await route.fetch(new Request(`http://localhost${STATUS_PATH}?probe=1`));
  const body3 = await res3.json();
  assert.equal(probeCalls, 1);
  assert.equal(body3.probe.cached, true);
});

test('host starts cleanly in headless profiles without connection service', () => {
  const hooks = [];
  const mounted = [];
  const ctx = {
    get: () => undefined,
    on: (event, fn) => { hooks.push({ event, fn }); },
    inject: (_deps, _callback) => {
      // Simulate headless profile where connection is never provided
    },
    plugin: (plugin, cfg) => { mounted.push({ plugin, cfg }); },
  };
  assert.doesNotThrow(() => applyWinHost(ctx, {}, { mcpClient: { name: 'mcp' } }));
  assert.equal(hooks.length, 1);
  assert.equal(hooks[0].event, 'tools/pre-execute');
  assert.equal(mounted.length, 1);
});

test('client bundle loads via __ModuleLoader__ and registers plugins.bundle.config without touching approval slot', () => {
  const source = readFileSync(new URL('../plugins/juzi-win-dsh/lib/client.js', import.meta.url), 'utf8');
  let loadedId = null;
  let plugin = null;
  const mockReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: initial => [initial, () => {}],
    useEffect: () => {},
  };
  vm.runInNewContext(source, {
    window: {
      __ModuleLoader__: {
        load({ id, factory }) {
          loadedId = id;
          plugin = factory(req => {
            assert.equal(req, 'react');
            return mockReact;
          });
        },
      },
    },
  });

  assert.equal(loadedId, '@juzi/juzi-win-dsh');
  assert.deepEqual([...plugin.inject], ['slots']);
  assert.equal(typeof plugin.apply, 'function');

  const injectedSlots = [];
  const registeredSlots = [];
  const events = [];
  const ctx = {
    on: (event, fn) => { events.push({ event, fn }); },
    effect: fn => fn(),
    slots: {
      inject(slotName, registerFn) {
        injectedSlots.push(slotName);
        registerFn();
      },
      register(meta, component) {
        registeredSlots.push({ meta, component });
      },
    },
  };

  plugin.apply(ctx);
  assert.deepEqual(injectedSlots, ['plugins.bundle.config']);
  assert.equal(registeredSlots.length, 1);
  assert.deepEqual({ ...registeredSlots[0].meta }, {
    name: 'plugins.bundle.config',
    key: '@juzi/juzi-win-dsh',
  });
  assert(!injectedSlots.includes('conversation.approval.detail'));
  assert(events.some(e => e.event === 'connection/reset'));

  const Panel = registeredSlots[0].component;
  const tree = Panel({ view: 'page' });
  assert.equal(tree.type, 'div');
  assert.equal(tree.props['data-plugin-panel'], '@juzi/juzi-win-dsh');
  assert.equal(tree.children.length, 3);
});
