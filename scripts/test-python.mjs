import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function importsMcp(command) {
  const probe = spawnSync(command, ['-c', 'import mcp'], { stdio: 'ignore' });
  return !probe.error && probe.status === 0;
}

function resolvePython() {
  const command = process.env.PYTHON || 'python';
  return importsMcp(command) ? command : null;
}

const python = resolvePython();
if (!python) {
  if (process.env.PYTHON) console.error('[test-python] PYTHON 指向的解释器无法 import mcp。');
  else console.error('[test-python] 未找到已安装 requirements.txt 依赖的 Python 解释器。');
  console.error('  安装：python -m pip install -r plugins/dsh-deepseek-tools/requirements.txt');
  console.error('  或设置 PYTHON 指向已装依赖的解释器。');
  process.exit(1);
}

for (const file of ['test_usage.py', 'test_security.py']) {
  const result = spawnSync(python, [`plugins/dsh-deepseek-tools/${file}`], {
    cwd: root, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
