// Kiểm thử việc tiếp tục theo dõi tin chat sau khi tải lại trang: resumeTheoDoiChat trong index.html.
// Chỉ tin đã được máy chủ nhận (s 'da') mới được theo dõi lại; tin 'dang' đã được đánh dấu chưa gửi khi tải trang, tin 'loi' và 'xong' thì bỏ qua.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const RESUME_JS = HTML.match(/function resumeTheoDoiChat\(\)\{[^\n]*\}\n/)[0];

test('tải lại trang: chỉ theo dõi lại các tin đã được máy chủ nhận (da) ở mọi agent', () => {
  const goi = [];
  const pendOut = {
    'bq-10': [{ k: 'c1', s: 'da' }, { k: 'c2', s: 'dang' }, { k: 'c3', s: 'loi' }],
    'bq-11': [{ k: 'c4', s: 'da' }],
  };
  const theoDoiChat = (id, p) => goi.push(id + ':' + p.k);
  const f = new Function('pendOut', 'theoDoiChat', RESUME_JS + '\nreturn resumeTheoDoiChat;');
  f(pendOut, theoDoiChat)();
  assert.deepEqual(goi, ['bq-10:c1', 'bq-11:c4']);
});

test('không có tin nào thì không gọi theo dõi', () => {
  const goi = [];
  const f = new Function('pendOut', 'theoDoiChat', RESUME_JS + '\nreturn resumeTheoDoiChat;');
  f({}, () => goi.push(1))();
  assert.deepEqual(goi, []);
});
