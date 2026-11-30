// Service worker: nhận web push và hiện thông báo kiểu "<agent> - Claude finished".
// Worker không gửi nội dung trong push, nên SW tự lấy agent mới nhất từ /inbox và tên từ agents.json.
const WORKER_URL = 'https://hannahatheier.hannahvo-contact.workers.dev';
const AGENTS_URL = 'https://hannah-voo.github.io/Hannah-Atelier-Office/agents.json';
const TIMEOUT_MS = 3000;
const TITLE_MAC_DINH = 'Hannah Atelier';
const BODY = 'Có tin mới từ agent 💬';

// fetch có thời gian chờ ngắn; lỗi hoặc quá hạn thì trả về null.
function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  return fetch(url, { cache: 'no-store', signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(timer));
}

// Agent có tin mới nhất (ms lớn nhất) trong /inbox, hoặc null.
function agentMoiNhat() {
  return fetchJson(WORKER_URL + '/inbox?after=0').then((d) => {
    const items = d && Array.isArray(d.items) ? d.items : [];
    let best = null;
    items.forEach((x) => {
      if (x && x.agent && (!best || (x.ms || 0) > (best.ms || 0))) best = x;
    });
    return best ? best.agent : null;
  });
}

// Tên hiển thị của agent theo id trong agents.json, hoặc null.
function tenAgent(id) {
  if (!id) return Promise.resolve(null);
  return fetchJson(AGENTS_URL).then((d) => {
    const list = d && Array.isArray(d.agents) ? d.agents : [];
    const a = list.find((q) => q && q.id === id);
    return a && a.name ? a.name : null;
  });
}

// Tiêu đề: "<tên> - Claude finished"; không có tên thì dùng mã agent; không có cả hai thì tên app.
function tieuDe(id, ten) {
  const nhan = ten || id;
  return nhan ? nhan + ' - Claude finished' : TITLE_MAC_DINH;
}

self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  e.waitUntil(
    agentMoiNhat()
      .then((id) => tenAgent(id).then((ten) => ({ id, ten })))
      .catch(() => ({ id: null, ten: null }))
      .then(({ id, ten }) => self.registration.showNotification(tieuDe(id, ten), {
        body: BODY,
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: 'atelier-msg',
        renotify: true,
        requireInteraction: true,
        actions: [{ action: 'dong', title: 'Đóng' }]
      }))
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // Nút "Đóng": chỉ đóng thông báo, không mở hay focus cửa sổ.
  if (e.action === 'dong') return;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow(self.registration.scope);
  }));
});
