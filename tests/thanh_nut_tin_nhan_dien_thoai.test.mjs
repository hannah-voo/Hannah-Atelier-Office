// Kiểm thử mã nguồn: thanh nút của tin nhắn (Sao chép, Trả lời, Ghim) trên điện thoại không đè lên bong bóng tin cuối.
// Kiểm tra: lúc chạm mở thanh nút, việc đổi lớp .tb đi qua doiThanhGiuCuoi (khung cuộn xuống cuối khi đang ở cuối),
// và khối điện thoại vẫn chừa 40px dưới tin đang mở thanh nút.
// Kiểm tra hiển thị thật ở 390px (sáng, tối) và trên máy tính được ghi trong mô tả PR (đo trên trình duyệt, không nằm trong test này).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('chạm mở thanh nút đi qua doiThanhGiuCuoi', () => {
  const k = HTML.indexOf("d.addEventListener('click',e=>{if(e.target.closest('.mtb'))return;");
  assert.ok(k >= 0, 'thiếu trình nghe chạm mở thanh nút');
  const dong = HTML.slice(k, HTML.indexOf('\n', k));
  assert.match(dong, /if\(CHAT_TOUCH\)\{doiThanhGiuCuoi\(\(\)=>\{/);
  assert.match(dong, /classList\.add\('tb'\)/);
});

test('doiThanhGiuCuoi chỉ cuộn khi màn hình ≤640px và khung đang ở cuối', () => {
  const m = HTML.match(/function doiThanhGiuCuoi\(doi\)\{[^\n]*\}/);
  assert.ok(m, 'thiếu hàm doiThanhGiuCuoi');
  assert.match(m[0], /oCuoi&&DIEN_THOAI\.matches/);
});

test('tin đang mở thanh nút trên điện thoại chừa 40px dưới bong bóng', () => {
  const m = HTML.match(/#chat \.m\.tb,#chat \.m:has\(\.gmenu:not\(\[hidden\]\)\)\{margin-bottom:40px\}/);
  assert.ok(m, 'thiếu khoảng trống 40px cho tin có thanh nút');
});
