// Kiểm thử cuộn bảng trong bong bóng chat trên điện thoại (index.html, khối @media (max-width:640px) có chú thích "Bảng trong chat trên điện thoại").
// 1) Bong bóng của agent (flex item trong .row có avatar) có min-width:0, nên không bị bảng đẩy rộng quá khung.
// 2) Có dải mờ gợi ý cuộn (.tw.more) chỉ khi còn phần bảng bị ẩn.
// 3) Vuốt bên trong bảng không kích hoạt vuốt để trả lời.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function khoiBang() {
  const moc = HTML.indexOf('Bảng trong chat trên điện thoại (≤640px)');
  assert.ok(moc >= 0, 'không tìm thấy chú thích khối bảng trên điện thoại');
  const bat = HTML.indexOf('@media (max-width:640px){', moc);
  assert.ok(bat >= 0, 'không tìm thấy @media (max-width:640px) sau chú thích');
  const dau = bat + '@media (max-width:640px){'.length;
  let sau = 1, i = dau;
  for (; i < HTML.length && sau > 0; i++) {
    if (HTML[i] === '{') sau++;
    else if (HTML[i] === '}') sau--;
  }
  return HTML.slice(dau, i - 1);
}

const KHOI = khoiBang();

test('bong bóng agent trong hàng có avatar: min-width:0 (không bị bảng đẩy ra ngoài mép)', () => {
  assert.match(KHOI, /#chat \.row \.m\{min-width:0\}/);
});

test('dải mờ gợi ý cuộn gắn vào khung .tw khi còn phần ẩn, không dùng thuộc tính làm cuộn theo nội dung', () => {
  const q = KHOI.match(/#chat \.m \.tw\.more\{([^}]*)\}/);
  assert.ok(q, 'thiếu quy tắc .tw.more');
  assert.match(q[1], /linear-gradient\(to left/);
  assert.ok(!/attachment\s*:\s*local/.test(q[1]), 'không dùng background-attachment:local (iOS không hỗ trợ đáng tin)');
});

test('hàm markTw bật .more khi scrollWidth lớn hơn khung và tắt khi đã cuộn tới cuối', () => {
  assert.match(HTML, /function markTw\(t\)\{t\.classList\.toggle\('more',t\.scrollWidth-t\.clientWidth-t\.scrollLeft>2\);\}/);
});

test('bong bóng agent được gắn bindTw sau khi render bảng', () => {
  assert.match(HTML, /\}else\{d\.innerHTML=fmt\(text\);bindTw\(d\);\}/);
});

test('vuốt trong .tw không kích hoạt vuốt để trả lời', () => {
  const q = HTML.match(/function attachSwipe\(d,text,mine\)\{[\s\S]*?\n\}/);
  assert.ok(q, 'không tìm thấy attachSwipe');
  assert.match(q[0], /closest\('\.tw'\)\)\{on=false;return;\}/);
});
