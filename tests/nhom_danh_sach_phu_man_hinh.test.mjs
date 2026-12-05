// Kiểm thử danh sách Nhóm (mở từ nút Nhóm) phủ kín màn hình trên điện thoại như khung chat riêng (index.html: #grpList).
// Kiểm tra tĩnh trên mã nguồn: điện thoại (≤640px) #grpList có top/left/right/bottom 0, cao 100dvh, không bo góc, nền pastel theo sáng/tối,
// và khóa cuộn nền khi danh sách đang mở. Máy tính không đổi.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function phoneBlock() {
  const a = HTML.indexOf('/* Điện thoại: khung nhóm phủ kín màn hình như khung chat riêng');
  assert.ok(a >= 0, 'thiếu khối điện thoại của khung nhóm');
  const b = HTML.indexOf('\n}\n', a);
  assert.ok(b > a, 'không thấy kết thúc khối điện thoại');
  return HTML.slice(a, b);
}

test('điện thoại: #grpList phủ kín màn hình (top/left/right/bottom 0, 100dvh), không bo góc, z-index như chat', () => {
  const block = phoneBlock();
  const m = block.match(/#grpList\{([^}]*)\}/);
  assert.ok(m, 'thiếu quy tắc #grpList trên điện thoại');
  for (const d of ['top:0!important', 'left:0!important', 'right:0!important', 'bottom:0!important', 'height:100dvh!important', 'border-radius:0!important', 'border-width:0!important', 'z-index:60!important']) {
    assert.ok(m[1].includes(d), `#grpList thiếu ${d}`);
  }
});

test('điện thoại: nền #grpList theo sáng/tối bằng cùng gradient pastel của khung nhóm', () => {
  assert.match(HTML, /html body\.light #grpList\{background:linear-gradient\(160deg,#ece5ff 0%,#f4e8ff 45%,#ffdcef 100%\)!important;/);
  assert.match(HTML, /html body:not\(\.light\) #grpList\{background:linear-gradient\(160deg,#28185a 0%,#4a1c60 55%,#60246e 100%\)!important;/);
});

test('điện thoại: khi danh sách Nhóm mở thì khóa cuộn nền như khung chat riêng', () => {
  assert.match(HTML, /html:has\(#grpList:not\(\[hidden\]\)\),body:has\(#grpList:not\(\[hidden\]\)\)\{height:100%;overflow:hidden!important\}/);
});

test('máy tính: không đổi kích thước danh sách Nhóm (không có quy tắc phủ kín ngoài khối điện thoại)', () => {
  assert.match(HTML, /#grpList\{right:70px;bottom:16px;width:min\(320px,calc\(100vw - 96px\)\);max-height:min\(480px,70vh\)\}/);
});
