// Kiểm thử mục "Nhóm" trên Office (index.html: grpBtn, #grpList, #grpView).
// Kiểm tra tĩnh trên mã nguồn: nút Nhóm nằm trong dải hội thoại, chỉ gọi hai endpoint đọc nhóm,
// dữ liệu từ máy chủ đưa vào DOM bằng textContent (không innerHTML), và các nút cũ của chat vẫn còn.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const GRP_JS = HTML.slice(HTML.indexOf('/* ---------- Nhóm trao đổi'), HTML.indexOf('</script>', HTML.indexOf('/* ---------- Nhóm trao đổi')));

test('mục Nhóm có trong dải hội thoại (renderThreads gọi grpVeNutDau) và có khung danh sách + khung xem', () => {
  assert.match(HTML, /function renderThreads\(\)\{[\s\S]*?grpVeNutDau\(box\);/);
  assert.match(HTML, /<div id="grpList" hidden[^>]*aria-label="Nhóm trao đổi">/);
  assert.match(HTML, /<div id="grpView" hidden[^>]*aria-label="Lịch sử nhóm">/);
  assert.match(HTML, /<div id="grpList"[^>]*><header><span>Nhóm<\/span>/);
});

test('chỉ gọi hai endpoint đọc nhóm, không gọi endpoint ghi', () => {
  const duong = [...GRP_JS.matchAll(/'(\/nhom[a-z_]*)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(duong)].sort(), ['/nhom_danh_sach', '/nhom_xem']);
  assert.doesNotMatch(GRP_JS, /\/nhom_noi|\/nhom_ghi|method:'PUT'|method:'DELETE'/);
});

test('nội dung từ máy chủ (tên, tin, tóm tắt) chỉ đưa vào bằng textContent', () => {
  assert.doesNotMatch(GRP_JS, /innerHTML/);
  assert.match(GRP_JS, /x\.textContent=m\.noi_dung/);
  assert.match(GRP_JS, /who\.textContent=m\.ten/);
});

test('nhóm đã rã không tự tải lại (xoá bộ hẹn khi trang thái khác mo)', () => {
  assert.match(GRP_JS, /if\(!mo\)\{clearInterval\(grpTimer\);grpTimer=null;\}/);
});

test('nút 🗑, nút −, nút Đóng và ghim của chat vẫn còn', () => {
  assert.match(HTML, /<button id="chatWipe"/);
  assert.match(HTML, /<button id="chatMin"/);
  assert.match(HTML, /<button id="chatClose" type="button">Đóng<\/button>/);
  assert.match(HTML, /<div id="pinBar"/);
});
