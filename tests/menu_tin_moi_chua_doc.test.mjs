// Kiểm thử menu +N (danh sách agent khi có hơn 6 cuộc trên máy tính): mỗi dòng có số tin chưa đọc,
// dùng cùng nguồn unread() với huy hiệu trên avatar (index.html: renderThreads), giữ menu đang mở khi vẽ lại,
// và chữ trắng trên nền đỏ của huy hiệu đạt 4,5:1 (tuong-phan.js).
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const T = require(fileURLToPath(new URL('../tuong-phan.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function hamRenderThreads() {
  const bat = HTML.indexOf('function renderThreads(){');
  assert.ok(bat >= 0, 'không tìm thấy renderThreads');
  return HTML.slice(bat, HTML.indexOf('\ndocument.addEventListener(\'click\',e=>{const p=document.querySelector(\'.morePop\')', bat));
}

test('menu +N: mỗi dòng đọc số chưa đọc từ avatar (cùng unread()) và chỉ hiện huy hiệu khi có tin mới', () => {
  const js = hamRenderThreads();
  assert.match(js, /const n=on\?0:unread\(id\);\s*\n\s*b\.dataset\.unr=String\(n\);/);
  assert.match(js, /const n=\+h\.dataset\.unr\|\|0;if\(n>0\)\{/);
  assert.match(js, /i\.className='unr mpUnr';i\.textContent=n>9\?'9\+':String\(n\);/);
});

test('menu +N: thứ tự lấy từ danh sách đã sắp (đang mở, có tin mới, còn lại), không sắp lại', () => {
  const js = hamRenderThreads();
  assert.match(js, /const hid=allBtns\.slice\(cap\);/);
  assert.match(js, /const thuTu=\[\.\.\.dangMo,\.\.\.coTinMoi,\.\.\.conLai\];/);
});

test('menu +N: giữ trạng thái mở khi danh sách vẽ lại (tin mới đến lúc chị đang xem menu)', () => {
  const js = hamRenderThreads();
  const truocXoa = js.indexOf("const dangMoMenu=[...document.querySelectorAll('.morePop')].some(p=>!p.hidden);");
  const xoa = js.indexOf("document.querySelectorAll('.morePop').forEach(x=>x.remove());");
  assert.ok(truocXoa >= 0 && xoa > truocXoa, 'phải đọc trạng thái mở trước khi xoá menu cũ');
  assert.match(js, /pop\.hidden=!dangMoMenu;/);
});

test('menu +N: nền menu là màu đặc trắng ở cả hai chế độ, nên huy hiệu đỏ luôn đặt trên nền trắng', () => {
  assert.match(HTML, /\.morePop\{[^}]*background:#fff;/);
});

test('huy hiệu trong menu: chữ trắng trên #c81e3e đạt ngưỡng chữ thường 4,5:1', () => {
  const css = HTML.match(/\.mpItem \.unr\.mpUnr\{[^}]*\}/);
  assert.ok(css, 'thiếu CSS .mpItem .unr.mpUnr');
  assert.match(css[0], /background:#c81e3e;/);
  assert.match(css[0], /color:#ffffff;/);
  assert.ok(T.tyLeTuongPhan('#ffffff', '#c81e3e') >= T.NGUONG_THUONG);
});
