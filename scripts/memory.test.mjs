import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { MemoryHost, configOf } from '../plugins/dsh-memory/lib/index.js';
import { validateSettings, scopeFor, captureBatches, sign, SOURCE } from '../plugins/dsh-memory/lib/protocol.js';

function fixture(fn) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'juzi-memory-'));
  const events = [], nodes = [], calls = []; let revision = 1, durable = true, contextValue;
  const session = { id: 'native-session', header: { cwd: path.join(root, 'Atlas') }, surface: { nodes }, snapshotEvents: () => [...events], isOwnSeq: seq => seq >= 0, eventAt: seq => events.find(e => e.seq === seq),
    append(type, data, options) { const event = { type, data, seq: events.length, time: 1793710000000 + events.length }; events.push(event); if (options?.surfaceOp) { if (typeof options.surfaceOp === 'object') nodes.splice(nodes.indexOf(options.surfaceOp.startSeq), 1); nodes.push(event.seq); } return event; } };
  const message = text => ({ id: 'user-1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] });
  const pool = { disposed: false, async call(scope, operation, args, signal) { calls.push({ scope, operation, args }); signal?.throwIfAborted();
    if (operation === 'revision') return { revision: [{ scope_id: scope, revision }] };
    if (operation === 'context') return contextValue ? contextValue(scope) : { evaluated_at: new Date(Date.now()).toISOString(), next_change_at: null, text: '<localmemory-context>old-fact</localmemory-context>', items: [{ id: 'fact:1', scope_id: scope, version: revision, title: '合成约定' }], revision: [{ scope_id: scope, revision }] };
    if (operation === 'capture') return { ok: true, evidence: args.events.map(e => ({ event_id: e.event_id })), candidates: { candidates: 1 } };
    return { ok: true }; }, async dispose() { this.disposed = true; } };
  const ctx = { sessions: { get: id => id === session.id ? session : undefined, list: () => [session], flush: async () => durable }, logger: { warn() {} } };
  const stateFile = path.join(root, 'settings.json');
  const host = new MemoryHost(ctx, { initialSettings: { autoRecall: true, autoCapture: false, bindings: [{ root: session.header.cwd, project_id: 'atlas-a' }] } }, { stateFile, createMessage: data => ({ ...data, role: 'user', id: 'injected-' + events.length }), appendRecord: (s, type, data) => s.append(type, data), connections: () => pool });
  const begin = turn => host.onEvent(session,session.append('turn/start',{turn}));
  return Promise.resolve().then(() => fn({ root, host, ctx, session, pool, calls, message, events, nodes, stateFile, begin, setContext: value => { contextValue = value; }, setRevision: n => { revision = n; }, setDurable: value => { durable = value; } })).finally(async () => { await host.dispose(); rmSync(root, { recursive: true, force: true }); });
}

test('trusted root binding distinguishes same-named projects and explicit global selection', () => {
  const a = path.resolve('a/Atlas'), b = path.resolve('b/Atlas');
  const settings = validateSettings({ bindings: [{ root: a, project_id: 'one' }, { root: b, project_id: 'two' }] });
  assert.equal(scopeFor({ id: 's', header: { cwd: a } }, settings), 'project:one');
  assert.equal(scopeFor({ id: 's', header: { cwd: b } }, settings), 'project:two');
  assert.throws(() => scopeFor({ id: 's', header: { cwd: path.resolve('c/Atlas') } }, settings), /project_not_bound/);
  assert.equal(scopeFor({ id: 's', header: { cwd: a } }, { ...settings, globalSessions: ['s'] }), 'global');
  assert.throws(() => validateSettings({ bindings: [{ root: a, project_id: 'one' }, { root: a, project_id: 'two' }] }), /duplicate_project_binding/);
  assert.throws(() => configOf({ coreEntry: 'relative.js' }), /absolute_host_path/);
});

test('same input only recalls once; revisions refresh; old owned snapshots leave the next request', () => fixture(async f => {
  const { host, session, message, calls, setRevision } = f;
  f.begin(1);
  const payload = { agent: { session }, turn: 1, step: 1, messages: [message('查询合成约定')], signal: new AbortController().signal };
  const next = async () => ({ kind: 'enter', messages: payload.messages });
  const first = await host.preStep(payload, next);
  assert.equal(first.messages.length, 2);
  session.append('user/message', first.messages[1], { surfaceOp: 'append' });
  const oldSeq = session.surface.nodes[0];
  const second = await host.preStep({ ...payload, step: 2, messages: [] }, async () => ({ kind: 'enter', messages: [] }));
  assert.equal(calls.filter(c => c.operation === 'context').length, 1);
  assert(session.surface.nodes.includes(oldSeq));
  assert.equal(second.messages.length, 0);
  assert.equal(session.eventAt(oldSeq).data.content[0].text.includes('old-fact'), true);
  setRevision(2); await host.preStep({ ...payload, step: 3, messages: [] }, async () => ({ kind: 'enter', messages: [] }));
  assert(!session.surface.nodes.includes(oldSeq));
  assert.equal(calls.filter(c => c.operation === 'context').length, 2);
  await host.updateSettings({ autoRecall: false });
  const off = await host.preStep(payload, next);
  assert.equal(off.messages.length, 1);
}));

test('recall error keeps ordinary conversation usable and never accepts a planned injection', () => fixture(async f => {
  f.begin(1);
  f.pool.call = async () => { throw Error('memory_timeout_or_cancelled'); };
  const ordinary = f.message('继续正常对话'); let downstream = 0;
  const result = await f.host.preStep({ agent: { session: f.session }, turn: 1, messages: [ordinary], signal: new AbortController().signal }, async () => { downstream++; return { kind: 'enter', messages: [ordinary] }; });
  assert.equal(downstream, 1); assert.deepEqual(result.messages, [ordinary]);
  assert.equal(f.host.status(f.session.id).recall_error, 'memory_timeout_or_cancelled');
  assert.equal(f.host.status(f.session.id).turns[0].injection, undefined);
}));

test('turn capture retains failed tool and final B; rejects undurable logs and replays identical keys', () => fixture(async f => {
  const { session, host, message } = f;
  const start = session.append('turn/start', { turn: 1 }); host.onEvent(session, start); await Promise.resolve();
  session.append('user/message', message('先尝试A'), { surfaceOp: 'append' });
  session.append('tool/call', { turn: 1, callId: 'verify', name: 'shell', arguments: '{"cmd":"verify A"}' });
  session.append('tool/result', { turn: 1, message: { toolCallId: 'verify', isError: true, content: [{ type: 'text', text: 'A failed' }] } }, { surfaceOp: 'append' });
  session.append('user/message', { ...message('最终决定B'), id: 'user-b' }, { surfaceOp: 'append' });
  session.append('user/message', { ...message('DO-NOT-REIMPORT'), source: { kind: SOURCE } }, { surfaceOp: 'append' });
  session.append('tool/call', { turn: 1, callId: 'memory', name: 'memory_query', arguments: '{}' });
  session.append('tool/result', { turn: 1, message: { toolCallId: 'memory', content: [{ type: 'text', text: 'DO-NOT-REIMPORT' }] } }, { surfaceOp: 'append' });
  session.append('turn/end', { turn: 1, reason: 'completed' });
  f.setDurable(false); await assert.rejects(host.captureTurn(session, 1), /session_not_durable/); assert.equal(f.calls.length, 0);
  f.setDurable(true); await host.captureTurn(session, 1); await host.captureTurn(session, 1);
  assert.deepEqual(f.calls[0], f.calls[1]);
  const events = f.calls[0].args.events;
  assert.deepEqual(events.map(e => e.role), ['user','assistant','tool','user']);
  assert.equal(events[2].outcome.is_error, true); assert.equal(events.at(-1).text, '最终决定B');
  assert.equal(events.some(e => e.text.includes('DO-NOT-REIMPORT')), false);
}));

test('browser cannot set paths, approve, broaden scope or mutate without expected version', () => fixture(async f => {
  const request = body => new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) });
  await assert.rejects(f.host.route(request({ memoryRoot: 'C:/elsewhere' }), 'settings'), /invalid_parameters/);
  await assert.rejects(f.host.route(request({ binding: { session_id: f.session.id, project_id: 'x', root: 'C:/elsewhere' } }), 'settings'), /invalid_parameters/);
  await assert.rejects(f.host.route(new Request('http://localhost/api?scope=project:foreign&id=x'), 'get'), /scope_not_allowed/);
  await assert.rejects(f.host.route(request({ scope: 'project:atlas-a', id: 'x', confirm: true }), 'forget'), /expected_version_required/);
  await assert.rejects(f.host.route(request({ scope: 'project:atlas-a', id: 'x', confirm: true, expected_version: 1, authorized: true }), 'forget'), /invalid_parameters/);
  await f.host.updateSettings({ binding: { session_id: f.session.id, project_id: 'bound' }, autoCapture: true });
  const saved = JSON.parse(readFileSync(f.stateFile, 'utf8'));
  assert.equal(saved.bindings[0].root, f.session.header.cwd); assert.equal(f.host.scope(f.session), 'project:bound');
  assert(!JSON.stringify(f.host.status()).includes(f.root));
}));

