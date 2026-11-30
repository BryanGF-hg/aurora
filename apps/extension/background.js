// Aurora Quick Capture — background service worker (MV3)
// Phase 6 stub: no sync server yet, so capture works by handing the
// current tab to the Aurora web app's share-target URL. When the
// self-hosted sync server lands, this is where we'll POST directly.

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

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'aurora-save',
    title: 'Save to Aurora',
    contexts: ['page', 'link'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'aurora-save') return;
  const base = await getAppUrl();
  const target = info.linkUrl || tab?.url || '';
  await chrome.tabs.create({ url: captureUrl(base, { title: tab?.title, url: target }) });
});
