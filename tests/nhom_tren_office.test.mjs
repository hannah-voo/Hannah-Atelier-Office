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

test('chỉ gọi các endpoint nhóm đã biết (đọc, gửi tin, tải file), không gọi endpoint ghi khác', () => {
  const duong = [...GRP_JS.matchAll(/'(\/nhom[a-z_]*)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(duong)].sort(), ['/nhom_danh_sach', '/nhom_file', '/nhom_gui', '/nhom_xem']);
  assert.doesNotMatch(GRP_JS, /\/nhom_noi|\/nhom_ghi|method:'PUT'|method:'DELETE'/);
});

test('ô gửi vào nhóm: POST /nhom_gui gửi {ma, noi_dung} kèm pass, chỉ khi nhóm đang làm', () => {
  assert.match(HTML, /<form id="grpForm" hidden[^>]*>[\s\S]*<textarea id="grpIn"[\s\S]*<button id="grpGuiBtn" type="submit">Gửi<\/button>/);
  assert.match(GRP_JS, /grpApi\(GRP_API\.gui,\{ma,noi_dung:p\.noi,cid:p\.k,\.\.\.\(p\.f\?\{files:grpFileMem\[p\.k\]\}:\{\}\)\}\)/);
  assert.match(GRP_JS, /function grpVeForm\(\)\{[\s\S]*?f\.hidden=!mo;/);
  // Tin gửi không chặn ô nhập: mỗi tin hiện ngay trong khung rồi gửi lần lượt qua chuỗi
  assert.match(GRP_JS, /if\(\(!noi&&!files\.length\)\|\|!grpMo\|\|!pass\|\|!grpNhom\|\|grpNhom\.trang_thai!=='mo'\)return;/);
  assert.doesNotMatch(GRP_JS, /grpDangGui/);
});

test('@ gợi ý agent trong nhóm, lấy từ thành viên nhóm và đưa tên vào bằng textContent', () => {
  assert.match(GRP_JS, /grpAgentsOf\(grpNhom\)\.filter/);
  assert.match(GRP_JS, /b\.textContent=grpNhanAgent\(a\)/);
  assert.match(HTML, /<div id="grpMention" hidden><\/div>|<div id="grpMention" hidden>/);
});

test('nội dung từ máy chủ (tên, tin, tóm tắt) chỉ đưa vào bằng textContent', () => {
  // Chỉ được innerHTML cho icon SVG cố định (GRP_ICON_GALAXY), không cho dữ liệu từ máy chủ
  // Tin của agent đi qua fmt (escape HTML trước rồi mới dựng bảng/đậm/code), giống chat riêng; chỉ đường này được innerHTML
  assert.doesNotMatch(GRP_JS.replace('b.innerHTML=GRP_ICON_GALAXY;', '').replace('w.innerHTML=fmt(noi);', ''), /innerHTML/);
  assert.match(GRP_JS, /grpVeNoi\(x,m\.noi_dung\|\|'',sys\|\|grpLaMinh\(m\)\)/);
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