test('stable native batches and HMAC distinguish scopes and changed evidence', () => fixture(async f => {
  f.session.append('turn/start', { turn: 1 });
  for (let i = 0; i < 130; i++) f.session.append('user/message', { ...f.message('原始证据' + i), id: 'u' + i }, { surfaceOp: 'append' });
  f.session.append('turn/end', { turn: 1, reason: 'completed' });
  const a = captureBatches(f.session, 1, 'project:a'), b = captureBatches(f.session, 1, 'project:b');
  assert.deepEqual(a.map(x => x.events.length), [128, 2]); assert.notEqual(a[0].request_id, b[0].request_id);
  assert.notEqual(sign('test-only', 'project:a', a[0]), sign('test-only', 'project:b', a[0]));
}));

test('large UTF-8 evidence stays within the MCP wire budget and orphan results remain experiences', () => fixture(async f => {
  f.session.append('turn/start', { turn: 1 });
  for (let i = 0; i < 100; i++) f.session.append('user/message', { ...f.message('证'.repeat(12000)), id: 'u' + i }, { surfaceOp: 'append' });
  f.session.append('tool/result', { turn: 1, message: { toolCallId: 'missing-call', isError: true, content: [{ type: 'text', text: '原调用缺失，但失败结果不能丢弃。' }] } }, { surfaceOp: 'append' });
  f.session.append('turn/end', { turn: 1, reason: 'completed' });
  const batches = captureBatches(f.session, 1, 'project:a');
  assert(batches.length > 1);
  assert.equal(batches.flatMap(b => b.events).length, 101);
  assert(batches.every(b => Buffer.byteLength(JSON.stringify(b)) < 1100000));
  assert.equal(batches.at(-1).events.at(-1).call_id, 'missing-call');
}));

