// Kiểm thử CSS bảng trong chat trên điện thoại (index.html, khối @media (max-width:640px) có chú thích "Bảng trong chat trên điện thoại").
// Kiểm tra: cột có width cố định 120px (Safari iOS bỏ qua min-width ở ô), khung .tw cuộn ngang, không dùng max-content
// cho bảng (Safari co cột), ô dùng overflow-wrap:break-word (không phải anywhere), và ô có nền đặc.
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

test('khung .tw cuộn ngang và không tràn trang trên điện thoại', () => {
  assert.match(KHOI, /#chat \.m \.tw\{[^}]*overflow-x:auto/);
  assert.match(KHOI, /#chat \.m \.tw\{[^}]*max-width:100%/);
});

test('mỗi ô có width:120px và min-width:120px (cột không co dưới 120px)', () => {
  const q = KHOI.match(/#chat \.m \.tw th,#chat \.m \.tw td\{([^}]*)\}/);
  assert.ok(q, 'thiếu quy tắc cho th và td');
  assert.match(q[1], /width:120px/);
  assert.match(q[1], /min-width:120px/);
});

test('bảng không dùng max-content (Safari co cột khi gặp max-content)', () => {
  assert.ok(!/max-content/.test(KHOI), 'khối bảng còn max-content');
});

test('ô dùng overflow-wrap:break-word, không dùng anywhere (anywhere làm cột co về vài ký tự)', () => {
  assert.ok(!/overflow-wrap\s*:\s*anywhere/.test(KHOI), 'còn overflow-wrap:anywhere');
  assert.match(KHOI, /overflow-wrap:break-word/);
});

test('nền ô tiêu đề là màu đặc (không rgba)', () => {
  const q = KHOI.match(/#chat \.m \.tw th\{([^}]*)\}/);
  assert.ok(q, 'thiếu quy tắc nền cho th');
  assert.ok(!/rgba\(/.test(q[1]), 'nền th còn rgba');
});
