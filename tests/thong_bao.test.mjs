// Kiểm tra thông báo đẩy: tiêu đề "<agent> - Claude finished", requireInteraction, không có nút hành động, tự đóng sau 12 giây (thong_bao.js và sw.js).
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
// Danh sách agent không còn nằm trong repo (lấy từ Worker sau mật khẩu), nên test dùng vài mẫu cố định.
const AGENTS = [{ id: 'cmd-01', name: 'Nova' }, { id: 'bq-10', name: 'Sol' }];

test('tiêu đề có dạng "<tên> - Claude finished"', () => {
  assert.equal(TB.tieuDe('cmd-01', 'Nova'), 'Nova - Claude finished');
});

test('không có tên thì dùng mã agent; không có cả hai thì dùng tên app', () => {
  assert.equal(TB.tieuDe('cmd-01', null), 'cmd-01 - Claude finished');
  assert.equal(TB.tieuDe(null, null), 'Hannah Atelier');
});

test('tùy chọn: requireInteraction bật, có icon, không có nút hành động', () => {
  const o = TB.tuyChonThongBao();
  assert.equal(o.requireInteraction, true);
  assert.equal(o.actions, undefined);
  assert.equal(o.icon, 'icon-192.png');
  assert.equal(o.tag, 'atelier-msg');
  assert.equal(o.renotify, true);
  assert.equal(o.body, 'Có tin mới từ agent 💬');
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

test('tên agent tra đúng trong danh sách truyền vào; id lạ thì null', () => {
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
    // Hẹn giờ 12 giây được chạy ngay để sự kiện push kết thúc; các hẹn giờ khác (fetch) không chạy.
    setTimeout: (fn, ms) => { if (ms === 12000) fn(); return 0; }, clearTimeout: () => {},
    importScripts: () => vm.runInContext(SRC_TB, ctx),
  };
  vm.createContext(ctx);
  vm.runInContext(SRC_SW, ctx);
  return { listeners, shown, opened, focused };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function chayPush(sw, data) {
  let waited;
  sw.listeners.push({ data: data === undefined ? undefined : { json: () => data }, waitUntil: (p) => { waited = p; } });
  return waited;
}

test('sw.js thật: push có ten trong payload thì hiện "<ten> - Claude finished", requireInteraction, không có nút hành động', async () => {
  const sw = chayServiceWorker({ inbox: undefined, agents: undefined });
  await chayPush(sw, { agent: 'cmd-01', ten: 'Nova', chu_de: '', tra_loi: '' });
  await flush();
  assert.equal(sw.shown.length, 1);
  assert.equal(sw.shown[0].title, 'Nova - Claude finished');
  assert.equal(sw.shown[0].opts.requireInteraction, true);
  // JSON để so sánh mảng tạo trong sandbox (khác realm) với mảng trong test.
  assert.equal(sw.shown[0].opts.actions, undefined);
});

test('sw.js thật: push không có ten (không có payload) thì hiện tiêu đề mặc định, không gọi mạng', async () => {
  const sw = chayServiceWorker({ inbox: { items: [{ agent: 'cmd-01', ms: 5 }] }, agents: { agents: AGENTS } });
  await chayPush(sw, undefined);
  await flush();
  assert.equal(sw.shown[0].title, 'Hannah Atelier');
  assert.equal(sw.shown[0].opts.requireInteraction, true);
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

test('sw.js thật: sau khi hiện, giữ 12 giây rồi chỉ đóng thông báo của lần push đó (không đóng thông báo khác cùng tag)', async () => {
  const hen = [];
  const dong = [];
  const listeners = {};
  let daHien = null;
  const self = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([]), openWindow: () => Promise.resolve() },
    registration: {
      scope: 'https://example.invalid/',
      showNotification: (title, opts) => { daHien = opts; return Promise.resolve(); },
      getNotifications: (filtre) => Promise.resolve([
        { tag: filtre.tag, data: { ma: 'lan-khac' }, close: () => dong.push('lan-khac') },
        { tag: filtre.tag, data: daHien.data, close: () => dong.push('lan-nay') },
      ]),
    },
  };
  const ctx = {
    self, AbortController, console,
    fetch: () => Promise.resolve({ ok: false, json: () => Promise.resolve(null) }),
    setTimeout: (fn, ms) => { hen.push({ fn, ms }); return 0; }, clearTimeout: () => {},
    importScripts: () => vm.runInContext(SRC_TB, ctx),
  };
  vm.createContext(ctx);
  vm.runInContext(SRC_SW, ctx);
  let waited;
  listeners.push({ data: undefined, waitUntil: (p) => { waited = p; } });
  await flush();
  assert.ok(daHien, 'đã hiện thông báo');
  const dongHen = hen.filter((h) => h.ms === 12000);
  assert.equal(dongHen.length, 1);
  assert.equal(dong.length, 0, 'chưa đóng trước khi hết 12 giây');
  dongHen[0].fn();
  await waited;
  assert.deepEqual(dong, ['lan-nay']);
});
