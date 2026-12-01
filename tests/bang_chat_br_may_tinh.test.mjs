// Kiểm thử hiển thị bảng và <br> trong chat (index.html).
// 1) Hàm fmtInline đổi <br> và <br/> thành xuống dòng thật, không hiện nguyên văn.
// 2) Máy tính (≥641px): bong bóng chứa bảng chiếm hết bề rộng cho phép, khung .tw vẫn cuộn ngang.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function layFmt() {
  const a = HTML.indexOf('const esc=');
  assert.ok(a >= 0, 'không tìm thấy hàm esc');
  const b = HTML.indexOf('\n', HTML.indexOf('const fmt='));
  return new Function(HTML.slice(a, b) + '\nreturn {fmt, fmtInline};')();
}

test('<br> và <br/> trong ô bảng thành xuống dòng, không hiện nguyên văn', () => {
  const { fmt } = layFmt();
  const out = fmt('| Mục | Mô tả |\n|---|---|\n| A | dòng 1<br>dòng 2<br/>dòng 3 |');
  assert.match(out, /<td>dòng 1<br>dòng 2<br>dòng 3<\/td>/);
  assert.ok(!/&lt;br/.test(out), 'còn <br> nguyên văn');
});

test('<br> trong văn bản thường cũng thành xuống dòng (cùng cách với bảng)', () => {
  const { fmtInline } = layFmt();
  assert.equal(fmtInline('a<br>b'), 'a<br>b');
  assert.equal(fmtInline('a<BR />b'), 'a<br>b');
});

test('thẻ HTML khác vẫn bị escape (không mở lỗ XSS qua <br>)', () => {
  const { fmtInline } = layFmt();
  const out = fmtInline('<img src=x onerror=alert(1)>');
  assert.ok(!/<img/.test(out), 'thẻ <img> không được escape');
  assert.match(out, /&lt;img/);
});

test('máy tính: bong bóng có bảng dùng width:100% trong khối min-width:641px', () => {
  const moc = HTML.indexOf('Máy tính: bong bóng chứa bảng');
  assert.ok(moc >= 0, 'thiếu khối CSS máy tính cho bảng');
  const bat = HTML.indexOf('@media (min-width:641px){', moc);
  assert.ok(bat >= 0 && bat - moc < 200, 'thiếu @media (min-width:641px) sau chú thích');
  const khoi = HTML.slice(bat, HTML.indexOf('}\n', bat) + 2);
  assert.match(khoi, /#chat \.m:has\(> \.tw\)\{width:100%;max-width:100%\}/);
});

test('khung .tw máy tính vẫn cuộn ngang (overflow-x:auto)', () => {
  assert.match(HTML, /#chat \.m \.tw\{overflow-x:auto;overscroll-behavior-x:contain/);
});
