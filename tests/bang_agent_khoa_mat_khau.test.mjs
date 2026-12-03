// Kiểm thử ẩn bảng agent và bộ lọc team khi chưa có mật khẩu chat (index.html: renderCols).
// Kiểm tra tĩnh trên mã nguồn: bảng "Danh sách agent" (tp, gồm bảng Agent/Chức vụ/Trạng thái và các nút lọc team) chỉ được gắn vào trang khi có pass.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const COLS_JS = HTML.slice(HTML.indexOf('function renderCols('), HTML.indexOf('function setMode3d('));

test('bảng agent và bộ lọc team được tạo trong renderCols', () => {
  assert.match(COLS_JS, /const tp=ce\('div','dcard tbl-card'\)/);
  assert.match(COLS_JS, /mk2\('Tất cả',null\);ORGS\.forEach\(o=>mk2\(o\.name,o\.id,o\.c,o\.ct\)\);/);
});

test('bảng agent chỉ được gắn vào trang khi đã có mật khẩu', () => {
  assert.match(COLS_JS, /if\(pass\)c\.appendChild\(tp\);/);
  assert.doesNotMatch(COLS_JS, /(?<!if\(pass\))c\.appendChild\(tp\);/);
});

test('thẻ nhập mật khẩu và phần mô tả vẫn được vẽ khi chưa có mật khẩu', () => {
  assert.match(COLS_JS, /if\(!hienViec\)\{L\.appendChild\(theKhoaViec\(\)\);\}/);
  assert.match(COLS_JS, /const k1=ce\('div','kchip'\)/);
  assert.match(HTML, /msg='Trang công khai chỉ hiện trạng thái agent\. Nhập mật khẩu chat để xem việc/);
});

test('bảng agent được vẽ lại khi nhập, xoá mật khẩu', () => {
  assert.match(HTML, /\$\('pmOk'\)\.onclick=\(\)=>\{const v=\$\('pmIn'\)\.value\.trim\(\);if\(v\)\{setPass\(v\);closePM\(\);\$\('pmIn'\)\.value='';renderCols\(\);loadViec\(\);\}\};/);
  assert.match(HTML, /\$\('passClear'\)\.onclick=\(\)=>\{setPass\(''\);if\(xoaViec\(\)\)renderCols\(\);/);
});
