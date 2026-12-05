// Kiểm thử khung Nhóm trên máy tính không che chat Nova (index.html: #grpList, #chat, #chat.big).
// Kiểm tra tĩnh trên mã nguồn: khi chat đang mở thì #grpList dịch sang trái khung chat,
// khi chat phóng to (.big) thì #grpList neo lên trên, và các quy tắc này chỉ áp dụng từ 641px trở lên.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('khi chat đang mở (máy tính), #grpList dịch sang trái khung chat: right = 84px + chat + 12px', () => {
  assert.match(HTML, /@media \(min-width:641px\)\{\s*body:has\(#chat:not\(\[hidden\]\)\) #grpList\{right:calc\(84px \+ min\(380px,100vw - 32px\) \+ 12px\);/);
});

test('bề rộng #grpList khi chat mở không vượt phần còn lại bên trái khung chat', () => {
  assert.match(HTML, /body:has\(#chat:not\(\[hidden\]\)\) #grpList\{[^}]*width:min\(320px,calc\(100vw - 84px - min\(380px,100vw - 32px\) - 28px\)\)\}/);
});

test('khi chat phóng to (.big), #grpList neo phía trên và chừa đáy để không che ô nhập', () => {
  assert.match(HTML, /body:has\(#chat\.big:not\(\[hidden\]\)\) #grpList\{right:124px;top:70px;bottom:auto;[^}]*max-height:min\(480px,calc\(100vh - 240px\)\)\}/);
});

test('các quy tắc dịch chuyển nằm trong media (min-width:641px), không đổi bố cục điện thoại', () => {
  assert.match(HTML, /@media \(min-width:641px\)\{\s*body:has\(#chat:not\(\[hidden\]\)\) #grpList\{[^}]*\}\s*body:has\(#chat\.big:not\(\[hidden\]\)\) #grpList\{[^}]*\}\s*\}/);
  assert.match(HTML, /@media \(max-width:640px\)\{#grpList\{left:8px;right:8px;bottom:calc\(env\(safe-area-inset-bottom,0px\) \+ 72px\);width:auto;/);
});

test('quy tắc mặc định #grpList (right:70px, bottom:16px) vẫn còn khi chat đóng', () => {
  assert.match(HTML, /#grpList\{right:70px;bottom:16px;width:min\(320px,calc\(100vw - 96px\)\);max-height:min\(480px,70vh\)\}/);
});
