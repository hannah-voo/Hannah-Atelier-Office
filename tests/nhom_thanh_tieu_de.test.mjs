// Kiểm thử thanh tiêu đề khung Nhóm (index.html: #grpView header, #grpList header, #grpBack).
// Kiểm tra tĩnh trên mã nguồn: nút trên thanh nhóm giống thanh chat (−, ×), không còn chữ "Đóng";
// mũi tên quay lại chỉ hiện khi có từ hai nhóm; không thêm endpoint nhóm mới.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function headerOf(id) {
  const m = HTML.match(new RegExp(`<div id="${id}"[^>]*>(<header>[\\s\\S]*?<\\/header>)`));
  assert.ok(m, `không tìm thấy header của #${id}`);
  return m[1];
}

test('thanh xem nhóm giống thanh chat: có ⤢ mở rộng, − thu nhỏ và nút chữ "Đóng" theo đúng thứ tự, không có nút xoá', () => {
  const h = headerOf('grpView');
  // Nút Kho lưu trữ (biểu tượng) là nút duy nhất được thêm, đứng trước ⤢; bỏ nó đi thì thanh vẫn đúng như cũ
  assert.match(h, /^<header><button id="grpBack"[^>]*>&lt;<\/button><span id="grpTitle"><\/span><button id="grpKho" type="button" class="khoBtn" title="Kho lưu trữ" aria-label="Kho lưu trữ" aria-expanded="false"><svg[\s\S]*?<\/svg><\/button>/);
  const khongKho = h.replace(/<button id="grpKho"[\s\S]*?<\/svg><\/button>/, '');
  assert.match(khongKho, /<button id="grpZoom" type="button" title="Mở rộng" aria-label="Mở rộng">⤢<\/button><button id="grpMin" type="button" title="Thu nhỏ" aria-label="Thu nhỏ">−<\/button><button id="grpClose" type="button">Đóng<\/button><\/header>/);
  assert.doesNotMatch(h, /grpWipe|Xoá lịch sử/);
  assert.equal((h.match(/<svg/g) || []).length, 1, 'chỉ icon kho là SVG trong thanh');
});

test('nút ⤢ bật/tắt class big của khung nhóm; đóng khung hoặc mở nhóm mới thì thu về kích thước thường', () => {
  const js = HTML.slice(HTML.indexOf("$('grpZoom').onclick="), HTML.indexOf('\n', HTML.indexOf("$('grpZoom').onclick=")));
  assert.match(js, /\$\('grpView'\)\.classList\.toggle\('big'\)/);
  assert.match(HTML, /function grpDongXem\(\)\{[^\n]*\$\('grpView'\)\.classList\.remove\('big'\);/);
});

test('thanh danh sách nhóm dùng nút × dạng biểu tượng thay cho chữ "Đóng"', () => {
  const h = headerOf('grpList');
  assert.match(h, /<button id="grpListClose" type="button" class="gIc" title="Đóng" aria-label="Đóng"><svg/);
  assert.doesNotMatch(h, />Đóng</);
});

test('nút quay lại là dấu < (ký tự <) nằm đầu thanh xem nhóm, mặc định ẩn', () => {
  const h = headerOf('grpView');
  assert.match(h, /<header><button id="grpBack" type="button" class="gIc"[^>]*aria-label="Quay lại danh sách nhóm"[^>]*hidden>&lt;<\/button>/);
  assert.doesNotMatch(h, /←/);
});

test('grpVeNutLui chỉ hiện mũi tên khi có hơn một nhóm, và được gọi khi vẽ danh sách và mở nhóm', () => {
  assert.match(HTML, /function grpVeNutLui\(\)\{const b=\$\('grpBack'\);if\(b\)b\.hidden=!\(GRP\.list&&GRP\.list\.length>1\);\}/);
  assert.match(HTML, /function renderGrpList\(\)\{\s*const box=\$\('grpRows'\);box\.textContent='';grpVeNutLui\(\);/);
  assert.match(HTML, /\$\('grpTitle'\)\.textContent=grpTen\(g\)\|\|ma;grpVeNutLui\(\);/);
});

test('mũi tên quay lại đưa về danh sách nhóm mà không gọi endpoint mới', () => {
  assert.match(HTML, /\$\('grpBack'\)\.onclick=\(\)=>grpVeDanhSach\(\);/);
  const bat = HTML.indexOf('function grpVeDanhSach(){');
  assert.ok(bat >= 0);
  const js = HTML.slice(bat, HTML.indexOf('\n}', bat));
  assert.match(js, /grpDongXem\(\);/);
  assert.match(js, /\$\('grpList'\)\.hidden=false;renderGrpList\(\);/);
  assert.match(js, /if\(pass\)grpTaiDanhSach\(\);/);
});

test('nút − chỉ ẩn khung xem, không đổi danh sách nhóm và không gọi endpoint', () => {
  assert.match(HTML, /\$\('grpMin'\)\.onclick=\(\)=>\{grpDongXem\(\);renderThreads\(\);\};/);
});
