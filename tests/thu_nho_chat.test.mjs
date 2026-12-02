// Kiểm thử "Thu nhỏ chat" (index.html: #chatMin, handler của nút −).
// Kiểm tra tĩnh trên mã nguồn: nút − nằm trên header khung chat, ẩn khung chat, KHÔNG gọi dropThread (avatar còn trên dải),
// và nút Đóng vẫn gọi dropThread như cũ.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function handler(id) {
  const bat = HTML.indexOf(`$('${id}').onclick=`);
  assert.ok(bat >= 0, `không tìm thấy handler của #${id}`);
  const ketThuc = HTML.indexOf('\n', bat);
  return HTML.slice(bat, ketThuc);
}

test('nút − có id chatMin, title và aria-label "Thu nhỏ", nằm trong header khung chat', () => {
  const nut = HTML.match(/<button id="chatMin"[^>]*>−<\/button>/);
  assert.ok(nut, 'không tìm thấy nút #chatMin');
  assert.match(nut[0], /title="Thu nhỏ"/);
  assert.match(nut[0], /aria-label="Thu nhỏ"/);
  const header = HTML.match(/<header>(?:(?!<\/header>)[\s\S])*?id="chatTitle"[\s\S]*?<\/header>/);
  assert.ok(header && header[0].includes('id="chatMin"'), '#chatMin phải nằm trong <header> của #chat');
});

test('nút − ẩn khung chat và dừng poll như nút Đóng', () => {
  const js = handler('chatMin');
  assert.match(js, /\$\('chat'\)\.hidden=true;/);
  assert.match(js, /clearInterval\(chatTimer\);clearInterval\(threadTimer\);/);
  assert.match(js, /saveChatPos\(\);/);
});

test('nút − không xoá agent khỏi dải: không gọi dropThread', () => {
  const js = handler('chatMin');
  assert.doesNotMatch(js, /dropThread/);
  assert.match(js, /renderThreads\(\);/);
});

test('nút − bỏ trạng thái chat đang mở để bấm avatar mở lại đúng agent', () => {
  const js = handler('chatMin');
  assert.match(js, /chatA=null;/);
});

test('nút Đóng vẫn gọi dropThread như cũ', () => {
  const js = handler('chatClose');
  assert.match(js, /const cid=chatA&&chatA\.id;/);
  assert.match(js, /if\(cid\)dropThread\(cid\);/);
});
