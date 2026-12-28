// Kiểm thử bo góc khung chat riêng (index.html). Ô nhập #chat form có nền riêng nên phải kế thừa bo góc dưới của #chat;
// nếu không, hai góc dưới bị vuông trong khi góc trên bo (header đã bo sẵn).
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('ô nhập của chat riêng bo hai góc dưới theo khung chat', () => {
  assert.match(HTML, /#chat form\{border-bottom-left-radius:inherit;border-bottom-right-radius:inherit\}/);
});

test('khung chat riêng vẫn có bo góc (không bị bỏ bo ở mọi kích thước màn hình ngoài di động toàn màn hình)', () => {
  assert.match(HTML, /#chat\{[^}]*border-radius:var\(--r-lg\)/);
});

test('khung nhóm đã cắt nội dung theo khung bo nên không cần đổi', () => {
  assert.match(HTML, /#grpView\{isolation:isolate;overflow:hidden\}/);
});
