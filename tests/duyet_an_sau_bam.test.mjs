// Kiểm thử nút Duyệt / Không duyệt (index.html): bấm là thẻ ẩn ngay và được nhớ trên máy, tải lại trang không hiện lại.
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('có hàm ghi nhớ nút đã bấm (khoá chat và khoá nhóm)', () => {
  assert.match(HTML, /function duyetDaBam\(k\)/);
  assert.match(HTML, /function duyetLuuBam\(k,yes\)/);
  assert.match(HTML, /'chat\|'\+chatA\.id\+'\|'\+idx\+'\|'\+id/);
  assert.match(HTML, /'nhom\|'\+n\.nhom\+'\|'\+n\.ma/);
});

test('đường chat: bấm thì ghi nhớ, bỏ thẻ nút ngay, rồi mới gửi tin', () => {
  const m = HTML.match(/b\.onclick=\(\)=>\{const yes=cls==='ok';([^\n]*?)\}/);
  assert.ok(m, 'không thấy handler bấm Duyệt trong đường chat');
  const s = m[1];
  assert.ok(s.indexOf('duyetLuuBam(dk,yes)') < s.indexOf('bar.remove()'));
  assert.ok(s.indexOf('bar.remove()') < s.indexOf('requestSubmit'));
  assert.match(s, /tduyetKetQua\(d,yes\)/);
});

test('đường chat: lúc vẽ lại, thẻ đã bấm thì không hiện nút', () => {
  assert.match(HTML, /const daBam=dk\?duyetDaBam\(dk\):null;\s*if\(daBam!=null\)tduyetKetQua\(d,daBam\);/);
});

test('đường nhóm: bấm thì ghi nhớ và ẩn thẻ ngay, trước khi gọi máy chủ', () => {
  const m = HTML.match(/async function grpBamNut\(n,chon\)\{([\s\S]*?)\n\}/);
  assert.ok(m, 'không thấy grpBamNut');
  const s = m[1];
  assert.ok(s.indexOf("duyetLuuBam('nhom|'") < s.indexOf('grpVeNutHien()'));
  assert.ok(s.indexOf('grpVeNutHien()') < s.indexOf('nutGuiCid'));
});

test('đường nhóm: thẻ đã bấm không được vẽ lại, trừ khi lần bấm báo lỗi', () => {
  assert.match(HTML, /if\(!n\.ket_qua&&duyetDaBam\('nhom\|'\+n\.nhom\+'\|'\+n\.ma\)!==null\)return;/);
});

test('thẻ Yes/No (nút nut) không bị đụng tới trong thay đổi này', () => {
  assert.match(HTML, /function nutVeThe\(n,w\)/);
  assert.doesNotMatch(HTML.slice(HTML.indexOf('function duyetDaBam'), HTML.indexOf('function tduyetKetQua')), /nutVe|nutBam/);
});
