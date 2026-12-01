// Kiểm thử độ tương phản chữ (tuong-phan.js): công thức WCAG, trộn màu bán trong suốt, ngưỡng 4,5:1 cho chữ thường
// và 3:1 cho chữ lớn, và bảng màu chữ/nền của cả chế độ sáng lẫn tối đều đạt ngưỡng.
// Kiểm tra thêm rằng mọi mã màu trong bảng đều có trong index.html, để bảng và giao diện không lệch nhau.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const T = require(fileURLToPath(new URL('../tuong-phan.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('công thức WCAG: đen trên trắng là 21:1, trắng trên trắng là 1:1', () => {
  assert.equal(T.tyLeTuongPhan('#000000', '#ffffff'), 21);
  assert.equal(T.tyLeTuongPhan('#ffffff', '#ffffff'), 1);
});

test('mốc chuẩn: #767676 trên trắng đạt đúng 4,5:1 (ngưỡng nhỏ nhất cho chữ thường)', () => {
  assert.ok(T.tyLeTuongPhan('#767676', '#ffffff') >= 4.5);
  // #777777 kém hơn một chút, không đạt
  assert.ok(T.tyLeTuongPhan('#7a7a7a', '#ffffff') < 4.5);
});

test('màu rgba bán trong suốt được trộn lên nền đặc trước khi tính', () => {
  // Chữ đen 100% trên nền trắng 100%: 21:1. Chữ đen 50% trên trắng sẽ xám, tỉ lệ thấp hơn nhiều.
  const nuaDen = T.tyLeTuongPhan('rgba(0,0,0,0.5)', '#ffffff');
  assert.ok(nuaDen < 8 && nuaDen > 3, 'tỉ lệ ' + nuaDen);
  // Nền bán trong suốt trên trang trắng: trộn trước rồi mới tính
  const nenMo = T.tyLeTuongPhan('#000000', 'rgba(0,0,0,0.2)');
  assert.ok(nenMo < 21);
});

test('parseMau đọc được #rgb, #rrggbb, rgb và rgba; mã sai thì báo lỗi', () => {
  assert.deepEqual(T.parseMau('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(T.parseMau('#1d1747'), { r: 29, g: 23, b: 71, a: 1 });
  assert.deepEqual(T.parseMau('rgba(29, 23, 71, .66)'), { r: 29, g: 23, b: 71, a: 0.66 });
  assert.throws(() => T.parseMau('màu-lạ'));
});

test('ngưỡng: chữ lớn từ 24px (hoặc 18,66px đậm) cần 3:1; chữ thường cần 4,5:1', () => {
  assert.equal(T.nguongChu(16, 400), 4.5);
  assert.equal(T.nguongChu(24, 400), 3);
  assert.equal(T.nguongChu(18.66, 700), 3);
  assert.equal(T.nguongChu(18.66, 400), 4.5);
});

test('kiemTraCap: cặp kém tương phản bị đánh dấu không đạt', () => {
  const ket = T.kiemTraCap([
    { ten: 'tốt', chu: '#1d1747', nen: '#ffffff' },
    { ten: 'kém', chu: '#c4b5ff', nen: '#ffffff' },
  ]);
  assert.equal(ket[0].dat, true);
  assert.equal(ket[1].dat, false);
});

for (const che of ['sang', 'toi']) {
  test(`bảng màu chế độ ${che === 'sang' ? 'sáng' : 'tối'}: mọi cặp chữ/nền đạt ngưỡng`, () => {
    const hong = T.capChoChe(che).map((c) => T.kiemTraCap([c])[0]).filter((r) => !r.dat);
    assert.deepEqual(hong, [], 'cặp không đạt: ' + JSON.stringify(hong));
  });
}

test('mọi mã màu trong bảng đều có trong index.html (bảng và giao diện khớp nhau)', () => {
  const thieu = [];
  for (const che of Object.keys(T.BANG_CHU)) {
    for (const [ten, ma] of Object.entries(T.BANG_CHU[che])) {
      if (!HTML.toLowerCase().includes(ma.toLowerCase())) thieu.push(che + '.' + ten + '=' + ma);
    }
  }
  assert.deepEqual(thieu, []);
});
