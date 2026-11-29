const statusEl = document.getElementById('status');
const button = document.getElementById('sync');

function render(state) {
  if (!state) {
    statusEl.textContent = '还没有同步记录，点下面的按钮试一次。';
    statusEl.className = '';
    return;
  }
  const at = state.at ? new Date(state.at).toLocaleString('zh-CN') : '—';
  const exp = state.authExpiresAt ? ` · 有效期至 ${String(state.authExpiresAt).slice(0, 10)}` : '';
  if (state.ok) {
    statusEl.className = 'ok';
    statusEl.textContent = `同步成功：${state.count || 0} 个 Cookie（${at}${exp}）`;
  } else {
    statusEl.className = 'bad';
    statusEl.textContent = `同步失败：${state.error || state.data?.error || state.status || '未知'}（${at}）`;
  }
}

chrome.runtime.sendMessage({ type: 'last' }, state => {
  if (chrome.runtime.lastError) return;
  render(state);
});

button.addEventListener('click', () => {
  button.disabled = true;
  statusEl.className = '';
  statusEl.textContent = '同步中…';
  chrome.runtime.sendMessage({ type: 'sync' }, state => {
    button.disabled = false;
    if (chrome.runtime.lastError) {
      render({ ok: false, error: chrome.runtime.lastError.message });
      return;
    }
    render(state);
  });
});
