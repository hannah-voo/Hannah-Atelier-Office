// Trình duyệt hay giữ bản cũ của lich.js (GitHub Pages trả max-age=600), trong khi index.html mới đã nạp hàm đếm mới,
// nên thẻ thống kê đếm sai (ví dụ 0 hoạt động, 34 rảnh). Thẻ <script src="lich.js?v=..."> mang mã băm nội dung lich.js:
// sửa lich.js mà quên đổi tham số v thì test này báo lỗi. Cách đổi: chạy lại python3 để lấy sha256 của lich.js (10 ký tự đầu) và thay v.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const LICH_JS = readFileSync(fileURLToPath(new URL('../lich.js', import.meta.url)));

test('index.html nạp lich.js kèm tham số v bằng mã băm nội dung hiện tại của lich.js', () => {
  const ma = createHash('sha256').update(LICH_JS).digest('hex').slice(0, 10);
  assert.ok(HTML.includes(`<script src="lich.js?v=${ma}"></script>`), `thiếu hoặc sai tham số v; cần v=${ma}`);
});
