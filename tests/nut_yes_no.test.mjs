// Kiểm thử nút Yes/No trên Office (index.html: nutThem, nutVe, nutBam).
// Kiểm tra tĩnh trên mã nguồn: /chat trả answer.nut thì có thẻ câu hỏi và hai nút; bấm thì gửi đúng body.nut { ma, chon } tới đúng agent; kết quả đưa vào bằng textContent.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const NUT_JS = HTML.slice(HTML.indexOf('// Nút Yes/No (answer.nut'), HTML.indexOf('// Gõ @ để chọn agent'));

test('khối nút Yes/No nằm trong index.html và có đủ ba hàm', () => {
  assert.ok(NUT_JS.length > 500, 'không thấy khối nút Yes/No');
  assert.match(NUT_JS, /function nutThem\(/);
  assert.match(NUT_JS, /function nutVe\(/);
  assert.match(NUT_JS, /async function nutBam\(/);
});

test('bấm nút gửi đúng body.nut { ma, chon } và gắn agent của thẻ', () => {
  assert.match(NUT_JS, /api\('\/chat',\{agent:n\.agent,nut:\{ma:n\.ma,chon\}\}\)/);
  assert.doesNotMatch(NUT_JS, /api\('\/chat',\{[^}]*message:/);
});

test('/chat trả answer.nut thì được ghi nhận ở cả đường gửi thường và đường xếp hàng', () => {
  assert.match(HTML, /nutThem\(guiCho\?guiCho\.id:chatA\.id,d&&d\.nut\);/);
  assert.match(HTML, /nutThem\(it\.agent,d&&d\.nut\);/);
});

test('lịch sử tải lại thì vẽ lại thẻ nút của agent đang mở', () => {
  assert.match(HTML, /pendRender\(chatA\.id\);\s*nutVe\(chatA\.id\);/);
  assert.match(HTML, /if\(dungChat\(\)\)nutVe\(guiCho\?guiCho\.id:chatA\.id\);/);
});

test('nút dùng lớp có sẵn của Duyệt, và câu hỏi, mô tả, kết quả đều đưa vào bằng textContent', () => {
  assert.match(NUT_JS, /bar\.className='tduyet'|className='tduyet'/);
  assert.match(NUT_JS, /b\.className='tbtn '\+\(l\.chon==='yes'\?'ok':'no'\)/);
  assert.doesNotMatch(NUT_JS, /innerHTML/);
  assert.match(NUT_JS, /tieu\.textContent=n\.cau_hoi/);
  assert.match(NUT_JS, /kq\.textContent=n\.ket_qua/);
});

test('nút đang xử lý bị khoá, và lỗi không cho bấm lại (tránh lập nhóm hai lần)', () => {
  assert.match(NUT_JS, /if\(n\.dang\)return;/);
  assert.match(NUT_JS, /b\.disabled=n\.dang;/);
  assert.match(NUT_JS, /n\.ket_qua='😱 Lỗi: '/);
});

test('thanh ghim không bị đụng tới trong khối nút', () => {
  assert.doesNotMatch(NUT_JS, /ghim|Ghim|pinBar/);
});
