// Kiểm thử khung chat nhóm giống khung chat riêng (index.html: #grpView, #chat, #chatBack, grpMoNhom, veNenPhong, fitGrp).
// Kiểm tra tĩnh trên mã nguồn: cùng vị trí và kích thước khi thu nhỏ, phóng to như chat riêng (mở ở chế độ phóng to trên máy tính),
// điện thoại phủ kín màn hình, cùng hiệu ứng vào, nền mờ dùng chung với chat.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function rule(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = HTML.match(new RegExp(`(?:^|\\n)${esc}\\{([^}]*)\\}`));
  assert.ok(m, `không tìm thấy quy tắc ${selector}`);
  return m[1];
}
function jsOf(startMarker, endMarker) {
  const a = HTML.indexOf(startMarker);
  assert.ok(a >= 0, `không thấy ${startMarker}`);
  const b = HTML.indexOf(endMarker, a + 1);
  assert.ok(b > a, `không thấy ${endMarker} sau ${startMarker}`);
  return HTML.slice(a, b);
}

test('thu nhỏ (mặc định của #grpView): right 84px, bottom 16px, 380 x 520 như #chat', () => {
  const chat = rule('#chat');
  const grp = rule('#grpView');
  for (const decl of ['right:84px', 'bottom:16px', 'width:min(380px,calc(100vw - 32px))', 'height:min(520px,70vh)']) {
    assert.ok(chat.includes(decl), `#chat thiếu ${decl}`);
    assert.ok(grp.includes(decl), `#grpView thiếu ${decl}`);
  }
});

test('phóng to (#grpView.big) và #chat.big cùng vị trí, kích thước', () => {
  const chat = rule('#chat.big');
  const grp = rule('#grpView.big');
  for (const decl of ['left:16px', 'right:auto', 'bottom:20px', 'width:calc(100vw - 130px)', 'height:calc(100vh - 40px)']) {
    assert.ok(chat.includes(decl) && grp.includes(decl), decl);
  }
});

test('mở nhóm trên máy tính thì mở ở chế độ phóng to như chat riêng, nút ⤡ và tiêu đề "Thu nhỏ"', () => {
  const js = jsOf('function grpMoNhom(ma){', '\nfunction grpDongXem');
  assert.match(js, /if\(window\.innerWidth>640\)\{\$\('grpView'\)\.classList\.add\('big'\);\$\('grpZoom'\)\.textContent='⤡';\$\('grpZoom'\)\.title='Thu nhỏ';\}/);
  assert.match(js, /veNenPhong\(\);fitGrp\(\);/);
});

test('nền mờ #chatBack bật khi khung nhóm hoặc chat đang phóng to; nút ⤢/⤡ và đóng khung đều cập nhật nền', () => {
  assert.match(HTML, /function veNenPhong\(\)\{const nen=\$\('chatBack'\);if\(nen\)nen\.classList\.toggle\('on',\$\('chat'\)\.classList\.contains\('big'\)\|\|\$\('grpView'\)\.classList\.contains\('big'\)\);\}/);
  assert.match(HTML, /\$\('grpZoom'\)\.onclick=\(\)=>\{[^\n]*veNenPhong\(\);\};/);
  const dong = jsOf('function grpDongXem(){', '\n// Lớp nền mờ');
  assert.match(dong, /veNenPhong\(\);\}/);
});

test('khung nhóm có cùng hiệu ứng vào như chat (veIn)', () => {
  assert.match(HTML, /#chat:not\(\[hidden\]\)\{animation:veIn \.32s cubic-bezier\(\.2,\.7,\.2,1\)\}/);
  assert.match(HTML, /#grpView:not\(\[hidden\]\)\{animation:veIn \.32s cubic-bezier\(\.2,\.7,\.2,1\)\}/);
});

test('điện thoại (≤640px): khung nhóm phủ kín màn hình, không bo góc, không viền, z-index cao như chat, và khóa cuộn nền', () => {
  const m = HTML.match(/@media \(max-width:640px\)\{\s*#grpView,#grpView\.big\{([^}]*)\}/);
  assert.ok(m, 'thiếu quy tắc điện thoại cho #grpView');
  const decl = m[1];
  for (const d of ['top:0!important', 'left:0!important', 'right:0!important', 'bottom:0!important', 'height:100dvh!important', 'border-radius:0!important', 'border-width:0!important', 'z-index:60!important']) {
    assert.ok(decl.includes(d), `thiếu ${d}`);
  }
  assert.match(HTML, /html:has\(#grpView:not\(\[hidden\]\)\),body:has\(#grpView:not\(\[hidden\]\)\)\{height:100%;overflow:hidden!important\}/);
  assert.doesNotMatch(HTML, /#grpView\{left:8px;right:8px;bottom:8px;width:auto;height:min\(600px,80vh\)\}/);
});

test('điện thoại: nền khung nhóm theo sáng/tối như chat (#fbfaff sáng, #0c0828 tối)', () => {
  assert.match(HTML, /html body\.light #grpView\{background:#fbfaff!important;/);
  assert.match(HTML, /html body:not\(\.light\) #grpView\{background:#0c0828!important;/);
});

test('fitGrp bám vùng nhìn thấy khi bàn phím mở, ghi bằng !important, và được gắn vào visualViewport', () => {
  const js = jsOf('function fitGrp(){', '\n// Nút Duyệt');
  assert.match(js, /g\.style\.setProperty\('top',top\+'px','important'\)/);
  assert.match(js, /g\.style\.setProperty\('height',h\+'px','important'\)/);
  assert.match(HTML, /visualViewport\.addEventListener\('resize',fitGrp\)/);
  assert.match(HTML, /window\.addEventListener\('resize',fitGrp\)/);
});

test('giữ nút "<" về danh sách, "Thông tin nhóm ▾", thu nhỏ và Đóng như hiện có', () => {
  const h = HTML.match(/<div id="grpView"[^>]*>(<header>[\s\S]*?<\/header>)/)[1];
  assert.match(h, /id="grpBack"/);
  assert.match(h, /id="grpMin"/);
  assert.match(h, /id="grpClose"/);
  assert.match(HTML, /id="grpInfoBtn"/);
});
