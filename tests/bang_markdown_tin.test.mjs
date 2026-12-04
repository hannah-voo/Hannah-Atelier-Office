// Kiểm thử bộ dựng bảng markdown trong tin của agent (index.html: tachDongBang, oCell, bangHtml, fmt).
// Chat riêng và khung nhóm đều dùng fmt, nên kiểm tra ở đây áp dụng cho cả hai.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Lấy đúng đoạn mã từ esc đến hết dòng const fmt (không sửa mã trong index.html)
const batDau = HTML.indexOf('const esc=');
const ketThuc = HTML.indexOf('\n', HTML.indexOf('const fmt=')) + 1;
assert.ok(batDau >= 0 && ketThuc > batDau, 'không tìm thấy đoạn dựng bảng trong index.html');
const { fmt, tachDongBang, oCell } = new Function(HTML.slice(batDau, ketThuc) + '\nreturn {fmt, tachDongBang, oCell};')();

test('dấu \\| trong ô không tách cột', () => {
  assert.deepEqual(tachDongBang('| a \\| b | c |'), ['a | b', 'c']);
});

test('| nằm trong `code` không tách cột', () => {
  assert.deepEqual(tachDongBang('| `x|y` | z |'), ['`x|y`', 'z']);
});

test('`code` có \\| bên trong thì \\| thành | và vẫn trong một ô', () => {
  assert.deepEqual(tachDongBang('| `11.2026 \\| MESSENGER` | z |'), ['`11.2026 | MESSENGER`', 'z']);
});

test('ô có in đậm bọc code hiển thị đúng: <b><code>…</code></b>', () => {
  const o = tachDongBang('| **`11.2026 \\| MESSENGER \\| AUTO TARGET`** | x |')[0];
  assert.equal(oCell(o), '<b><code>11.2026 | MESSENGER | AUTO TARGET</code></b>');
});

test('ô có **đậm** và nội dung HTML được escape', () => {
  assert.equal(oCell('**Tên** <i>x</i>'), '<b>Tên</b> &lt;i&gt;x&lt;/i&gt;');
});

test('code trong ô không bị in đậm lại ký tự **', () => {
  assert.equal(oCell('`**x**`'), '<code>**x**</code>');
});

test('bảng: hàng thừa bị cắt, hàng thiếu được đệm theo số cột tiêu đề', () => {
  const html = fmt('| A | B | C |\n| --- | --- | --- |\n| 1 | 2 | 3 | 4 |\n| 5 |');
  const hang = html.match(/<tr>.*?<\/tr>/g);
  assert.equal(hang.length, 3);
  assert.equal((hang[0].match(/<th>/g) || []).length, 3);
  assert.equal((hang[1].match(/<td>/g) || []).length, 3);
  assert.equal((hang[2].match(/<td>/g) || []).length, 3);
  assert.ok(!/>4</.test(html), 'ô thừa còn lại');
});

test('đúng tình huống trong báo lỗi: sáu cột giữ nguyên với tên chiến dịch có \\|', () => {
  const dong = '| **`11.2026 \\| MESSENGER \\| AUTO TARGET`** | Engagement | AUTO TARGET | 148 | 5.414.888đ | 6 khách | 0 k |';
  const bang = '| Chiến dịch | TYPE | RESULTS | Amount | Có nhu cầu | Đã chốt |\n| --- | --- | --- | --- | --- | --- |\n' + dong;
  const html = fmt(bang);
  const hang = html.match(/<tr>.*?<\/tr>/g);
  assert.equal((hang[1].match(/<td>/g) || []).length, 6);
  assert.match(html, /<td><b><code>11\.2026 \| MESSENGER \| AUTO TARGET<\/code><\/b><\/td>/);
  assert.ok(!/<td>MESSENGER/.test(html), 'tên chiến dịch vẫn bị tách');
});

test('dòng không phải bảng vẫn hiển thị như cũ', () => {
  assert.equal(fmt('chào **bạn**'), 'chào <b>bạn</b>');
});
