// Kiểm thử logic cho thanh ghim nhiều tin và khung "Danh sách ghim" (ghim.js): đếm, cắt danh sách, nhãn "+N ghim" và "K ghim".
// Phần DOM (nút, menu, nhảy tới tin) nằm trong index.html, không kiểm thử ở đây. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { sapXepGhim, tachGhim, nhanNutNhieu, nhanThanhGhim, nhanDanhSach, bieuTuong } = require(fileURLToPath(new URL('../ghim.js', import.meta.url)));

const ds3 = [
  { i: 1, k: 'cũ nhất', ts: 100 },
  { i: 7, k: 'mới nhất', ts: 300 },
  { i: 4, k: 'giữa', ts: 200 },
];

test('sapXepGhim: sắp mới nhất đứng đầu, không sửa mảng gốc', () => {
  const goc = ds3.slice();
  assert.deepEqual(sapXepGhim(ds3).map((e) => e.k), ['mới nhất', 'giữa', 'cũ nhất']);
  assert.deepEqual(ds3, goc);
});

test('sapXepGhim: đầu vào rỗng hoặc hỏng trả mảng rỗng', () => {
  assert.deepEqual(sapXepGhim(null), []);
  assert.deepEqual(sapXepGhim(undefined), []);
  assert.deepEqual(sapXepGhim([]), []);
});

test('tachGhim: thanh hiện ghim mới nhất, phần còn lại nằm trong an', () => {
  const t = tachGhim(ds3);
  assert.equal(t.hien.k, 'mới nhất');
  assert.deepEqual(t.an.map((e) => e.k), ['giữa', 'cũ nhất']);
});

test('tachGhim: một ghim thì an rỗng, không ghim thì hien là null', () => {
  const mot = tachGhim([{ i: 2, k: 'một', ts: 1 }]);
  assert.equal(mot.hien.k, 'một');
  assert.deepEqual(mot.an, []);
  assert.deepEqual(tachGhim([]), { hien: null, an: [] });
  assert.deepEqual(tachGhim(null), { hien: null, an: [] });
});

test('tachGhim: số phần tử an luôn bằng tổng trừ 1 khi có ghim', () => {
  for (let n = 1; n <= 6; n++) {
    const ds = Array.from({ length: n }, (_, j) => ({ i: j, k: 'k' + j, ts: j }));
    assert.equal(tachGhim(ds).an.length, n - 1);
  }
});

test('nhanNutNhieu: chỉ hiện từ 2 ghim, N là số ghim không hiện trên thanh', () => {
  assert.equal(nhanNutNhieu(ds3), '+2 ghim');
  assert.equal(nhanNutNhieu([{ i: 0, k: 'a', ts: 1 }, { i: 1, k: 'b', ts: 2 }]), '+1 ghim');
  assert.equal(nhanNutNhieu([{ i: 0, k: 'a', ts: 1 }]), '');
  assert.equal(nhanNutNhieu([]), '');
  assert.equal(nhanNutNhieu(null), '');
});

test('nhanDanhSach: tiêu đề "Danh sách ghim (K)" với K là tổng số ghim', () => {
  assert.equal(nhanDanhSach(ds3), 'Danh sách ghim (3)');
  assert.equal(nhanDanhSach([{ i: 0, k: 'a', ts: 1 }]), 'Danh sách ghim (1)');
  assert.equal(nhanDanhSach([]), 'Danh sách ghim (0)');
  assert.equal(nhanDanhSach(undefined), 'Danh sách ghim (0)');
});

test('bieuTuong: tin có file là 📎, tin thường là 💬, null không lỗi', () => {
  assert.equal(bieuTuong('[đính kèm: bang.xlsx]\nxem giúp'), '📎');
  assert.equal(bieuTuong('Giao việc BQ-12'), '💬');
  assert.equal(bieuTuong(null), '💬');
});

test('nhãn và số đếm khớp nhau sau khi bỏ một ghim', () => {
  const sau = ds3.filter((e) => e.i !== 7);
  assert.equal(nhanDanhSach(sau), 'Danh sách ghim (2)');
  assert.equal(nhanNutNhieu(sau), '+1 ghim');
  assert.equal(tachGhim(sau).hien.k, 'giữa');
});

test('nhanThanhGhim: tiêu đề thanh chỉ thêm số lượng từ 2 ghim trở lên', () => {
  assert.equal(nhanThanhGhim([]), 'Tin nhắn ghim');
  assert.equal(nhanThanhGhim(null), 'Tin nhắn ghim');
  assert.equal(nhanThanhGhim([{ i: 0, k: 'a', ts: 1 }]), 'Tin nhắn ghim');
  assert.equal(nhanThanhGhim([{ i: 0, k: 'a', ts: 1 }, { i: 1, k: 'b', ts: 2 }]), 'Tin nhắn ghim · 2');
  assert.equal(nhanThanhGhim(ds3), 'Tin nhắn ghim · 3');
});
