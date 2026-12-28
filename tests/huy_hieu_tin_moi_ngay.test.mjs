// Kiểm thử đường tin đến từ hộp thư (index.html: checkInbox): agent mới trong danh sách được đặt số đã biết ngay,
// để huy hiệu tin mới hiện luôn; agent đã có trong danh sách mà có tin mới thì đồng bộ luồng ngay.
// Kiểm tra tĩnh trên mã nguồn. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('checkInbox đặt known cho agent mới, và chỉ gọi pollThreads khi agent đã có trong danh sách có tin mới', () => {
  const bat = HTML.indexOf('async function checkInbox(){');
  assert.ok(bat >= 0, 'không tìm thấy checkInbox');
  const js = HTML.slice(bat, HTML.indexOf('\n}', bat));
  assert.match(js, /known\[x\.agent\]=Math\.max\(known\[x\.agent\]\|\|0,x\.n\|\|0\);/);
  assert.match(js, /else if\(\(x\.n\|\|0\)>\(known\[x\.agent\]\|\|0\)\)coTinChoDoc=true;/);
  assert.match(js, /if\(coTinChoDoc\)pollRun\('threads',pollThreads\);/);
});
