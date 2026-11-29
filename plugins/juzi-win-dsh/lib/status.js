import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { APPROVAL_REQUIRED_TOOLS, READ_ONLY_TOOLS, TOOL_PREFIX } from './approval.js';
import { resolveAllowlist, resolveConfirmMode } from './config.js';

export const STATUS_PATH = '/api/juzi.win.status';
const EXPECTED_TOOL_NAMES = [...READ_ONLY_TOOLS, ...APPROVAL_REQUIRED_TOOLS];
export const EXPECTED_TOOL_COUNT = EXPECTED_TOOL_NAMES.length;
const PROBE_TIMEOUT_MS = 3000;
const PROBE_CACHE_TTL_MS = 10000;

const PROBE_SCRIPT = [
  'import sys',
  'pil = True',
  'try:',
  '    import PIL',
  'except Exception:',
  '    pil = False',
  'print(f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}|{int(pil)}")',
].join('\n');

let cachedPackageVersion;

export function readPluginVersion() {
  if (cachedPackageVersion) return cachedPackageVersion;
  try {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    cachedPackageVersion = typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    cachedPackageVersion = '0.0.0';
  }
  return cachedPackageVersion;
}

export function sanitizePythonConfig(config = {}, env = process.env) {
  if (typeof config.python === 'string' && config.python.trim()) {
    return {
      pythonConfigured: basename(config.python.trim().replaceAll('\\', '/')) || 'custom',
      pythonSource: 'config',
    };
  }
  if (typeof env?.JUZI_WIN_DSH_PYTHON === 'string' && env.JUZI_WIN_DSH_PYTHON.trim()) {
    return {
      pythonConfigured: basename(env.JUZI_WIN_DSH_PYTHON.trim().replaceAll('\\', '/')) || 'env',
      pythonSource: 'env',
    };
  }
  return { pythonConfigured: 'auto', pythonSource: 'default' };
}

export function collectMcpStatus(toolsService) {
  let items = [];
  try {
    if (typeof toolsService?.definitions === 'function') items = toolsService.definitions();
    else if (typeof toolsService?.schemas === 'function') items = toolsService.schemas();
  } catch {
    // Treat a registry that cannot be read as unavailable.
  }
  const names = new Set(Array.isArray(items) ? items.map(item => item?.name) : []);
  const missingTools = EXPECTED_TOOL_NAMES.filter(name => !names.has(TOOL_PREFIX + name));
  return {
    ready: missingTools.length === 0,
    registeredTools: EXPECTED_TOOL_COUNT - missingTools.length,
    expectedTools: EXPECTED_TOOL_COUNT,
    missingTools,
  };
}

export function probePythonRuntime(command, { timeoutMs = PROBE_TIMEOUT_MS } = {}) {
  return new Promise(resolve => {
    execFile(command, ['-c', PROBE_SCRIPT], {
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 16 * 1024,
      encoding: 'utf8',
    }, (error, stdout) => {
      if (error) {
        const code = error.killed ? 'timeout' : error.code === 'ENOENT' ? 'python_not_found' : 'probe_failed';
        resolve({ ok: false, pythonVersion: null, pillowAvailable: false, error: code });
        return;
      }
      const line = String(stdout ?? '').trim().split(/\r?\n/).pop() ?? '';
      const [version, pilFlag] = line.split('|');
      if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
        resolve({ ok: false, pythonVersion: null, pillowAvailable: false, error: 'invalid_probe_output' });
        return;
      }
      resolve({
        ok: true,
        pythonVersion: version,
        pillowAvailable: pilFlag === '1',
        error: null,
      });
    });
  });
}

function jsonResponse(data, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

export function createWinStatusHandler({
  ctx,
  config = {},
  mcpConfig,
  pluginVersion = readPluginVersion(),
  probePython = probePythonRuntime,
  now = () => Date.now(),
  platform = process.platform,
  env = process.env,
}) {
  const confirmMode = resolveConfirmMode(config);
  const allowlist = resolveAllowlist(config);
  const { pythonConfigured, pythonSource } = sanitizePythonConfig(config, env);
  const command = mcpConfig?.command ?? 'python';
  const timeoutMs = mcpConfig?.toolCallTimeoutMs ?? 120000;

  let cachedProbe = null;
  let inFlightProbe = null;

  async function runProbe() {
    const timestamp = now();
    if (cachedProbe && timestamp - cachedProbe.checkedAt < PROBE_CACHE_TTL_MS) {
      return { ...cachedProbe, cached: true };
    }
    if (!inFlightProbe) {
      inFlightProbe = Promise.resolve()
        .then(() => probePython(command))
        .then(result => {
          cachedProbe = { ...result, checkedAt: now(), cached: false };
          return cachedProbe;
        })
        .catch(() => {
          cachedProbe = { ok: false, pythonVersion: null, pillowAvailable: false, error: 'probe_failed', checkedAt: now(), cached: false };
          return cachedProbe;
        })
        .finally(() => { inFlightProbe = null; });
    }
    return inFlightProbe;
  }

  return async function handleStatusRequest(request) {
    const query = new URL(request.url).searchParams;
    const shouldProbe = query.get('probe') === '1';
    const toolsService = typeof ctx?.get === 'function' ? (ctx.get('tools') ?? ctx.tools) : ctx?.tools;
    const mcp = collectMcpStatus(toolsService);
    const probe = shouldProbe
      ? await runProbe()
      : (cachedProbe ? { ...cachedProbe, cached: true } : null);

    return jsonResponse({
      pluginVersion,
      platform,
      isWindows: platform === 'win32',
      pythonConfigured,
      pythonSource,
      confirmMode,
      allowlistCount: allowlist.length,
      approvalEnabled: confirmMode !== 'off',
      hostApprovalGate: true,
      approvalRequiredTools: [...APPROVAL_REQUIRED_TOOLS],
      readOnlyTools: [...READ_ONLY_TOOLS],
      timeoutMs,
      mcp,
      probe,
    });
  };
}