test('native PTC subcalls retain pairing and parent evidence while memory echoes do not flow back', () => fixture(async f => {
  f.session.append('turn/start', { turn: 1 });
  const call = { rootCallId: 'root', parentCallId: 'parent', subCallId: 'sub', name: 'shell', arguments: { cmd: 'verify A' } };
  f.session.append('tool/ptc-dispatch-start', call);
  f.session.append('tool/ptc-dispatch', { ...call, isError: true, content: [{ type: 'text', text: 'A failed' }] });
  f.session.append('tool/result', { turn: 1, message: { toolCallId: 'root', content: [{ type: 'text', text: '{"origin":"localmemory","title":"不要回流"}' }] } }, { surfaceOp: 'append' });
  f.session.append('turn/end', { turn: 1, reason: 'completed' });
  const events = captureBatches(f.session, 1, 'project:a').flatMap(b => b.events);
  assert.equal(events.length, 2);
  assert.equal(events[0].call_id, events[1].call_id);
  assert.equal(JSON.parse(events[0].text).parent_call_id, 'parent');
  assert.equal(events[1].outcome.is_error, true);
}));

test('concurrent rebindings pin recall, model tools and capture until the next native turn', () => fixture(async f => {
  const {host,session,pool,calls}=f; f.begin(1);
  session.append('user/message',f.message('项目约定使用当前回合范围。'),{surfaceOp:'append'});
  let release, entered;
  const blocked=new Promise(resolve=>{release=resolve;}), ready=new Promise(resolve=>{entered=resolve;});
  const original=pool.call.bind(pool);
  pool.call=async (...args)=>{if(args[1]==='context'){entered();await blocked;}return original(...args);};
  const payload={agent:{session},turn:1,messages:[f.message('项目约定')],signal:new AbortController().signal};
  const recall=host.preStep(payload,async()=>({kind:'enter',messages:payload.messages}));
  await ready;
  await Promise.all(['atlas-b','atlas-c'].map(project_id=>host.updateSettings({binding:{session_id:session.id,project_id}})));
  await host.modelTool('remember',{title:'本轮约定',content:'本轮约定必须归入原项目。'},{agent:{session},callId:'write-a',signal:payload.signal});
  const status=host.status(session.id); assert.equal(status.scope_id,'project:atlas-a');assert.equal(status.next_scope_id,'project:atlas-c');
  release(); const recalled=await recall;assert.equal(recalled.messages.at(-1).source.sections[0].items[0].scope_id,'project:atlas-a');
  session.append('turn/end',{turn:1,reason:'completed'});await host.captureTurn(session,1);
  assert(calls.every(call=>call.scope==='project:atlas-a'));
  assert(host.visibleScopes().includes('project:atlas-a'));
  await assert.rejects(host.modelTool('query',{}, {agent:{session}}),/requires_active_turn/);
  f.begin(2);session.append('user/message',{...f.message('下一回合使用新范围。'),id:'u2'},{surfaceOp:'append'});
  const offset=calls.length;
  await host.preStep({...payload,turn:2},async()=>({kind:'enter',messages:payload.messages}));
  await host.modelTool('query',{query:'约定'},{agent:{session},signal:payload.signal});
  session.append('turn/end',{turn:2,reason:'completed'});await host.captureTurn(session,2);
  assert(calls.slice(offset).every(call=>call.scope==='project:atlas-c'));
  host.states.delete(session.id);
  assert.equal(host.scopeForTurn(session,1),'project:atlas-a','restored log retains the original binding');
}));

