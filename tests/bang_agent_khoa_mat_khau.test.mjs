// Kiểm thử ẩn bảng agent, bộ lọc team, team trên quả cầu và số đếm khi chưa có mật khẩu chat (index.html).
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const COLS_JS = HTML.slice(HTML.indexOf('function renderCols('), HTML.indexOf('function setMode3d('));
const AGENT_JS = HTML.slice(HTML.indexOf('const loadAgents=()=>{'), HTML.indexOf('const loadAgents=()=>{') + 1200);

test('bảng agent và bộ lọc team được tạo trong renderCols', () => {
  assert.match(COLS_JS, /const tp=ce\('div','dcard tbl-card'\)/);
  assert.match(COLS_JS, /mk2\('Tất cả',null\);ORGS\.forEach\(o=>mk2\(o\.name,o\.id,o\.c,o\.ct\)\);/);
});

test('bảng agent chỉ được gắn vào trang khi đã có mật khẩu', () => {
  assert.match(COLS_JS, /if\(pass\)c\.appendChild\(tp\);/);
  assert.doesNotMatch(COLS_JS, /(?<!if\(pass\))c\.appendChild\(tp\);/);
});

test('thẻ nhập mật khẩu và phần mô tả vẫn được vẽ khi chưa có mật khẩu', () => {
  assert.match(COLS_JS, /if\(!hienViec\)\{L\.appendChild\(theKhoaViec\(\)\);\}/);
  assert.match(COLS_JS, /const k1=ce\('div','kchip'\)/);
  assert.match(HTML, /msg='Trang công khai chỉ hiện trạng thái agent\. Nhập mật khẩu chat để xem việc/);
});

test('bảng agent được vẽ lại khi nhập, xoá mật khẩu', () => {
  assert.match(HTML, /\$\('pmOk'\)\.onclick=\(\)=>\{const v=\$\('pmIn'\)\.value\.trim\(\);if\(v\)\{setPass\(v\);closePM\(\);\$\('pmIn'\)\.value='';renderCols\(\);loadAgents\(\);loadViec\(\);\}\};/);
  assert.match(HTML, /\$\('passClear'\)\.onclick=\(\)=>\{setPass\(''\);loadAgents\(\);if\(xoaViec\(\)\)renderCols\(\);/);
});

test('trang không còn tải agents.json công khai', () => {
  assert.doesNotMatch(HTML, /fetch\('agents\.json'/);
});

test('loadAgents chỉ gọi Worker /agents_danh_sach khi có mật khẩu', () => {
  assert.match(AGENT_JS, /if\(!pass\)\{if\(xoaAgent\(\)\)veLaiAgent\(\);return;\}/);
  assert.match(AGENT_JS, /fetch\(WORKER_URL\+'\/agents_danh_sach',\{method:'POST'/);
  assert.match(AGENT_JS, /body:JSON\.stringify\(\{pass\}\)/);
});

test('trang bắt đầu ở trạng thái khóa, setPass cập nhật trạng thái khóa, CSS ẩn team, cột Đội ngũ và số đếm', () => {
  assert.match(HTML, /<body class="khoa-agent">/);
  assert.match(HTML, /document\.body\.classList\.toggle\('khoa-agent',!pass\);/);
  assert.match(HTML, /body\.khoa-agent \.chip,body\.khoa-agent \.pin,body\.khoa-agent \.gcard,body\.khoa-agent aside,body\.khoa-agent \.stats,body\.khoa-agent \.kchip,body\.khoa-agent \.hud\.bl,body\.khoa-agent #inG3\{display:none!important\}/);
});
