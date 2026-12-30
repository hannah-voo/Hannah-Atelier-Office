// Kiểm thử thẻ "Đang hoạt động" / "Đang rảnh" ở dải thống kê: đếm agent theo việc chưa xong (lich.js: demAgentViec)
// và đường vẽ trong index.html (renderStats chỉ hiện số khi đã nạp xong /viec).
// Dữ liệu dưới đây là mẫu để kiểm thử, có cấu trúc giống /viec, không phải việc thật của văn phòng.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const L = require(fileURLToPath(new URL('../lich.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

const agents = [
  { id: 'a1', name: 'Agent 1' },
  { id: 'a2', name: 'Agent 2' },
  { id: 'a3', name: 'Agent 3' },
  { id: 'a4', name: 'Agent 4' },
];

test('demAgentViec: agent có việc chưa xong là hoạt động, còn lại là rảnh, cộng lại bằng tổng agent', () => {
  const tasks = [
    { owner: 'a1', status: 'doing', raw: 'IN_PROGRESS' }, // a1: đang làm
    { owner: 'a2', status: 'done', raw: 'COMPLETED' }, // a2: chỉ có việc đã xong
    { owner: 'a3', status: 'late', raw: 'Trễ hạn' }, // a3: trễ hạn vẫn là chưa xong
    { owner: 'a3', status: 'done', raw: 'done' }, // a3 có thêm việc xong, không ảnh hưởng
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 2, ranh: 2 });
});

