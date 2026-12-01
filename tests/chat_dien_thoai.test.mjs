// Kiểm thử CSS khung chat trên điện thoại (index.html, khối @media (max-width:640px) có chú thích "Điện thoại (≤640px)").
// Kiểm tra: khung chat, bong bóng agent và người dùng, ô nhập, form đều đặc (không rgba, opacity 1),
// không có kính mờ, và mọi quy tắc có backdrop-filter đều có cả -webkit-backdrop-filter (Safari iOS).
// Đây là kiểm tra tĩnh trên mã nguồn CSS; kiểm tra trên trình duyệt được ghi trong mô tả PR.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Lấy nội dung khối @media (max-width:640px) đi kèm chú thích "Điện thoại (≤640px): khung chat".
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

// Tách quy tắc "selector{khai báo}" trong khối (khối không có @media lồng nhau).
function cacQuyTac(noiDung) {
  return noiDung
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

test('khối điện thoại nằm trong @media (max-width:640px) và có quy tắc', () => {
  assert.ok(QUY_TAC.length > 0);
});

test('khung chat, bong bóng agent và người dùng, ô nhập, form và nút đính kèm đều được đặt nền đặc', () => {
  const chon = QUY_TAC.map((q) => q.chon).join(' | ');
  for (const can of ['#chat,', '#chat .m.b', '#chat .m.u', '#chatIn', '#chat form', 'form .attach']) {
    assert.ok(chon.includes(can), 'thiếu quy tắc cho ' + can);
  }
});

test('không dùng nền trong suốt (rgba) hoặc opacity dưới 1 trong khối điện thoại', () => {
  assert.ok(!/rgba\(/.test(KHOI), 'khối điện thoại còn rgba (nền trong suốt)');
  const mo = KHOI.match(/opacity\s*:\s*(0?\.\d+|0)\b/g) || [];
  assert.deepEqual(mo, [], 'opacity dưới 1: ' + mo.join(', '));
});

test('mọi quy tắc có backdrop-filter đều có -webkit-backdrop-filter:none (Safari iOS)', () => {
  const co = QUY_TAC.filter((q) => /(^|;)\s*backdrop-filter\s*:/.test(q.khai));
  assert.ok(co.length > 0, 'không có quy tắc backdrop-filter nào để kiểm');
  for (const q of co) {
    assert.match(q.khai, /(^|;)\s*backdrop-filter\s*:\s*none\s*!important/, 'thiếu backdrop-filter:none: ' + q.chon);
    assert.match(q.khai, /(^|;)\s*-webkit-backdrop-filter\s*:\s*none\s*!important/, 'thiếu -webkit-backdrop-filter:none: ' + q.chon);
  }
});

test('phần tử con của #chat không còn kính mờ trên điện thoại (#chat *)', () => {
  const q = QUY_TAC.find((x) => x.chon.includes('html body #chat,html body #chat *'));
  assert.ok(q, 'thiếu quy tắc #chat *');
  assert.match(q.khai, /-webkit-backdrop-filter\s*:\s*none/);
});

test('khung chat và form có nền đặc cố định ở cả sáng và tối', () => {
  const sang = QUY_TAC.some((q) => q.chon.includes('body.light #chat') && /background\s*:\s*#fbfaff/.test(q.khai));
  const toi = QUY_TAC.some((q) => q.chon.includes('body:not(.light) #chat') && /background\s*:\s*#0c0828/.test(q.khai));
  assert.ok(sang, 'thiếu nền đặc chế độ sáng');
  assert.ok(toi, 'thiếu nền đặc chế độ tối');
});
