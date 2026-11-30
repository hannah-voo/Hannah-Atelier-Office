// Kiểm thử logic ghim tin nhắn (ghim.js): khoá nội dung, đối chiếu vị trí khi lịch sử đổi, ghim/bỏ ghim, ghim gần nhất.
// Không gọi mạng và không chạy DOM (phần nhảy tới tin nằm trong index.html). Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { khoaTin, nhanDe, giaiQuyet, themGhim, laGhim, boGhim, ghimGanNhat, docTuBo } = require(fileURLToPath(new URL('../ghim.js', import.meta.url)));

const lich = (...noiDung) => noiDung.map((content) => ({ role: 'assistant', content }));

test('khoaTin bỏ tiền tố trả lời và đính kèm, gộp khoảng trắng', () => {
  assert.equal(khoaTin('[[tra_loi|Lan]]\nXin   chào\n'), 'Xin chào');
  assert.equal(khoaTin('[đính kèm: bao-cao.pdf]\nxem giúp mình'), 'xem giúp mình');
  assert.equal(khoaTin('  hôm nay  '), 'hôm nay');
});

test('khoaTin: tin chỉ có file giữ nguyên chuỗi đính kèm (không bị rỗng)', () => {
  assert.equal(khoaTin('[đính kèm: bang.xlsx]'), '[đính kèm: bang.xlsx]');
});

test('khoaTin: giá trị rỗng hoặc null không lỗi', () => {
  assert.equal(khoaTin(null), '');
  assert.equal(khoaTin(undefined), '');
});

test('nhanDe: file hiện có biểu tượng 📎, chuỗi dài bị cắt có dấu …', () => {
  assert.equal(nhanDe('[đính kèm: bang.xlsx]'), '📎 bang.xlsx');
  const dai = 'a'.repeat(300);
  const t = nhanDe(dai);
  assert.equal(t.length, 120);
  assert.ok(t.endsWith('…'));
});

test('giaiQuyet: vị trí không đổi thì giữ nguyên', () => {
  const ds = [{ i: 1, k: 'tin B', ts: 1 }];
  const h = lich('tin A', 'tin B', 'tin C');
  assert.deepEqual(giaiQuyet(ds, h), [{ i: 1, k: 'tin B', ts: 1 }]);
});

test('giaiQuyet: lịch sử thêm tin ở đầu thì tin ghim theo nội dung, không theo vị trí cũ', () => {
  const ds = [{ i: 1, k: 'tin B', ts: 5 }];
  const h = lich('tin mới 0', 'tin A', 'tin B');
  assert.deepEqual(giaiQuyet(ds, h), [{ i: 2, k: 'tin B', ts: 5 }]);
});

test('giaiQuyet: tin đã mất khỏi lịch sử thì bỏ ghim', () => {
  const ds = [{ i: 0, k: 'đã xoá', ts: 1 }, { i: 1, k: 'còn', ts: 2 }];
  const h = lich('còn', 'khác');
  assert.deepEqual(giaiQuyet(ds, h), [{ i: 0, k: 'còn', ts: 2 }]);
});

test('giaiQuyet: nội dung trùng lặp thì chọn vị trí gần nhất với vị trí đã lưu', () => {
  const ds = [{ i: 3, k: 'ok', ts: 1 }];
  const h = lich('ok', 'x', 'x', 'x', 'ok');
  assert.deepEqual(giaiQuyet(ds, h), [{ i: 4, k: 'ok', ts: 1 }]);
});

test('giaiQuyet: lịch sử rỗng hoặc dữ liệu hỏng thì trả rỗng', () => {
  assert.deepEqual(giaiQuyet([{ i: 0, k: 'a', ts: 1 }], []), []);
  assert.deepEqual(giaiQuyet(null, lich('a')), []);
  assert.deepEqual(giaiQuyet([{ i: 'x' }, null, { k: 'a' }], lich('a')), []);
});

test('giaiQuyet: hai ghim trỏ cùng một tin chỉ giữ một', () => {
  const ds = [{ i: 0, k: 'a', ts: 1 }, { i: 0, k: 'a', ts: 2 }];
  assert.equal(giaiQuyet(ds, lich('a')).length, 1);
});

test('themGhim thêm tin, không sửa danh sách gốc, không ghim trùng', () => {
  const goc = [];
  const sau = themGhim(goc, 4, 'Nội dung quan trọng');
  assert.equal(goc.length, 0);
  assert.equal(sau.length, 1);
  assert.equal(sau[0].i, 4);
  assert.equal(sau[0].k, 'Nội dung quan trọng');
  assert.equal(themGhim(sau, 4, 'Nội dung quan trọng').length, 1);
});

test('laGhim và boGhim: bỏ ghim đúng tin, tin khác vẫn còn', () => {
  let ds = themGhim(themGhim([], 1, 'một'), 3, 'ba');
  assert.equal(laGhim(ds, 1), true);
  assert.equal(laGhim(ds, 2), false);
  ds = boGhim(ds, 1);
  assert.equal(laGhim(ds, 1), false);
  assert.equal(laGhim(ds, 3), true);
  assert.equal(laGhim(null, 0), false);
});

test('ghimGanNhat: trả ghim được ghim sau cùng, rỗng thì null', () => {
  assert.equal(ghimGanNhat([]), null);
  assert.equal(ghimGanNhat(null), null);
  const ds = [{ i: 0, k: 'cũ', ts: 100 }, { i: 5, k: 'mới', ts: 300 }, { i: 2, k: 'giữa', ts: 200 }];
  assert.equal(ghimGanNhat(ds).k, 'mới');
});

test('docTuBo: JSON hỏng, mảng, null đều trả object rỗng; object hợp lệ giữ nguyên', () => {
  assert.deepEqual(docTuBo('{ không phải json'), {});
  assert.deepEqual(docTuBo('[1,2]'), {});
  assert.deepEqual(docTuBo(null), {});
  assert.deepEqual(docTuBo('{"bq-08":[{"i":1,"k":"a","ts":1}]}'), { 'bq-08': [{ i: 1, k: 'a', ts: 1 }] });
});

test('luồng đầy đủ: ghim, tải lại lịch sử có thêm tin, vẫn đúng tin', () => {
  let ds = themGhim([], 1, 'Giao việc BQ-12: làm báo cáo');
  const lichMoi = lich('Chào buổi sáng', 'Giao việc BQ-12: làm báo cáo', 'Đã xong');
  ds = giaiQuyet(ds, lichMoi);
  assert.equal(ghimGanNhat(ds).i, 1);
  assert.equal(laGhim(ds, 1), true);
});
