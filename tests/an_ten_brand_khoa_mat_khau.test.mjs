// Kiểm thử ẩn tên brand/tổ chức khi chưa có mật khẩu chat (index.html: CSS body.khoa-agent và setPass).
// Kiểm tra tĩnh trên mã nguồn: nhãn trên quả cầu (#lab), dải lọc tổ chức (#subbar), nút quay lại (#back), thẻ agent (#card) và khung danh sách/tổ chức (#cols) phải bị ẩn khi body có class khoa-agent.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const CSS_KHOA = HTML.slice(HTML.indexOf('body.khoa-agent .chip'), HTML.indexOf('.tag{position:absolute'));
const SETPASS = HTML.slice(HTML.indexOf('function setPass('), HTML.indexOf("$('passClear').onclick"));

test('CSS ẩn nhãn tổ chức, dải lọc, nút quay lại, thẻ agent và khung danh sách khi chưa có mật khẩu', () => {
  assert.match(CSS_KHOA, /body\.khoa-agent #lab,body\.khoa-agent #subbar,body\.khoa-agent #back,body\.khoa-agent #card,body\.khoa-agent #cols\{display:none!important\}/);
});

test('setPass đưa giao diện về quả cầu toàn cảnh khi xoá mật khẩu', () => {
  assert.match(SETPASS, /document\.body\.classList\.toggle\('khoa-agent',!pass\);/);
  assert.match(SETPASS, /if\(!pass\)\{if\(\$\('stage'\)\.hidden\)setMode3d\(true\);if\(state\.org\)zoomAll\(\);\}/);
});

test('ẩn tên brand trên đầu trang khi chưa có mật khẩu', () => {
  assert.match(HTML, /body\.khoa-agent header h1\{display:none!important\}/);
});

test('thẻ nhập mật khẩu nằm ngoài #cols và hiện khi chưa có mật khẩu', () => {
  assert.match(HTML, /<div class="card" id="khoaCard"><\/div>/);
  assert.match(HTML, /#khoaCard\{display:none\}\s*body\.khoa-agent #khoaCard\{display:block\}/);
  assert.match(HTML, /setPass\(pass\);\s*renderKhoaCard\(\);/);
});

test('nút Nhập mật khẩu trong thẻ mở hộp nhập mật khẩu', () => {
  const fn = HTML.slice(HTML.indexOf('function renderKhoaCard('), HTML.indexOf('function renderCols('));
  assert.match(fn, /\$\('khoaCard'\)/);
  assert.match(fn, /ce\('button',null,'Nhập mật khẩu'\)/);
  assert.match(fn, /b\.onclick=\(\)=>\{\$\('pmIn'\)\.value='';\$\('passModal'\)\.hidden=false;\};/);
});
