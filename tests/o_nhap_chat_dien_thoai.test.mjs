// Kiểm thử ô nhập chat trên điện thoại (index.html, khối @media (max-width:640px) có chú thích "Điện thoại (≤640px): khung chat").
// Kiểm tra: ô #chatIn co giãn từ 1 đến 5 dòng rồi cuộn trong ô, không cắt dòng đầu (bo góc vừa phải),
// nền đặc giữ nguyên, nút Gửi không bị đổi trong khối điện thoại, và hàm co giãn đọc chiều cao tối đa từ CSS.
// Đây là kiểm tra tĩnh trên mã nguồn; kiểm tra trên trình duyệt được ghi trong mô tả PR.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function khoiDienThoai() {
  const moc = HTML.indexOf('Điện thoại (≤640px): khung chat');
  assert.ok(moc >= 0, 'không tìm thấy chú thích khối chat trên điện thoại');
  const bat = HTML.indexOf('@media (max-width:640px){', moc);
  assert.ok(bat >= 0, 'không tìm thấy @media (max-width:640px) sau chú thích');
  const dau = bat + '@media (max-width:640px){'.length;
  let sau = 1, i = dau;
  for (; i < HTML.length && sau > 0; i++) {
    if (HTML[i] === '{') sau++;
    else if (HTML[i] === '}') sau--;
  }
  return HTML.slice(dau, i - 1);
}

function cacQuyTac(noiDung) {
  return noiDung
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('}')
    .map((c) => c.trim())
    .filter((c) => c.includes('{'))
    .map((c) => {
      const k = c.indexOf('{');
      return { chon: c.slice(0, k).trim(), khai: c.slice(k + 1).trim() };
    });
}

const KHOI = khoiDienThoai();
const QUY_TAC = cacQuyTac(KHOI);
const QT_INPUT = QUY_TAC.find((q) => q.chon === 'html body #chat #chatIn');

function giaTri(khai, ten) {
  const m = khai.match(new RegExp('(?:^|;)\\s*' + ten + '\\s*:\\s*([^;]+?)\\s*(?:!important)?\\s*(?=;|$)'));
  return m ? m[1].trim() : null;
}

test('ô nhập trên điện thoại có quy tắc riêng trong khối @media (max-width:640px)', () => {
  assert.ok(QT_INPUT, 'thiếu quy tắc html body #chat #chatIn trong khối điện thoại');
});

test('ô nhập tối thiểu 1 dòng (44px) và tối đa 5 dòng (134px = 5×22.4 + 20 padding + 2 viền)', () => {
  assert.equal(giaTri(QT_INPUT.khai, 'min-height'), '44px');
  assert.equal(giaTri(QT_INPUT.khai, 'max-height'), '134px');
  // 16px × 1.4 × 5 = 112px; +20px padding; +2px viền
  assert.equal(16 * 1.4 * 5 + 20 + 2, 134);
  assert.equal(giaTri(QT_INPUT.khai, 'line-height'), '1.4');
  assert.equal(giaTri(QT_INPUT.khai, 'font-size'), '16px');
});

test('ô nhập cuộn bên trong khi vượt 5 dòng và box-sizing tính cả padding', () => {
  assert.equal(giaTri(QT_INPUT.khai, 'overflow-y'), 'auto');
  assert.equal(giaTri(QT_INPUT.khai, 'box-sizing'), 'border-box');
  assert.equal(giaTri(QT_INPUT.khai, 'resize'), 'none');
});

test('bo góc 15px (không dùng 22px hay 999px) để dòng đầu không bị cắt ở góc', () => {
  const r = giaTri(QT_INPUT.khai, 'border-radius');
  assert.equal(r, '15px');
  assert.ok(parseInt(r, 10) < 999);
});

test('ô nhập vẫn đặc, không rgba và không kính mờ trên điện thoại', () => {
  const nen = QUY_TAC.filter((q) => /#chatIn/.test(q.chon) && /background/.test(q.khai));
  assert.ok(nen.length > 0, 'thiếu nền đặc cho ô nhập');
  assert.ok(!/rgba\(/.test(QT_INPUT.khai), 'ô nhập còn rgba');
  assert.match(QT_INPUT.khai, /-webkit-backdrop-filter\s*:\s*none/);
});

test('khối điện thoại không đổi nút Gửi (không có quy tắc nhắm vào button trong #chat form)', () => {
  const chamNut = QUY_TAC.filter((q) => /button/.test(q.chon) && /#chat/.test(q.chon));
  assert.deepEqual(chamNut.map((q) => q.chon), [], 'khối điện thoại không được đổi nút Gửi');
});

test('hàm co giãn đọc chiều cao tối đa từ CSS, không cứng 120px', () => {
  const m = HTML.match(/if\(!resizeQ\)resizeQ=requestAnimationFrame\(\(\)=>\{[^}]*\}\);\}\);/);
  assert.ok(m, 'không tìm thấy hàm co giãn ô nhập');
  assert.match(m[0], /getComputedStyle\(t\)\.maxHeight/);
  assert.doesNotMatch(m[0], /,120\)/);
});
