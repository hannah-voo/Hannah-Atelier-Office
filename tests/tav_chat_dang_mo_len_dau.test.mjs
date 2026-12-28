// Kiểm thử cột avatar agent (index.html: renderThreads, #heads): agent đang mở chat đưa lên đầu cột,
// các agent còn lại giữ thứ tự cũ. Áp dụng cho cả máy tính và điện thoại vì cùng dùng #heads.
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function bodyOfRenderThreads() {
  const bat = HTML.indexOf('function renderThreads(){');
  assert.ok(bat >= 0, 'không tìm thấy renderThreads');
  return HTML.slice(bat, HTML.indexOf('\nfunction ', bat + 10));
}

test('renderThreads đưa id của chatA lên đầu danh sách, không đổi thứ tự threads', () => {
  const js = bodyOfRenderThreads();
  assert.match(js, /const thuTu=\[\.\.\.new Set\(\[\.\.\.threads,chatA&&chatA\.id\]\.filter\(Boolean\)\)\];/);
  assert.match(js, /if\(chatA&&thuTu\.includes\(chatA\.id\)\)\{thuTu\.splice\(thuTu\.indexOf\(chatA\.id\),1\);thuTu\.unshift\(chatA\.id\);\}/);
  assert.match(js, /thuTu\.forEach\(id=>\{/);
  assert.doesNotMatch(js, /threads\s*=\s*\[|threads\.sort|threads\.unshift|threads\.splice/, 'không được đổi mảng threads đã lưu');
});

test('nút Nhóm vẫn được vẽ trước, rồi mới đến các avatar agent', () => {
  const js = bodyOfRenderThreads();
  assert.ok(js.indexOf('grpVeNutDau(box);') < js.indexOf('const thuTu='));
});

test('cắt 5 avatar trên máy tính vẫn áp dụng sau khi đã đưa agent đang mở lên đầu', () => {
  const js = bodyOfRenderThreads();
  assert.ok(js.indexOf('thuTu.forEach(id=>{') < js.indexOf('const cap='));
  assert.match(js, /allBtns\.slice\(0,cap\)\.forEach\(b=>box\.appendChild\(b\)\);/);
});
