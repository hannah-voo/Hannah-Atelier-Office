// Kiểm thử lịch theo dõi việc (lich.js): ngày, tuần, lưới tháng và gom việc theo ngày/tổ chức.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const L = require('../lich.js');

test('ngayCuaMoc giữ ngày địa phương của chuỗi ISO có múi giờ', () => {
  assert.equal(L.ngayCuaMoc('2026-11-26T01:10:20+07:00'), '2026-11-26');
  assert.equal(L.ngayCuaMoc('2026-11-14T18:00:00+07:00'), '2026-11-14');
  assert.equal(L.ngayCuaMoc(''), '');
  assert.equal(L.ngayCuaMoc(null), '');
  assert.equal(L.ngayCuaMoc('không phải ngày'), '');
});

test('congNgay qua tháng và năm', () => {
  assert.equal(L.congNgay('2026-11-30', 1), '2026-12-01');
  assert.equal(L.congNgay('2026-12-31', 1), '2027-01-01');
  assert.equal(L.congNgay('2026-03-01', -1), '2026-02-28');
});

test('ngayHomNay tính theo giờ Việt Nam', () => {
  // 17:30 UTC ngày 30/11 là 00:30 ngày 01/12 ở Việt Nam
  assert.equal(L.ngayHomNay(new Date('2026-11-30T17:30:00Z')), '2026-12-01');
  assert.equal(L.ngayHomNay(new Date('2026-11-30T10:00:00Z')), '2026-11-30');
});

test('tuanChua trả về 7 ngày từ thứ Hai đến Chủ nhật', () => {
  // 2026-12-01 là Thứ Ba: tuần từ Thứ Hai 30/11 đến Chủ nhật 06/12
  const w = L.tuanChua('2026-12-01');
  assert.equal(w.length, 7);
  assert.equal(w[0], '2026-11-30');
  assert.equal(w[6], '2026-12-06');
  // Chủ nhật vẫn thuộc tuần kết thúc ở chính nó
  assert.equal(L.tuanChua('2026-12-06')[0], '2026-11-30');
});

test('luoiThang có 42 ô, bắt đầu từ thứ Hai và bao trọn tháng', () => {
  const g = L.luoiThangPhang(2026, 12); // tháng 12/2026 bắt đầu Thứ Ba
  assert.equal(g.length, 42);
  assert.equal(g[0], '2026-11-30');
  assert.ok(g.includes('2026-12-01') && g.includes('2026-12-31'));
  assert.equal(new Date(g[0] + 'T00:00:00Z').getUTCDay(), 1); // Thứ Hai
});

test('gomTheoNgay đặt việc vào ngày hạn và ngày báo xong, đếm theo tổ chức', () => {
  const org = t => t.dept;
  const tasks = [
    { id: 'A', dept: 'bq', status: 'done', deadline: '2026-11-26T18:00:00+07:00', doneAt: '2026-11-26T01:10:20+07:00' },
    { id: 'B', dept: 'bq', status: 'doing', deadline: '2026-11-26T18:00:00+07:00' },
    { id: 'C', dept: 'cmd', status: 'late', deadline: '2026-11-20T18:00:00+07:00' },
    { id: 'D', dept: 'el', status: 'done', doneAt: '2026-11-26T09:00:00+07:00' },
    { id: 'E', dept: 'el', status: 'doing' }, // không có ngày: không vào lịch
  ];
  const g = L.gomTheoNgay(tasks, org);
  assert.deepEqual(Object.keys(g).sort(), ['2026-11-20', '2026-11-26']);
  const d26 = g['2026-11-26'];
  assert.deepEqual(d26.orgs.bq, { due: 2, done: 1 });
  assert.deepEqual(d26.orgs.el, { due: 0, done: 1 });
  assert.equal(d26.items.length, 4);
  assert.ok(d26.items.every(x => ['due', 'done'].includes(x.kind)));
  assert.deepEqual(g['2026-11-20'].orgs.cmd, { due: 1, done: 0 });
});

test('gomTheoNgay bỏ qua việc không phải mảng và dữ liệu thiếu', () => {
  assert.deepEqual(L.gomTheoNgay(null, () => ''), {});
  assert.deepEqual(L.gomTheoNgay([{ id: 'X' }], () => 'bq'), {});
});