test('demAgentViec: việc có raw là nhãn hoàn thành (COMPLETED, Xong) dù status khác done vẫn tính là đã xong', () => {
  const tasks = [
    { owner: 'a1', status: 'doing', raw: 'COMPLETED' },
    { owner: 'a2', status: 'doing', raw: ' Hoàn thành ' },
    { owner: 'a3', status: 'doing', raw: 'Xong' },
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
});

test('demAgentViec: việc đã huỷ (Hủy, Cancelled) không tính là việc đang làm, agent chỉ có việc huỷ là rảnh', () => {
  const tasks = [
    { owner: 'a1', status: 'doing', raw: 'Hủy' },
    { owner: 'a2', status: 'late', raw: 'Đã huỷ' },
    { owner: 'a3', status: 'doing', raw: 'CANCELLED' },
    { owner: 'a4', status: 'doing', raw: 'Canceled' },
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
  // Có thêm một việc chưa huỷ, chưa xong thì agent đó mới là đang hoạt động
  assert.deepEqual(L.demAgentViec(agents, [...tasks, { owner: 'a1', status: 'doing', raw: 'IN_PROGRESS' }]), { hoatDong: 1, ranh: 3 });
});

test('demAgentViec: không có việc thì mọi agent đều rảnh; không có agent thì cả hai số bằng 0', () => {
  assert.deepEqual(L.demAgentViec(agents, []), { hoatDong: 0, ranh: 4 });
  assert.deepEqual(L.demAgentViec([], [{ owner: 'a1', status: 'doing' }]), { hoatDong: 0, ranh: 0 });
});

test('demAgentViec: việc không gắn agent hoặc gắn agent không có trong danh sách thì bỏ qua', () => {
  const tasks = [
    { dept: 'bq', status: 'doing' }, // không có mã agent
    { owner: 'khong-co', status: 'doing' }, // agent không có trong danh sách
    { owner: null, status: 'doing' },
    null,
    'chuoi-la',
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
});

test('demAgentViec: đầu vào không phải mảng hoặc có phần tử rỗng không làm hỏng việc đếm', () => {
  assert.deepEqual(L.demAgentViec(undefined, undefined), { hoatDong: 0, ranh: 0 });
  assert.deepEqual(L.demAgentViec([null, { id: 'a1' }], [{ owner: 'a1', status: 'doing' }]), { hoatDong: 1, ranh: 0 });
});

test('demAgentViec: hoạt động + rảnh luôn bằng số agent với mọi tổ hợp việc', () => {
  const tasks = [{ owner: 'a2', status: 'doing' }, { owner: 'a4', status: 'done' }];
  const r = L.demAgentViec(agents, tasks);
  assert.equal(r.hoatDong + r.ranh, agents.length);
});

test('demAgentViec: dữ liệu /viec thật (rút gọn, không có bí mật): việc gắn agent qua owner, owner không phải agent bị bỏ qua', () => {
  // Hình dạng một việc trả về từ /viec (worker/live/worker.js): dept, status (doing/late/done), raw (trạng thái gốc), owner = mã agent
  const viec = [
    { dept: 'bq', status: 'doing', raw: 'IN_PROGRESS', id: 'BQ-01', owner: 'bq-10', deadline: null, doneAt: null },
    { dept: 'bq', status: 'late', raw: 'ASSIGNED', id: 'BQ-02', owner: 'bq-10', deadline: '2026-12-01T18:00:00+07:00', doneAt: null },
    { dept: 'bq', status: 'doing', raw: 'WAITING_REPLY', id: 'BQ-03', owner: 'bq-08', deadline: null, doneAt: null },
    { dept: 'mka', status: 'doing', raw: 'WAITING_APPROVAL', id: 'MKA-01', owner: 'mka-18', deadline: null, doneAt: null },
    { dept: 'cmd', status: 'doing', raw: 'IN_PROGRESS', id: 'AT-09', owner: 'hannah', deadline: null, doneAt: null },
    { dept: 'cmd', status: 'doing', raw: 'ASSIGNED', id: 'AT-10', owner: 'content', deadline: null, doneAt: null },
    { dept: 'el', status: 'done', raw: 'COMPLETED', id: 'EL-01', owner: 'el-31', deadline: null, doneAt: '2026-12-10T10:00:00+07:00' },
    { dept: 'bq', status: 'doing', raw: 'IN_PROGRESS', id: 'BQ-04', owner: 'bq-12', deadline: null, doneAt: null },
  ];
  const dsAgent = [
    { id: 'bq-10', name: 'Lyra' }, { id: 'bq-08', name: 'Orion' }, { id: 'mka-18', name: 'Nova' },
    { id: 'bq-12', name: 'Agent 12' }, { id: 'el-31', name: 'Pixie' }, { id: 'bq-09', name: 'Agent 9' },
    { id: 'bq-11', name: 'Agent 11' }, { id: 'mka-16', name: 'Agent 16' },
  ];
  // Đang hoạt động: bq-10, bq-08, mka-18, bq-12. Rảnh: el-31 (chỉ có việc đã xong), bq-09, bq-11, mka-16
  assert.deepEqual(L.demAgentViec(dsAgent, viec), { hoatDong: 4, ranh: 4 });
});

test('index.html: hai thẻ cuối là Đang hoạt động và Đang rảnh, hai thẻ đầu giữ nguyên', () => {
  const dai = HTML.slice(HTML.indexOf('<div class="stats">'), HTML.indexOf('</div>\n  </header>'));
  assert.match(dai, /<b id="sAll">–<\/b><i>Agent<\/i>/);
  assert.match(dai, /<b id="sRd">–<\/b><i>Sẵn sàng<\/i>/);
  assert.match(dai, /<b id="sHd">–<\/b><i>Đang hoạt động<\/i>/);
  assert.match(dai, /<b id="sRa">–<\/b><i>Đang rảnh<\/i>/);
  assert.doesNotMatch(HTML, /Đang chờ<\/i>|Chưa xây<\/i>/);
});

test('index.html: renderStats chỉ hiện số việc khi đã nạp xong /viec (state.viecOk) và có agent; không thì hiện –', () => {
  const bat = HTML.indexOf('function renderStats(){');
  assert.ok(bat >= 0, 'không tìm thấy renderStats');
  const js = HTML.slice(bat, HTML.indexOf('\n}', bat));
  assert.match(js, /const dem=state\.viecOk&&a\.length\?LICH\.demAgentViec\(a,state\.tasks\):null;/);
  assert.match(js, /\$\('sHd'\)\.textContent=dem\?dem\.hoatDong:'–';/);
  assert.match(js, /\$\('sRa'\)\.textContent=dem\?dem\.ranh:'–';/);
});

test('index.html: renderCols vẽ lại dải thống kê khi danh sách việc đổi (nạp, xoá khi bỏ mật khẩu)', () => {
  const bat = HTML.indexOf('function renderCols(){');
  assert.ok(bat >= 0, 'không tìm thấy renderCols');
  const dau = HTML.slice(bat, bat + 200);
  assert.match(dau, /renderStats\(\);/);
});
