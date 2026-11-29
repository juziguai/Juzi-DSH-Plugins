import * as mcpClient from '@deepseek-ai/dsh-mcp-client';
import { applyWinHost } from './host.js';

export { APPROVAL_REQUIRED_TOOLS, READ_ONLY_TOOLS, formatWinApproval, isWriteInvocation } from './approval.js';
export { STATUS_PATH } from './status.js';

export const name = 'juzi-win-dsh';
export const inject = ['tools'];

export function apply(ctx, config) {
  return applyWinHost(ctx, config, { mcpClient });
}
