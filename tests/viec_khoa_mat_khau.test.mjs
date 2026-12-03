// Kiểm thử khóa dữ liệu việc sau mật khẩu chat (index.html: loadViec, xoaViec, theKhoaViec, renderCols).
// Kiểm tra tĩnh trên mã nguồn: chưa có mật khẩu thì không gọi /viec; /viec được gọi POST kèm { pass }; việc, tiến độ, link sheet chỉ vẽ khi hienViec.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const VIEC_JS = HTML.slice(HTML.indexOf('const xoaViec='), HTML.indexOf('setTimeout(()=>{loadViec();'));
const KHOA_JS = HTML.slice(HTML.indexOf('function theKhoaViec('), HTML.indexOf('function renderCols('));
const COLS_JS = HTML.slice(HTML.indexOf('function renderCols('), HTML.indexOf('const strip=ce('));

test('khối tải việc nằm trong index.html', () => {
  assert.ok(VIEC_JS.length > 300, 'không thấy khối tải việc');
  assert.match(VIEC_JS, /const loadViec=\(\)=>\{if\(viecBusy\)return;if\(!pass\)\{/);
});

test('chưa có mật khẩu thì loadViec không gọi Worker', () => {
  const head = VIEC_JS.slice(0, VIEC_JS.indexOf("viecBusy=true;"));
  assert.match(head, /if\(!pass\)\{if\(xoaViec\(\)\)renderCols\(\);return;\}/);
  assert.doesNotMatch(head, /fetch\(/);
});

test('/viec được gọi POST kèm { pass }, không gửi việc qua GET trơn', () => {
  assert.match(VIEC_JS, /fetch\(WORKER_URL\+'\/viec',\{method:'POST',headers:\{'Content-Type':'application\/json'\},body:JSON\.stringify\(\{pass\}\)/);
  assert.doesNotMatch(VIEC_JS, /fetch\(WORKER_URL\+'\/viec',\{cache:'no-store'\}\)/);
});

test('Worker từ chối mật khẩu (401/403) thì xoá dữ liệu việc và báo sai mật khẩu', () => {
  assert.match(VIEC_JS, /r\.status===401\|\|r\.status===403/);
  assert.match(VIEC_JS, /catch\(e=>\{if\(e&&e\.sai\)\{xoaViec\(\);state\.viecSai=true;\}/);
});

test('xoaViec xoá tasks, tiến độ và link sheet khỏi bộ nhớ trang', () => {
  assert.match(VIEC_JS, /state\.tasks=\[\];state\.syncPending=\{\};state\.sheets=\{\};/);
});

test('thẻ khoá không có việc, tiến độ hay link sheet', () => {
  assert.doesNotMatch(KHOA_JS, /tasks|sheets|syncPending|Mở sheet/);
  assert.match(KHOA_JS, /Nhập mật khẩu chat để xem việc/);
});

test('renderCols chỉ vẽ tiến độ, dải văn phòng, bảng việc, vòng tròn và lịch khi đã có dữ liệu', () => {
  assert.match(COLS_JS, /const hienViec=!!pass&&!!state\.viecOk;/);
  assert.match(COLS_JS, /if\(!hienViec\)\{L\.appendChild\(theKhoaViec\(\)\);\}/);
  assert.match(HTML, /if\(hienViec\)\(org\?\[org\]:ORGS\)\.forEach\(o=>\{/);
  assert.match(HTML, /if\(hienViec\)hero\.appendChild\(strip\);/);
  assert.match(HTML, /if\(org&&hienViec\)\{/);
  assert.match(HTML, /if\(hienViec\)\{\s*c\.appendChild\(rings\);\s*c\.appendChild\(renderLich\(tasks,orgOf\)\);\s*\}/);
});

test('xoá mật khẩu trong Cài đặt thì xoá dữ liệu việc đang giữ', () => {
  assert.match(HTML, /\$\('passClear'\)\.onclick=\(\)=>\{setPass\(''\);loadAgents\(\);if\(xoaViec\(\)\)renderCols\(\);/);
});

test('nhập mật khẩu xong thì vẽ lại và tải việc ngay', () => {
  assert.match(HTML, /\$\('pmOk'\)\.onclick=\(\)=>\{const v=\$\('pmIn'\)\.value\.trim\(\);if\(v\)\{setPass\(v\);closePM\(\);\$\('pmIn'\)\.value='';renderCols\(\);loadAgents\(\);loadViec\(\);\}\};/);
});
