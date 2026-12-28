// Kiểm thử cột avatar agent (index.html: renderThreads, #heads). Thứ tự: (1) agent đang mở chat,
// (2) agent có tin mới chưa đọc, (3) còn lại; mỗi nhóm giữ thứ tự cũ. Áp dụng cho cả máy tính và điện thoại vì cùng dùng #heads.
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

test('renderThreads tách danh sách thành agent đang mở, agent có tin mới và còn lại, rồi ghép theo thứ tự đó', () => {
  const js = bodyOfRenderThreads();
  assert.match(js, /const thuTu0=\[\.\.\.new Set\(\[\.\.\.threads,chatA&&chatA\.id\]\.filter\(Boolean\)\)\];/);
  assert.match(js, /const dangMo=chatA&&thuTu0\.includes\(chatA\.id\)\?\[chatA\.id\]:\[\];/);
  assert.match(js, /const coTinMoi=thuTu0\.filter\(id=>!dangMo\.includes\(id\)&&unread\(id\)>0\);/);
  assert.match(js, /const conLai=thuTu0\.filter\(id=>!dangMo\.includes\(id\)&&!coTinMoi\.includes\(id\)\);/);
  assert.match(js, /const thuTu=\[\.\.\.dangMo,\.\.\.coTinMoi,\.\.\.conLai\];/);
  assert.match(js, /thuTu\.forEach\(id=>\{/);
  assert.doesNotMatch(js, /threads\s*=\s*\[|threads\.sort|threads\.unshift|threads\.splice/, 'không được đổi mảng threads đã lưu');
});

test('nút Nhóm vẫn được vẽ trước, rồi mới đến các avatar agent', () => {
  const js = bodyOfRenderThreads();
  assert.ok(js.indexOf('grpVeNutDau(box);') < js.indexOf('const thuTu0='));
});

test('cắt 5 avatar trên máy tính vẫn áp dụng sau khi đã sắp xếp', () => {
  const js = bodyOfRenderThreads();
  assert.ok(js.indexOf('thuTu.forEach(id=>{') < js.indexOf('const cap='));
  assert.match(js, /allBtns\.slice\(0,cap\)\.forEach\(b=>box\.appendChild\(b\)\);/);
});
