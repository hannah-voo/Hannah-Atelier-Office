// Kiểm thử ô nhập chat trên máy tính (index.html, quy tắc #chat #chatIn ngoài @media điện thoại).
// Kiểm tra: bo góc không quá lớn (không 999px) để dòng đầu không bị khuất ở mép trái khi ô cao 5 dòng,
// padding trái đủ 16px, và ô vẫn tối đa 5 dòng rồi cuộn (max-height 120px của #chat textarea).
// Kiểm tra trên trình duyệt (chụp 1 dòng và 5 dòng, sáng/tối) được ghi trong mô tả PR.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Lấy khai báo của quy tắc có selector đúng là "#chat #chatIn{...}" (không nằm trong @media điện thoại).
function khaiBaoOInput() {
  const m = HTML.match(/#chat #chatIn\{([^}]*)\}/);
  assert.ok(m, 'thiếu quy tắc #chat #chatIn trên máy tính');
  return m[1];
}

function giaTri(khai, ten) {
  const m = khai.match(new RegExp('(?:^|;)\\s*' + ten + '\\s*:\\s*([^;]+?)\\s*(?=;|$)'));
  return m ? m[1].trim() : null;
}

test('bo góc ô nhập trên máy tính không dùng 999px, để dòng đầu không bị khuất khi ô cao', () => {
  const r = giaTri(khaiBaoOInput(), 'border-radius');
  assert.equal(r, '15px');
  assert.ok(parseInt(r, 10) < 999);
});

test('padding trái ô nhập trên máy tính giữ 16px', () => {
  const p = giaTri(khaiBaoOInput(), 'padding');
  assert.equal(p, '9px 16px');
});

test('ô nhập trên máy tính vẫn giới hạn 5 dòng (max-height 120px, line-height 1.4, 14px)', () => {
  assert.match(HTML, /#chat textarea\{[^}]*max-height:120px/);
  assert.match(HTML, /#chat #chatIn,#chat textarea\{[^}]*line-height:1\.4!important/);
  // 14px × 1.4 × 5 + 18px padding + 2px viền = 118px ≤ 120px
  assert.ok(14 * 1.4 * 5 + 18 + 2 <= 120);
});
