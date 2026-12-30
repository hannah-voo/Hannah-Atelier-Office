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
    { agent: 'a1', status: 'doing', raw: 'IN_PROGRESS' }, // a1: đang làm
    { agent: 'a2', status: 'done', raw: 'COMPLETED' }, // a2: chỉ có việc đã xong
    { agent: 'a3', status: 'late', raw: 'Trễ hạn' }, // a3: trễ hạn vẫn là chưa xong
    { agent: 'a3', status: 'done', raw: 'done' }, // a3 có thêm việc xong, không ảnh hưởng
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 2, ranh: 2 });
});

test('demAgentViec: việc có raw là nhãn hoàn thành (COMPLETED, Xong) dù status khác done vẫn tính là đã xong', () => {
  const tasks = [
    { agent: 'a1', status: 'doing', raw: 'COMPLETED' },
    { agent: 'a2', status: 'doing', raw: ' Hoàn thành ' },
    { agent: 'a3', status: 'doing', raw: 'Xong' },
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
});

test('demAgentViec: việc đã huỷ (Hủy, Cancelled) không tính là việc đang làm, agent chỉ có việc huỷ là rảnh', () => {
  const tasks = [
    { agent: 'a1', status: 'doing', raw: 'Hủy' },
    { agent: 'a2', status: 'late', raw: 'Đã huỷ' },
    { agent: 'a3', status: 'doing', raw: 'CANCELLED' },
    { agent: 'a4', status: 'doing', raw: 'Canceled' },
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
  // Có thêm một việc chưa huỷ, chưa xong thì agent đó mới là đang hoạt động
  assert.deepEqual(L.demAgentViec(agents, [...tasks, { agent: 'a1', status: 'doing', raw: 'IN_PROGRESS' }]), { hoatDong: 1, ranh: 3 });
});

test('demAgentViec: không có việc thì mọi agent đều rảnh; không có agent thì cả hai số bằng 0', () => {
  assert.deepEqual(L.demAgentViec(agents, []), { hoatDong: 0, ranh: 4 });
  assert.deepEqual(L.demAgentViec([], [{ agent: 'a1', status: 'doing' }]), { hoatDong: 0, ranh: 0 });
});

test('demAgentViec: việc không gắn agent hoặc gắn agent không có trong danh sách thì bỏ qua', () => {
  const tasks = [
    { dept: 'bq', status: 'doing' }, // không có mã agent
    { agent: 'khong-co', status: 'doing' }, // agent không có trong danh sách
    { agent: null, status: 'doing' },
    null,
    'chuoi-la',
  ];
  assert.deepEqual(L.demAgentViec(agents, tasks), { hoatDong: 0, ranh: 4 });
});

test('demAgentViec: đầu vào không phải mảng hoặc có phần tử rỗng không làm hỏng việc đếm', () => {
  assert.deepEqual(L.demAgentViec(undefined, undefined), { hoatDong: 0, ranh: 0 });
  assert.deepEqual(L.demAgentViec([null, { id: 'a1' }], [{ agent: 'a1', status: 'doing' }]), { hoatDong: 1, ranh: 0 });
});

test('demAgentViec: hoạt động + rảnh luôn bằng số agent với mọi tổ hợp việc', () => {
  const tasks = [{ agent: 'a2', status: 'doing' }, { agent: 'a4', status: 'done' }];
  const r = L.demAgentViec(agents, tasks);
  assert.equal(r.hoatDong + r.ranh, agents.length);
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