test('missing trusted turn binding rejects model tools without writing or guessing settings', () => fixture(async f => {
  f.session.append('turn/start',{turn:1});
  await assert.rejects(f.host.modelTool('remember',{title:'x',content:'x'},{agent:{session:f.session}}),/turn_binding_missing/);
  assert.equal(f.calls.length,0);
}));

test('time boundaries refresh expiry and empty-cache future activation without revision changes', () => fixture(async f => {
  const originalNow=Date.now; let now=originalNow(), start=now;
  Date.now=()=>now;
  try {
    f.begin(1);
    f.setContext(scope=>{
      const name=now<start+1000?'expiring':now>=start+2000&&now<start+3000?'future':null;
      return {evaluated_at:new Date(now).toISOString(),next_change_at:now<start+1000?new Date(start+1000).toISOString():now<start+2000?new Date(start+2000).toISOString():now<start+3000?new Date(start+3000).toISOString():null,
        text:name?`<localmemory-context>${name}</localmemory-context>`:'',items:name?[{id:name,scope_id:scope,version:1,title:name}]:[],revision:[{scope_id:scope,revision:1}]};
    });
    const payload={agent:{session:f.session},turn:1,messages:[f.message('时效约定')],signal:new AbortController().signal};
    const step=async()=>f.host.preStep(payload,async()=>({kind:'enter',messages:payload.messages}));
    const first=await step();f.session.append('user/message',first.messages[1],{surfaceOp:'append'});const old=f.nodes.at(-1);
    now=start+1500;assert.equal((await step()).messages.length,1);assert(!f.nodes.includes(old));
    assert.match(f.session.eventAt(old).data.content[0].text,/expiring/,'original host history remains');
    now=start+2500;const activated=await step();assert.match(activated.messages[1].content[0].text,/future/);
    f.session.append('user/message',activated.messages[1],{surfaceOp:'append'});const future=f.nodes.at(-1);
    now=start+3000;assert.equal((await step()).messages.length,1);assert(!f.nodes.includes(future));
    assert.equal(f.calls.filter(call=>call.operation==='context').length,4);
  } finally {Date.now=originalNow;}
}));

test('expiry during downstream preparation removes owned snapshots before use', () => fixture(async f => {
  const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
  try {
    f.begin(1);const end=now+100;
    f.setContext(scope=>({evaluated_at:new Date(now).toISOString(),next_change_at:new Date(end).toISOString(),text:'expired',items:[{id:'x',scope_id:scope}],revision:[]}));
    const input=f.message('时效约定');
    const result=await f.host.preStep({agent:{session:f.session},turn:1,messages:[input],signal:new AbortController().signal},async()=>{now=end;return {kind:'enter',messages:[input]};});
    assert.deepEqual(result.messages,[input]);assert.equal(f.host.status(f.session.id).recall_error,'context_expired_before_use');
  } finally {Date.now=originalNow;}
}));

test('partial capture remains retryable with the same request key and distinct derivation progress', () => fixture(async f => {
  f.begin(1);f.session.append('user/message',f.message('项目约定需要分批提炼。'),{surfaceOp:'append'});f.session.append('turn/end',{turn:1,reason:'completed'});
  const original=f.pool.call.bind(f.pool);let attempts=0;
  f.pool.call=async (...args)=>{const value=await original(...args);if(args[1]!=='capture')return value;return {...value,status:++attempts===1?'partial':'committed',capture_status:'committed',derivation:{complete:attempts>1,pending:attempts===1?2:0}};};
  assert.equal((await f.host.captureTurn(f.session,1)).status,'partial');assert.equal(f.host.status(f.session.id).turns[0].capture,'partial');
  assert.equal((await f.host.captureTurn(f.session,1)).status,'committed');
  assert.deepEqual(f.calls[0].args,f.calls[1].args);
  assert.equal(f.host.status(f.session.id).turns[0].receipts[0].derivation.complete,true);
}));

test('Host cleanup retains its acquired session service after the injected context is revoked', () => fixture(async f => {
  let flushed=0;f.ctx.sessions.flush=async()=>{flushed++;return true;};
  f.session.append('user/message',{...f.message('owned-memory'),source:{kind:SOURCE}},{surfaceOp:'append'});
  Object.defineProperty(f.ctx,'sessions',{get(){throw Error('inactive_context');}});
  await f.host.dispose();assert.equal(f.pool.disposed,true);assert.equal(flushed,1);
  assert(f.nodes.every(seq => {
    const ev = f.session.eventAt(seq);
    return ev.type === 'developer/message' && ev.data.message.role === 'developer' && ev.data.message.content.length === 0;
  }));
}));

