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

test('lịch sử tải lại thì đọc nut còn hiệu lực trong /history rồi vẽ lại thẻ', () => {
  assert.match(HTML, /d\.history\.forEach\(\(m,i\)=>\{if\(m&&m\.nut\)nutThem\(chatA\.id,m\.nut,i\);\}\);/);
  assert.match(HTML, /pendRender\(chatA\.id,pendQ\);[\s\S]*?nutVe\(chatA\.id\);/);
  assert.match(HTML, /if\(dungChat\(\)\)nutVe\(guiCho\?guiCho\.id:chatA\.id\);/);
  // Chữ ký lịch sử phải gồm nut, để nút mới xuất hiện không bị bỏ qua khi lịch sử không đổi
  assert.match(HTML, /const sig=JSON\.stringify\(\[d\.history,d\.nut\|\|null\]\);/);
});

test('thẻ chỉ mất sau khi bấm: kết quả bấm được nhớ trên máy, tải lại không hiện lại nút', () => {
  assert.match(NUT_JS, /localStorage\.setItem\(NUT_KEY,/);
  assert.match(NUT_JS, /if\(n\.ket_qua\)nutLuuBam\(n\.ma,n\.ket_qua\);/);
  assert.match(NUT_JS, /if\(kq&&!n\.ket_qua\)n\.ket_qua=String\(kq\);/);
  assert.match(NUT_JS, /if\(!n\)\{[\s\S]*?ds\.push\(n\);/);
});

test('thẻ có vị trí tin thì đặt ngay sau tin đó, không có thì xuống cuối', () => {
  assert.match(NUT_JS, /querySelector\('\.m\[data-idx="'\+n\.idx\+'"\]'\)/);
  assert.match(NUT_JS, /\(goc\.closest\('\.row'\)\|\|goc\)\.after\(w\)/);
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
