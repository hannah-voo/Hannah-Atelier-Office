// Kiểm tra độ tương phản chữ/nền (WCAG 2.1): chữ nội dung ≥ 4,5:1; chữ nhãn phụ cũng ≥ 4,5:1.
// Các cặp dưới đây là màu thật dùng trong index.html (chữ trên nền sáng, nền kính đã pha với nền trang).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

function luminance(hex) {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const lin = c.map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
export function tySoTuongPhan(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

// [mô tả, chữ, nền]
const CAP_CHU = [
  ['chữ chính trên nền trang sáng', '#1d1747', '#f4f1fb'],
  ['chữ chính trên thẻ trắng', '#1d1747', '#ffffff'],
  ['nhãn phụ (muted) trên thẻ trắng', '#4a4670', '#ffffff'],
  ['nhãn phụ (muted) trên nền trang', '#4a4670', '#f4f1fb'],
  ['nhãn chữ hoa tím (eyebrow, bchart-t)', '#5b3fc0', '#ffffff'],
  ['chỉ số trễ hạn', '#b4234f', '#ffffff'],
  ['chỉ số đang chờ', '#8a5a00', '#ffffff'],
  ['chỉ số sẵn sàng', '#1f7a4f', '#ffffff'],
  ['chữ trong bong bóng agent', '#2b2f45', '#ffffff'],
  ['chữ trong bong bóng Hannah (trắng trên tím)', '#ffffff', '#6a4cff'],
  ['chữ nút gửi trắng trên tím', '#ffffff', '#7a3fd6'],
  ['chữ thanh bên trên nền trắng', '#1d1747', '#fdfcff'],
  ['nhãn thanh bên trên nền trắng', '#4a4670', '#fdfcff'],
];

for (const [mo, fg, bg] of CAP_CHU) {
  test(`tương phản ≥ 4,5:1 — ${mo}`, () => {
    const r = tySoTuongPhan(fg, bg);
    assert.ok(r >= 4.5, `${mo}: ${fg} trên ${bg} chỉ đạt ${r.toFixed(2)}:1`);
  });
}

test('tySoTuongPhan: trắng trên đen là 21:1', () => {
  assert.ok(Math.abs(tySoTuongPhan('#ffffff', '#000000') - 21) < 0.01);
});
