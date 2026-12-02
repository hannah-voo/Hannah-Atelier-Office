// Kiểm thử mã nguồn: thanh ghim (#pinBar) và thanh trả lời (#replyBar) hiện/ẩn trên điện thoại không làm tin nhắn cuối bị che.
// Kiểm tra: có hàm doiThanhGiuCuoi chỉ giữ cuối khi màn hình ≤640px, và cả hai chỗ bật/tắt thanh đều đi qua hàm đó.
// Kiểm tra hiển thị thật ở 390px được ghi trong mô tả PR (đo trên trình duyệt, không nằm trong test này).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('có hàm doiThanhGiuCuoi chỉ áp dụng khi màn hình ≤640px', () => {
  const m = HTML.match(/function doiThanhGiuCuoi\(doi\)\{[^\n]*\}/);
  assert.ok(m, 'thiếu hàm doiThanhGiuCuoi');
  assert.match(m[0], /DIEN_THOAI\.matches/);
  assert.match(m[0], /log\.scrollTop=log\.scrollHeight/);
  assert.match(HTML, /const DIEN_THOAI=window\.matchMedia\('\(max-width:640px\)'\)/);
});

test('showReply đi qua doiThanhGiuCuoi', () => {
  assert.match(HTML, /const showReply=\(\)=>doiThanhGiuCuoi\(\(\)=>\{const b=\$\('replyBar'\)/);
});

test('renderGhim bật/tắt #pinBar qua doiThanhGiuCuoi', () => {
  const k = HTML.indexOf('function renderGhim(){');
  assert.ok(k >= 0, 'thiếu renderGhim');
  const than = HTML.slice(k, HTML.indexOf('// Tiêu đề có số lượng', k));
  assert.match(than, /doiThanhGiuCuoi\(\(\)=>\{\s*if\(!cuoi\|\|!chatA\)\{bar\.hidden=true;\}/);
});