test('status keeps the accepted injection in history after the active snapshot expires', () => fixture(async f => {
  const {host,session,message}=f;
  f.begin(1);
  const expires=Date.now()+30000;
  f.setContext(scope=>({evaluated_at:new Date().toISOString(),next_change_at:new Date(expires).toISOString(),text:'accepted snapshot',items:[{id:'fact:1',scope_id:scope,title:'旧约定',version:1}],revision:[]}));
  const first=await host.preStep({agent:{session},turn:1,step:1,messages:[message('查询旧约定')],signal:new AbortController().signal},async()=>({kind:'enter',messages:[]}));
  const event=session.append('user/message',first.messages[0],{surfaceOp:'append'});
  host.onEvent(session,event);
  assert.equal(host.status(session.id).current_injection.message_id,event.data.id);
  const now=Date.now;
  try {
    Date.now=()=>expires+1;
    const status=host.status(session.id);
    assert.equal(status.current_injection,null);
    assert.equal(status.turns[0].injection.message_id,event.data.id);
    assert.equal(session.eventAt(event.seq).data.content[0].text,'accepted snapshot');
  } finally { Date.now=now; }
}));

test('turn capture reports disabled after completion and rejects a concurrent retry', () => fixture(async f => {
  const {host,session,message}=f;
  f.begin(1);
  session.append('user/message',message('需要保留证据的正文'),{surfaceOp:'append'});
  host.onEvent(session,session.append('turn/end',{turn:1}));
  assert.equal(host.status(session.id).turns[0].capture,'disabled');
  assert.equal(f.calls.length,0);
  let release;
  const resume=new Promise(resolve=>{release=resolve;});
  const original=f.pool.call.bind(f.pool);
  f.pool.call=async (...args)=>{await resume;return original(...args);};
  const capture=host.captureTurn(session,1);
  try {
    assert.equal(host.status(session.id).turns[0].capture,'capturing');
    await assert.rejects(host.captureTurn(session,1),/capture_in_progress/);
  } finally { release(); }
  assert.equal((await capture).status,'committed');
  assert.equal(f.calls.length,1);
}));

