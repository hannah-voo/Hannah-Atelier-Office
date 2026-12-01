// Kiểm thử khối "Tổng quan hôm nay" và lưới nút lọc tổ chức (index.html).
// Kiểm tra tĩnh: tiêu đề lấy số từ dữ liệu (state.agents), mô tả một câu ngắn, tiến độ theo brand,
// lưới nút lọc 2 cột mặc định và 5 cột từ 760px, không dùng 3D. Chạy: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function hamRenderCols() {
  const bat = HTML.indexOf('function renderCols(){');
  assert.ok(bat >= 0, 'không tìm thấy renderCols');
  const het = HTML.indexOf('\nfunction ', bat + 10);
  return HTML.slice(bat, het > 0 ? het : bat + 8000);
}

test('tiêu đề hero: số agent lấy từ dữ liệu, câu cố định', () => {
  const rc = hamRenderCols();
  assert.match(rc, /ce\('h2','dtitle'\)/);
  assert.match(rc, /String\(all\.length\)/);
  assert.match(rc, /agent đã vào ca, sẵn sàng nhận việc/);
  assert.match(rc, /'Tổng quan hôm nay'/);
  assert.doesNotMatch(rc, /Tổng quan văn phòng/);
});

test('dòng mô tả một câu ngắn, số lấy từ dữ liệu', () => {
  const rc = hamRenderCols();
  assert.match(rc, /'Theo dõi '\+all\.length\+' agent của '\+ORGS\.length\+' tổ chức\.'/);
});

test('thanh tiến độ theo từng tổ chức, màu brand, có nhãn đọc được', () => {
  const rc = hamRenderCols();
  assert.match(rc, /ce\('div','brand-prog'\)/);
  assert.match(rc, /ORGS\.forEach\(o=>/);
  assert.match(rc, /row\.style\.setProperty\('--c',o\.c\)/);
  assert.match(rc, /setAttribute\('role','img'\)/);
  assert.match(HTML, /\.bp-fill\{[^}]*background:var\(--c\)/);
});

test('lưới nút lọc: 2 cột mặc định, 5 cột từ 760px, nút cuối lẻ chiếm cả hàng', () => {
  assert.match(HTML, /\.pills\.org-pills\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(HTML, /@media\(min-width:760px\)\{\.pills\.org-pills\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(hamRenderCols(), /ce\('div','pills org-pills'\)/);
});

test('không có 3D trong khối tổng quan', () => {
  const rc = hamRenderCols();
  assert.doesNotMatch(rc, /THREE/);
});

test('không xóa khối lịch trong renderCols', () => {
  const rc = hamRenderCols();
  assert.match(rc, /renderLich\(tasks,orgOf\)/);
});

test('tiêu đề 18px tối đa 2 dòng, chữ mô tả và tên không tràn, có kính mờ cho khối tiến độ', () => {
  assert.match(HTML, /\.dhead \.dtitle\{[^}]*font:800 18px/);
  assert.match(HTML, /\.dhead \.dtitle\{[^}]*-webkit-line-clamp:2/);
  assert.match(HTML, /\.dhead \.dtitle\{[^}]*overflow-wrap:anywhere/);
  assert.match(HTML, /\.bp-name\{[^}]*overflow-wrap:anywhere/);
  assert.match(HTML, /\.brand-prog\{[^}]*-webkit-backdrop-filter:blur/);
});

test('khối tiến độ có nền kính riêng cho chế độ tối', () => {
  assert.match(HTML, /body:not\(\.light\) \.brand-prog\{/);
});

test('nút lọc tổ chức xuống dòng, không cắt tên bằng dấu …', () => {
  const m = HTML.match(/\.pills\.org-pills \.pill-f\{[^}]*\}/);
  assert.ok(m, 'thiếu quy tắc nút lọc');
  assert.match(m[0], /white-space:normal/);
  assert.doesNotMatch(m[0], /text-overflow:ellipsis/);
});
