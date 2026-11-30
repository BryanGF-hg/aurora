// Aurora Quick Capture — popup logic
const DEFAULT_APP_URL = 'http://localhost:5173';

async function getAppUrl() {
  const { appUrl } = await chrome.storage.sync.get('appUrl');
  return appUrl || DEFAULT_APP_URL;
}

function captureUrl(base, { title, url }) {
  const u = new URL(base);
  if (title) u.searchParams.set('title', title);
  if (url) u.searchParams.set('url', url);
  u.searchParams.set('action', 'capture');
  return u.toString();
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  document.getElementById('title').value = tab?.title || '';
  document.getElementById('url').value = tab?.url || '';

  const appUrl = await getAppUrl();
  document.getElementById('appUrl').textContent = appUrl;

  document.getElementById('save').addEventListener('click', async () => {
    const title = document.getElementById('title').value;
    const url = document.getElementById('url').value;
    const base = await getAppUrl();
    await chrome.tabs.create({ url: captureUrl(base, { title, url }) });
    window.close();
  });

  document.getElementById('change').addEventListener('click', async () => {
    const next = prompt('Aurora app URL', await getAppUrl());
    if (next) {
      await chrome.storage.sync.set({ appUrl: next.replace(/\/$/, '') });
      document.getElementById('appUrl').textContent = next;
    }
  });
}

init();
