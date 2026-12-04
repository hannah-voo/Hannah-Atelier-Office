// Kiểm thử khung Nhóm phóng to khớp khung chat riêng và khối "Thông tin nhóm" gập/mở (index.html: #grpView.big, #grpInfoBtn, #grpSum).
// Kiểm tra tĩnh trên mã nguồn: khung nhóm phóng to chiếm đúng vùng #chat.big nên không lộ chat phía sau;
// phần thông tin mặc định ẩn, bấm nút thì mở, bấm lại thì đóng, trạng thái giữ trong phiên.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function rule(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = HTML.match(new RegExp(`(?:^|\\n)${esc}\\{([^}]*)\\}`));
  assert.ok(m, `không tìm thấy quy tắc ${selector}`);
  return m[1];
}

test('khung nhóm phóng to (#grpView.big) có cùng vị trí và kích thước với khung chat phóng to (#chat.big)', () => {
  const chat = rule('#chat.big');
  const grp = rule('#grpView.big');
  for (const decl of ['left:16px', 'right:auto', 'bottom:20px', 'width:calc(100vw - 130px)', 'height:calc(100vh - 40px)']) {
    assert.ok(chat.includes(decl), `#chat.big thiếu ${decl}`);
    assert.ok(grp.includes(decl), `#grpView.big thiếu ${decl}`);
  }
  assert.doesNotMatch(grp, /right:16px/);
});

test('khung nhóm phóng to không còn lệch phải (không có right:16px), nên không lộ mép chat riêng bên trái', () => {
  assert.doesNotMatch(HTML, /#grpView\.big\{right:16px/);
});

test('khối thông tin nhóm mặc định ẩn: #grpSum có thuộc tính hidden trong markup', () => {
  assert.match(HTML, /<div id="grpSum" hidden><\/div>/);
  assert.match(HTML, /#grpSum\[hidden\]\{display:none\}/);
});

test('có nút "Thông tin nhóm ▾" mở/đóng, aria-expanded khởi đầu là false và trỏ tới #grpSum', () => {
  assert.match(HTML, /<button id="grpInfoBtn" class="grpInfoBtn" type="button" aria-expanded="false" aria-controls="grpSum">Thông tin nhóm <span class="gChev" aria-hidden="true">▾<\/span><\/button><div id="grpSum" hidden><\/div>/);
});

test('bấm nút đổi trạng thái mở/đóng và đồng bộ hidden + aria-expanded của #grpSum', () => {
  assert.match(HTML, /let grpInfoMo=false;/);
  assert.match(HTML, /function grpVeInfo\(\)\{const b=\$\('grpInfoBtn'\),s=\$\('grpSum'\);if\(!b\|\|!s\)return;s\.hidden=!grpInfoMo;b\.setAttribute\('aria-expanded',String\(grpInfoMo\)\);\}/);
  assert.match(HTML, /\$\('grpInfoBtn'\)\.onclick=\(\)=>\{grpInfoMo=!grpInfoMo;grpVeInfo\(\);\};/);
});

test('trạng thái mở/đóng là biến trong phiên, không ghi vào localStorage', () => {
  const bat = HTML.indexOf('let grpInfoMo=false;');
  const js = HTML.slice(bat, HTML.indexOf("$('grpInfoBtn').onclick", bat) + 200);
  assert.doesNotMatch(js, /localStorage/);
});

test('mũi tên xoay khi mở; nút có kiểu cho chế độ sáng', () => {
  assert.match(HTML, /\.grpInfoBtn\[aria-expanded="true"\] \.gChev\{transform:rotate\(180deg\)\}/);
  assert.match(HTML, /body\.light \.grpInfoBtn\{/);
});

test('nút thông tin không nằm trong thanh tiêu đề và không đổi các nút trên thanh', () => {
  const m = HTML.match(/<div id="grpView"[^>]*>(<header>[\s\S]*?<\/header>)/);
  assert.ok(m);
  assert.doesNotMatch(m[1], /grpInfoBtn/);
});