function createClientHarness({ fetchImpl, supportedSlots = null } = {}) {
  let cursor = 0, currentInstance = null;
  const instances = new Map();
  const React = {
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      return {
        type,
        props: { ...(props ?? {}), children: children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false) },
      };
    },
    useState(initial) {
      const inst = currentInstance, idx = cursor++;
      if (!(idx in inst.states)) inst.states[idx] = typeof initial === 'function' ? initial() : initial;
      const set = next => { inst.states[idx] = typeof next === 'function' ? next(inst.states[idx]) : next; };
      return [inst.states[idx], set];
    },
    useRef(initial) {
      const inst = currentInstance, idx = cursor++;
      if (!(idx in inst.refs)) inst.refs[idx] = { current: initial };
      return inst.refs[idx];
    },
    useEffect(fn, deps) {
      const inst = currentInstance, idx = cursor++;
      const prev = inst.effects[idx];
      const changed = !prev || !deps || deps.some((dep, i) => !Object.is(dep, prev.deps[i]));
      if (changed) inst.pendingEffects.push({ idx, fn, deps });
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const inst = currentInstance, idx = cursor++;
      if (!inst.stores[idx]) {
        inst.stores[idx] = { unsub: subscribe(() => { inst.dirty = true; }) };
      }
      return getSnapshot();
    },
  };
  let plugin;
  const registered = new Map(), injectedSlots = [], openedTabs = [], selectedPanels = [], disposers = [], events = new Map();
  const requests = [];
  const fetch = async (url, options = {}) => {
    const parsed = new URL(url, 'http://fixture.invalid/');
    const action = parsed.pathname.split('.').at(-1);
    const params = options.method === 'POST'
      ? JSON.parse(options.body || '{}')
      : Object.fromEntries(parsed.searchParams.entries());
    requests.push({ action, method: options.method ?? 'GET', params });
    const result = fetchImpl ? await fetchImpl({ action, method: options.method ?? 'GET', params, signal: options.signal }) : { ok: true };
    return { ok: result?.httpOk !== false, json: async () => result };
  };
  vm.runInNewContext(readFileSync(new URL('../plugins/dsh-memory/lib/client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load: ({ factory }) => { plugin = factory(id => { assert.equal(id, 'react'); return React; }); } } },
    document: { createElement: () => ({ textContent: '', remove() {} }), head: { appendChild() {} } },
    fetch, AbortController, AbortSignal, URLSearchParams, crypto: globalThis.crypto,
    setTimeout, clearTimeout, setInterval, clearInterval,
  });
  plugin.apply({
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose); },
    on(name, fn) { if (!events.has(name)) events.set(name, []); events.get(name).push(fn); },
    layout: { selectPanel: id => selectedPanels.push(id) },
    sidebarRight: { openTab: kind => openedTabs.push(kind) },
    sidebarRightTabs: { register: () => () => {} },
    slots: {
      inject(name, fn) {
        injectedSlots.push(name);
        if (!supportedSlots || supportedSlots.has(name)) fn();
      },
      register(spec, component) {
        registered.set(spec.name, { spec, component });
        return () => registered.delete(spec.name);
      },
    },
  });
  function render(Component, props = {}, key = 'root') {
    let inst = instances.get(key);
    if (!inst) { inst = { states: [], refs: [], effects: [], pendingEffects: [], stores: [], dirty: false }; instances.set(key, inst); }
    const expand = (node, prefix) => {
      if (!node || typeof node !== 'object') return node;
      if (Array.isArray(node)) return node.map((child, i) => expand(child, `${prefix}.${i}`));
      if (node.type === React.Fragment) return expand(node.props?.children ?? [], `${prefix}:frag`);
      if (typeof node.type === 'function') {
        const subKey = `${prefix}:${node.type.name || 'anon'}:${node.props?.key ?? ''}`;
        let subInst = instances.get(subKey);
        if (!subInst) { subInst = { states: [], refs: [], effects: [], pendingEffects: [], stores: [], dirty: false }; instances.set(subKey, subInst); }
        const prevInst = currentInstance, prevCursor = cursor;
        currentInstance = subInst; cursor = 0;
        const out = node.type(node.props);
        currentInstance = prevInst; cursor = prevCursor;
        return expand(out, subKey);
      }
      if (node.props?.children) return { ...node, props: { ...node.props, children: expand(node.props.children, `${prefix}:c`) } };
      return node;
    };
    const prevInst = currentInstance, prevCursor = cursor;
    currentInstance = inst; cursor = 0;
    const tree = Component(props);
    currentInstance = prevInst; cursor = prevCursor;
    const expanded = expand(tree, key);
    for (const item of instances.values()) {
      const pending = item.pendingEffects.splice(0);
      for (const eff of pending) {
        item.effects[eff.idx]?.cleanup?.();
        const cleanup = eff.fn();
        item.effects[eff.idx] = { deps: eff.deps, cleanup: typeof cleanup === 'function' ? cleanup : null };
      }
    }
    return expanded;
  }
  function unmount(key) {
    for (const [instKey, inst] of [...instances.entries()]) {
      if (instKey === key || instKey.startsWith(key + ':')) {
        for (const eff of inst.effects) eff?.cleanup?.();
        for (const store of inst.stores) store?.unsub?.();
        instances.delete(instKey);
      }
    }
  }
  function dispose() {
    for (const key of [...instances.keys()]) unmount(key);
    for (const fn of disposers.splice(0)) fn();
  }
  const resetConnection = () => events.get('connection/reset')?.forEach(fn => fn());
  return { registered, injectedSlots, openedTabs, selectedPanels, requests, render, unmount, dispose, resetConnection };
}

function collectNodes(node, predicate, out = []) {
  if (!node) return out;
  if (Array.isArray(node)) { for (const item of node) collectNodes(item, predicate, out); return out; }
  if (typeof node === 'object') {
    if (predicate(node)) out.push(node);
    if (node.props?.children) collectNodes(node.props.children, predicate, out);
  }
  return out;
}

function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && node.props?.children) return textOf(node.props.children);
  return '';
}

const flushAsync = () => new Promise(resolve => setTimeout(resolve, 10));

