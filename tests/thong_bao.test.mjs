// Kiểm tra thông báo đẩy: tiêu đề "<agent> - Claude finished", nút "Đóng", requireInteraction (thong_bao.js và sw.js).
// Chỉ đọc file trong repo này, không gọi mạng (fetch được giả lập).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const TB = require(fileURLToPath(new URL('../thong_bao.js', import.meta.url)));
const SRC_TB = readFileSync(fileURLToPath(new URL('../thong_bao.js', import.meta.url)), 'utf8');
const SRC_SW = readFileSync(fileURLToPath(new URL('../sw.js', import.meta.url)), 'utf8');
const AGENTS = JSON.parse(readFileSync(fileURLToPath(new URL('../agents.json', import.meta.url)), 'utf8')).agents;

test('tiêu đề có dạng "<tên> - Claude finished"', () => {
  assert.equal(TB.tieuDe('cmd-01', 'Nova'), 'Nova - Claude finished');
});

test('không có tên thì dùng mã agent; không có cả hai thì dùng tên app', () => {
  assert.equal(TB.tieuDe('cmd-01', null), 'cmd-01 - Claude finished');
  assert.equal(TB.tieuDe(null, null), 'Hannah Atelier');
});

test('tùy chọn: requireInteraction bật và có đúng một nút "Đóng" (action dong)', () => {
  const o = TB.tuyChonThongBao();
  assert.equal(o.requireInteraction, true);
  assert.deepEqual(o.actions, [{ action: 'dong', title: 'Đóng' }]);
  assert.equal(o.tag, 'atelier-msg');
  assert.equal(o.renotify, true);
  assert.equal(o.body, 'Có tin mới từ agent 💬');
});

test('chỉ nút dong được coi là nút Đóng', () => {
  assert.equal(TB.laNutDong('dong'), true);
  assert.equal(TB.laNutDong(''), false);
  assert.equal(TB.laNutDong(undefined), false);
});

test('chọn agent có ms lớn nhất trong /inbox; danh sách rỗng hoặc hỏng thì null', () => {
  const items = [
    { agent: 'el-24', ms: 100 },
    { agent: 'cmd-01', ms: 300 },
    { agent: 'el-25', ms: 200 },
  ];
  assert.equal(TB.chonAgentMoiNhat(items), 'cmd-01');
  assert.equal(TB.chonAgentMoiNhat([]), null);
  assert.equal(TB.chonAgentMoiNhat(undefined), null);
  assert.equal(TB.chonAgentMoiNhat([null, { ms: 5 }]), null);
});

test('tên agent lấy đúng từ agents.json; id lạ thì null', () => {
  assert.equal(TB.timTenAgent(AGENTS, 'cmd-01'), 'Nova');
  assert.equal(TB.timTenAgent(AGENTS, 'khong-co'), null);
  assert.equal(TB.timTenAgent(AGENTS, null), null);
});

// Chạy sw.js thật trong sandbox với self giả lập, fetch giả lập (không gọi mạng).
function chayServiceWorker(fetchJsonData) {
  const listeners = {};
  const shown = [];
  const opened = [];
  const focused = [];
  const self = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: () => Promise.resolve(),
    clients: {
      claim: () => Promise.resolve(),
      matchAll: () => Promise.resolve([{ focus: () => { focused.push(1); return Promise.resolve(); } }]),
      openWindow: (u) => { opened.push(u); return Promise.resolve(); },
    },
    registration: {
      scope: 'https://example.invalid/',
      showNotification: (title, opts) => { shown.push({ title, opts }); return Promise.resolve(); },
    },
  };
  const fetch = (url) => {
    const data = url.includes('/inbox') ? fetchJsonData.inbox : fetchJsonData.agents;
    return Promise.resolve({ ok: data !== undefined, json: () => Promise.resolve(data) });
  };
  const ctx = {
    self, fetch, AbortController, console,
    setTimeout: () => 0, clearTimeout: () => {},
    importScripts: () => vm.runInContext(SRC_TB, ctx),
  };
  vm.createContext(ctx);
  vm.runInContext(SRC_SW, ctx);
  return { listeners, shown, opened, focused };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

test('sw.js thật: push hiện "<agent> - Claude finished" kèm nút Đóng và requireInteraction', async () => {
  const sw = chayServiceWorker({
    inbox: { items: [{ agent: 'cmd-01', ms: 5 }] },
    agents: { agents: AGENTS },
  });
  let waited;
  sw.listeners.push({ waitUntil: (p) => { waited = p; } });
  await waited;
  await flush();
  assert.equal(sw.shown.length, 1);
  assert.equal(sw.shown[0].title, 'Nova - Claude finished');
  assert.equal(sw.shown[0].opts.requireInteraction, true);
  // JSON để so sánh mảng tạo trong sandbox (khác realm) với mảng trong test.
  assert.deepEqual(JSON.parse(JSON.stringify(sw.shown[0].opts.actions)), [{ action: 'dong', title: 'Đóng' }]);
});

test('sw.js thật: inbox và agents.json lỗi thì vẫn hiện tiêu đề mặc định', async () => {
  const sw = chayServiceWorker({ inbox: undefined, agents: undefined });
  let waited;
  sw.listeners.push({ waitUntil: (p) => { waited = p; } });
  await waited;
  assert.equal(sw.shown[0].title, 'Hannah Atelier');
  assert.equal(sw.shown[0].opts.requireInteraction, true);
});

test('sw.js thật: bấm nút Đóng chỉ đóng, không mở hay focus cửa sổ', async () => {
  const sw = chayServiceWorker({ inbox: undefined, agents: undefined });
  let closed = false;
  let waited;
  sw.listeners.notificationclick({
    action: 'dong',
    notification: { close: () => { closed = true; } },
    waitUntil: (p) => { waited = p; },
  });
  assert.equal(closed, true);
  assert.equal(waited, undefined);
  assert.deepEqual(sw.opened, []);
  assert.deepEqual(sw.focused, []);
});

test('sw.js thật: bấm thân thông báo thì focus cửa sổ có sẵn', async () => {
  const sw = chayServiceWorker({ inbox: undefined, agents: undefined });
  let waited;
  sw.listeners.notificationclick({
    action: '',
    notification: { close: () => {} },
    waitUntil: (p) => { waited = p; },
  });
  await waited;
  assert.deepEqual(sw.focused, [1]);
  assert.deepEqual(sw.opened, []);
});
