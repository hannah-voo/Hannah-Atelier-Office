// Kiểm thử "Đóng chat = bỏ khỏi danh sách" (index.html: #chatClose và dropThread).
// Kiểm tra tĩnh trên mã nguồn: nút Đóng gọi dropThread với agent đang mở, nút × trên avatar vẫn gọi dropThread như cũ.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function dongChat() {
  const bat = HTML.indexOf("$('chatClose').onclick=");
  assert.ok(bat >= 0, 'không tìm thấy handler của #chatClose');
  const ketThuc = HTML.indexOf('\n', bat);
  return HTML.slice(bat, ketThuc);
}

test('nút Đóng lấy id agent đang mở và gọi dropThread với id đó', () => {
  const js = dongChat();
  assert.match(js, /const cid=chatA&&chatA\.id;/);
  assert.match(js, /if\(cid\)dropThread\(cid\);/);
});

test('nút Đóng vẫn giữ các bước đóng khung chat cũ', () => {
  const js = dongChat();
  assert.match(js, /\$\('chat'\)\.hidden=true;/);
  assert.match(js, /saveChatPos\(\);/);
  assert.match(js, /restoreScroll\(\);/);
});

test('nút × trên avatar vẫn gọi dropThread như cũ', () => {
  assert.match(HTML, /hx\.title='Bỏ khỏi danh sách';hx\.onclick=e=>\{e\.stopPropagation\(\);dropThread\(id\);\};/);
});