test('client registers turnTail, plugins.bundle.config, and sidebar.panellist icon honoring { size, active }', async () => {
  const h = createClientHarness({
    fetchImpl: ({ action }) => {
      if (action === 'status') {
        return {
          ok: true, configured: true, connection_error: 'memory_connection_failed',
          settings: { autoRecall: true, autoCapture: false, includeGlobal: false, budget: 4000 },
          scopes: ['global'], projects: [], sessions: [], turns: [],
        };
      }
      return { ok: true, items: [] };
    },
  });
  try {
    const turnTailReg = h.registered.get('conversation.chat.turnTail');
    assert.deepEqual({ ...turnTailReg?.spec }, { name: 'conversation.chat.turnTail', id: 'juzi-memory-turn-tail', order: 40 });
    const bundleConfigReg = h.registered.get('plugins.bundle.config');
    assert.deepEqual({ ...bundleConfigReg?.spec }, { name: 'plugins.bundle.config', key: '@juzi/dsh-memory' });
    const panelReg = h.registered.get('sidebar.panellist');
    assert.equal(panelReg?.spec.id, '@juzi/dsh-memory');
    assert.equal(panelReg?.spec.order, 11);

    const compactIcon = panelReg.component({ size: 16, active: false });
    assert.equal(compactIcon.props.width, 16);
    assert.equal(compactIcon.props.height, 16);
    assert.equal(compactIcon.props.fill, 'none');
    assert.equal(compactIcon.props['data-active'], undefined);

    const activeRailIcon = panelReg.component({ size: 18, active: true });
    assert.equal(activeRailIcon.props.width, 18);
    assert.equal(activeRailIcon.props.height, 18);
    assert.equal(activeRailIcon.props.fill, 'currentColor');
    assert.equal(activeRailIcon.props['data-active'], 'true');

    const defaultIcon = panelReg.component();
    assert.equal(defaultIcon.props.width, 18);
    assert.equal(defaultIcon.props.height, 18);

    h.render(bundleConfigReg.component, { view: 'page' }, 'bundle-config');
    await flushAsync();
    const configTree = h.render(bundleConfigReg.component, { view: 'page' }, 'bundle-config');
    assert.equal(configTree.props['data-view'], 'page');
    assert.match(textOf(configTree), /LocalMemory 连接入口已配置/);
    assert.match(textOf(configTree), /无法连接本机记忆/);
    const switches = collectNodes(configTree, n => n.type === 'input' && n.props?.role === 'switch');
    assert.equal(switches.length, 3);
  } finally {
    h.dispose();
  }

  const legacyHost = createClientHarness({ supportedSlots: new Set(['main', 'sidebar.panellist', 'settings.section']) });
  try {
    assert.equal(legacyHost.registered.has('conversation.chat.turnTail'), false);
    assert.equal(legacyHost.registered.has('plugins.bundle.config'), false);
    assert.equal(legacyHost.registered.has('sidebar.panellist'), true);
  } finally {
    legacyHost.dispose();
  }
});

test('turnTail returns null when idle and deduplicates fetches across multiple mounted turns', async () => {
  const h = createClientHarness({
    fetchImpl: ({ action }) => {
      if (action === 'status') {
        return {
          ok: true, configured: true, scope_id: 'project:atlas',
          settings: { autoRecall: false, autoCapture: false, includeGlobal: false, budget: 4000 },
          turns: [{ turn: 3, scope_id: 'project:atlas', capture: 'disabled' }],
        };
      }
      return { ok: true, items: [] };
    },
  });
  try {
    const TurnTail = h.registered.get('conversation.chat.turnTail').component;
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 1 }, seq: 10 }, 't1'), null);
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2'), null);
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 3 }, seq: 30 }, 't3'), null);
    await flushAsync();
    assert.equal(h.requests.filter(r => r.action === 'status').length, 1);
    assert.equal(h.requests.filter(r => r.action === 'reviews').length, 0);
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 1 }, seq: 10 }, 't1'), null);
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2'), null);
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 3 }, seq: 30 }, 't3'), null);
  } finally {
    h.dispose();
  }
});

test('turnTail retries an aborted mount read and clears status when the replacement host is unavailable', async () => {
  let statusCalls = 0, firstSignal, finishFirst;
  const failedStatus = {
    ok: true, configured: true, scope_id: 'project:atlas', settings: { autoCapture: true },
    turns: [{ turn: 1, scope_id: 'project:atlas', capture: 'failed', error: 'session_not_durable' }],
  };
  const h = createClientHarness({
    fetchImpl: ({ action, signal }) => {
      if (action === 'reviews') return { items: [{ id: 'review-1' }] };
      statusCalls++;
      if (statusCalls === 1) {
        firstSignal = signal;
        return new Promise(resolve => { finishFirst = resolve; });
      }
      return statusCalls === 2 ? failedStatus : { httpOk: false, error: 'connection_unavailable' };
    },
  });
  try {
    const TurnTail = h.registered.get('conversation.chat.turnTail').component;
    const render = () => h.render(TurnTail, { sessionId: 's1', turn: { turn: 1 }, seq: 10 }, 'tail');
    render();
    await flushAsync();
    h.unmount('tail');
    assert.equal(firstSignal.aborted, true);
    render();
    await flushAsync();
    assert.equal(statusCalls, 2);
    assert.match(textOf(render()), /重试采集/);
    finishFirst({});
    await flushAsync();
    assert.match(textOf(render()), /重试采集/);
    h.resetConnection();
    assert.equal(render(), null);
    await flushAsync();
    assert.equal(statusCalls, 3);
    assert.equal(render(), null);
  } finally {
    h.dispose();
  }
});

