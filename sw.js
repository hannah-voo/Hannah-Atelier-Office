// Service worker: nhận web push và hiện thông báo kiểu "<agent> - Claude finished".
// Worker không gửi nội dung trong push, nên SW tự lấy agent mới nhất từ /inbox và tên từ agents.json.
// Nội dung và tùy chọn thông báo nằm trong thong_bao.js (có test).
importScripts('thong_bao.js');
const { tieuDe, tuyChonThongBao, chonAgentMoiNhat, timTenAgent, docDuLieuPush } = self.ThongBao;

const WORKER_URL = 'https://hannahatheier.hannahvo-contact.workers.dev';
const AGENTS_URL = 'https://hannah-voo.github.io/Hannah-Atelier-Office/agents.json';
const TIMEOUT_MS = 3000;
// Thời gian (ms) thông báo đẩy tự đóng sau khi hiện. Chỉnh ở đây; nằm trong khoảng 10–15 giây.
// Đây chỉ là đóng theo mã của trang: iOS và một số trình duyệt/hệ điều hành có thể tự quyết thời gian hiển thị.
const THOI_GIAN_TU_DONG_DONG_MS = 12000;
// Tag dùng chung của thông báo (khớp với tuyChonThongBao trong thong_bao.js).
const TAG_THONG_BAO = 'atelier-msg';

// fetch có thời gian chờ ngắn; lỗi hoặc quá hạn thì trả về null.
function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  return fetch(url, { cache: 'no-store', signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(timer));
}

// Agent có tin mới nhất trong /inbox, hoặc null.
function agentMoiNhat() {
  return fetchJson(WORKER_URL + '/inbox?after=0').then((d) => chonAgentMoiNhat(d && d.items));
}

// Đóng các thông báo Atelier đang hiện (theo tag). showNotification không trả về đối tượng thông báo nên tìm lại theo tag.
function dongThongBaoAtelier() {
  return self.registration.getNotifications({ tag: TAG_THONG_BAO })
    .then((ds) => ds.forEach((n) => n.close()))
    .catch(() => {});
}

// Tên hiển thị của agent theo id trong agents.json, hoặc null.
function tenAgent(id) {
  if (!id) return Promise.resolve(null);
  return fetchJson(AGENTS_URL).then((d) => timTenAgent(d && d.agents, id));
}

self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// Payload JSON do Worker gửi (agent, chu_de, tra_loi) nếu có; không có thì SW tự lấy agent từ /inbox.
function docPayload(e) {
  try { return e.data ? docDuLieuPush(e.data.json()) : null; } catch (_) { return null; }
}
self.addEventListener('push', (e) => {
  const du = docPayload(e);
  const agent = du ? Promise.resolve(du.agent) : agentMoiNhat();
  e.waitUntil(
    agent
      .then((id) => tenAgent(id).then((ten) => ({ id, ten })))
      .catch(() => ({ id: null, ten: null }))
      .then(({ id, ten }) => self.registration.showNotification(tieuDe(id, ten), tuyChonThongBao(du || {})))
      .then(() => { setTimeout(dongThongBaoAtelier, THOI_GIAN_TU_DONG_DONG_MS); })
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow(self.registration.scope);
  }));
});
