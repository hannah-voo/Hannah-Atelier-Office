// Kiểm thử ảnh đính kèm trước khi gửi (index.html: showPending và CSS .pimg).
// Kiểm tra tĩnh trên mã nguồn: ảnh hiện thành ô .pimg bo góc, có nút .pimg-x tròn trắng đè góc trên phải,
// file không phải ảnh vẫn dùng chip .pf, và nút X gỡ đúng ảnh khỏi pendingFiles.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function ham(ten) {
  const bat = HTML.indexOf(`const ${ten}=()=>{`);
  assert.ok(bat >= 0, `không tìm thấy showPending`);
  const ketThuc = HTML.indexOf('\n$(\'chatFile\')', bat);
  return HTML.slice(bat, ketThuc);
}

test('ảnh đính kèm dùng ô .pimg với nút X tròn trắng', () => {
  const js = ham('showPending');
  assert.match(js, /className='pimgs'/);
  assert.match(js, /className='pimg'/);
  assert.match(js, /className='pimg-x'/);
  assert.match(js, /x\.type='button'/);
  assert.match(js, /aria-label','Bỏ ảnh /);
  assert.match(js, /\/\^image\\\/\/\.test\(f\.type/);
});

test('CSS của ô ảnh: bo góc, nền xám nhạt, X tròn trắng với dấu X đen', () => {
  assert.match(HTML, /#chat \.note \.pimg\{[^}]*border-radius:14px[^}]*background:#ececf2/);
  assert.match(HTML, /#chat \.note \.pimg img\{[^}]*object-fit:contain/);
  const x = HTML.match(/#chat \.note \.pimg-x\{[^}]*\}/);
  assert.ok(x, 'thiếu CSS .pimg-x');
  assert.match(x[0], /position:absolute/);
  assert.match(x[0], /top:-8px;right:-8px/);
  assert.match(x[0], /border-radius:50%/);
  assert.match(x[0], /background:#fff/);
  assert.match(x[0], /color:#000/);
  assert.match(HTML, /stroke="#000"/);
});

test('file không phải ảnh vẫn hiện chip .pf và có thể bỏ như cũ', () => {
  const js = ham('showPending');
  assert.match(js, /className='pf'/);
  assert.match(js, /pendingFiles\.splice\(i,1\)/);
});

test('bấm ảnh đính kèm mở xem lớn với nền mờ, có nút đóng', () => {
  const js = ham('showPending');
  assert.match(js, /im\.onclick=\(\)=>\{[^}]*xemAnhLon\(im\.src,im\.alt\)/);
  assert.match(HTML, /window\.xemAnhLon=\(src,alt\)=>/);
  assert.match(HTML, /dong\.id='imgViewerClose'|id='imgViewerClose'/);
  assert.match(HTML, /#imgViewer\.nen-mo\{[^}]*backdrop-filter:blur\(8px\)/);
  assert.match(HTML, /dong\.addEventListener\('click',e=>\{e\.stopPropagation\(\);dongXem\(\);\}\)/);
});

test('nút X bỏ ảnh vẫn tách biệt với việc xem ảnh', () => {
  const js = ham('showPending');
  const x = js.indexOf("x.onclick=");
  assert.ok(x > 0 && js.indexOf('xemAnhLon') < x, 'phải gắn xem ảnh trên ảnh, không gắn trên nút X');
  assert.doesNotMatch(js.slice(js.indexOf("const x=document.createElement")), /xemAnhLon/);
});