test('turnTail renders failed capture card with retry, open-tab, and dismiss scoped to current turn seq', async () => {
  let captureState = 'failed';
  const h = createClientHarness({
    fetchImpl: ({ action, method, params }) => {
      if (action === 'capture' && method === 'POST') {
        assert.deepEqual(params, { session_id: 's1', turn: 2 });
        captureState = 'committed';
        return { ok: true, status: 'committed', turn: 2 };
      }
      if (action === 'status') {
        return {
          ok: true, configured: true, scope_id: 'project:atlas',
          settings: { autoRecall: true, autoCapture: true, includeGlobal: false, budget: 4000 },
          turns: captureState === 'failed'
            ? [{ turn: 2, scope_id: 'project:atlas', capture: 'failed', error: 'session_not_durable' }]
            : [{ turn: 2, scope_id: 'project:atlas', capture: 'committed', receipts: [{ evidence: [{ event_id: 'e1' }, { event_id: 'e2' }], candidates: { candidates: 1, duplicates: 0, pending: 0, rejected: 0 } }] }],
        };
      }
      if (action === 'reviews') return { ok: true, items: [{ id: 'rev-1', kind: 'candidate' }] };
      return { ok: true };
    },
  });
  try {
    const TurnTail = h.registered.get('conversation.chat.turnTail').component;
    h.render(TurnTail, { sessionId: 's1', turn: { turn: 1 }, seq: 10 }, 't1');
    h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2');
    await flushAsync();

    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 1 }, seq: 10 }, 't1'), null);
    const failedTree = h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2');
    assert.equal(failedTree.props['data-tone'], 'error');
    assert.match(textOf(failedTree), /第 2 轮记忆采集失败/);
    assert.match(textOf(failedTree), /宿主未确认日志落盘/);

    const buttons = collectNodes(failedTree, n => n.type === 'button');
    const retryBtn = buttons.find(b => textOf(b) === '重试采集');
    const openBtn = buttons.find(b => textOf(b) === '查看本轮记忆');
    const dismissBtn = buttons.find(b => textOf(b) === '收起');
    assert.ok(retryBtn && openBtn && dismissBtn);

    openBtn.props.onClick();
    assert.deepEqual(h.openedTabs, ['juzi-memory']);

    await retryBtn.props.onClick();
    await flushAsync();
    const committedTree = h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2');
    assert.equal(committedTree.props['data-tone'], 'info');
    assert.match(textOf(committedTree), /第 2 轮已记录记忆/);
    assert.match(textOf(committedTree), /2 条证据 · 1 个新候选/);

    const committedDismiss = collectNodes(committedTree, n => n.type === 'button').find(b => textOf(b) === '收起');
    committedDismiss.props.onClick();
    assert.equal(h.render(TurnTail, { sessionId: 's1', turn: { turn: 2 }, seq: 20 }, 't2'), null);

    h.render(TurnTail, { sessionId: 's1', turn: { turn: 3 }, seq: 30 }, 't3');
    await flushAsync();
    const nextTurnTree = h.render(TurnTail, { sessionId: 's1', turn: { turn: 3 }, seq: 30 }, 't3');
    assert.match(textOf(nextTurnTree), /1 条待审核记忆候选/);
  } finally {
    h.dispose();
  }
});

test('turnTail shows matching failed/partial earlier turn while keeping non-actionable latest turn empty', async () => {
  const h = createClientHarness({
    fetchImpl: ({ action }) => {
      if (action === 'status') {
        return {
          ok: true, configured: true, scope_id: 'project:atlas',
          settings: { autoRecall: true, autoCapture: false, includeGlobal: false, budget: 4000 },
          turns: [
            { turn: 2, scope_id: 'project:atlas', capture: 'disabled' },
            { turn: 1, scope_id: 'project:atlas', capture: 'partial', receipts: [{ evidence: [{ event_id: 'e1' }], candidates: { pending: 2 } }] },
          ],
        };
      }
      return { ok: true, items: [] };
    },
  });
  try {
    const TurnTail = h.registered.get('conversation.chat.turnTail').component;
    h.render(TurnTail, { sessionId: 's2', turn: { turn: 1 }, seq: 10 }, 't1');
    h.render(TurnTail, { sessionId: 's2', turn: { turn: 2 }, seq: 20 }, 't2');
    await flushAsync();

    const partialTree = h.render(TurnTail, { sessionId: 's2', turn: { turn: 1 }, seq: 10 }, 't1');
    assert.equal(partialTree.props['data-tone'], 'warn');
    assert.match(textOf(partialTree), /第 1 轮记忆提炼未完成/);
    assert.match(textOf(partialTree), /2 项待续做提炼/);
    assert.ok(collectNodes(partialTree, n => n.type === 'button' && textOf(n) === '续做提炼').length === 1);
    assert.equal(h.render(TurnTail, { sessionId: 's2', turn: { turn: 2 }, seq: 20 }, 't2'), null);
  } finally {
    h.dispose();
  }
});
