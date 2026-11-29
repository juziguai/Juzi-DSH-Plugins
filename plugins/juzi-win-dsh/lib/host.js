import { formatWinApproval, isWriteInvocation } from './approval.js';
import { createConfig } from './config.js';
import { createWinStatusHandler, STATUS_PATH } from './status.js';

export function registerApprovalHook(ctx) {
  // 宿主有 approval seam 且策略为 ask 时，给所有电脑控制写操作加一层原生审批。
  // 策略为 never（本机 danger-full-access）时不添加 ask，保留服务内 confirm_token 两阶段协议；
  // 此时服务端无法证明 token 经人工批准，README 已写明该边界。
  ctx.on('tools/pre-execute', async (exec, next) => {
    const args = exec.arguments && typeof exec.arguments === 'object' ? exec.arguments : {};
    if (!isWriteInvocation(exec.name, args)) return next();
    const approval = typeof ctx.get === 'function' ? ctx.get('approval') : ctx.approval;
    const session = exec.agent?.session;
    if (!approval || !session || typeof approval.overrideOf !== 'function') return next();
    let policy;
    try {
      policy = approval.overrideOf(session);
    } catch {
      return next();
    }
    if (policy === 'never') return next();
    const downstream = await next();
    if (downstream.kind !== 'allow') return downstream;
    const summary = formatWinApproval(exec.name, args);
    return {
      kind: 'ask',
      reason: summary.reason,
      displayReason: summary.displayReason,
    };
  });
}

export function registerStatusEndpoint(ctx, handler) {
  const mount = scope => {
    const register = scope?.connection?.fetch?.register;
    if (typeof register !== 'function') return;
    return register.call(scope.connection.fetch, {
      path: STATUS_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: handler,
    });
  };
  if (typeof ctx.inject === 'function') {
    ctx.inject(['connection'], mount);
    return;
  }
  mount(ctx);
}

export function applyWinHost(ctx, config = {}, options = {}) {
  const mcpConfig = createConfig(config);
  registerApprovalHook(ctx);
  const statusHandler = createWinStatusHandler({
    ctx,
    config,
    mcpConfig,
    pluginVersion: options.pluginVersion,
    probePython: options.probePython,
    now: options.now,
    platform: options.platform,
    env: options.env,
  });
  registerStatusEndpoint(ctx, statusHandler);
  if (options.mcpClient && typeof ctx.plugin === 'function') {
    return ctx.plugin(options.mcpClient, mcpConfig);
  }
  return undefined;
}
