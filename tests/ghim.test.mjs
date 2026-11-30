// Kiểm thử logic ghim/bỏ ghim và chọn tin để nhảy tới (ghim.js). Chỉ đọc ghim.js, không gọi mạng.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const G = require(fileURLToPath(new URL('../ghim.js', import.meta.url)));

test('khoaTin: ổn định theo thời điểm + vai trò + đầu nội dung, không phụ thuộc chỉ số', () => {
  const m = { at: '2026-11-30T01:00:00.000Z', role: 'assistant', content: 'Báo cáo tuần này đã xong' };
  assert.equal(G.khoaTin(m), G.khoaTin({ ...m }));
  assert.notEqual(G.khoaTin(m), G.khoaTin({ ...m, at: '2026-11-30T02:00:00.000Z' }));
  assert.equal(G.khoaTin(null), '');
});

test('khoaTin: tin không có at vẫn có khoá khác nhau theo nội dung', () => {
  const a = G.khoaTin({ role: 'user', content: 'chào' });
  const b = G.khoaTin({ role: 'user', content: 'tạm biệt' });
  assert.notEqual(a, b);
});

test('trichChu: bỏ đoạn trích trả lời và đính kèm, gọn khoảng trắng, cắt 120 ký tự', () => {
  assert.equal(G.trichChu('[[tra_loi|Sol|cũ]]\nGiao việc BQ-12 nhé'), 'Giao việc BQ-12 nhé');
  assert.equal(G.trichChu('[đính kèm: a.pdf] xem giúp  tôi\n\n nhé'), 'xem giúp tôi nhé');
  assert.equal(G.trichChu('a'.repeat(300)).length, 120);
});

test('themGhim: tin mới ghim nằm đầu, ghim lại tin cũ thì đưa lên đầu, không nhân đôi', () => {
  let ds = G.themGhim([], { k: 'k1', t: 'một', who: 'Sol' });
  ds = G.themGhim(ds, { k: 'k2', t: 'hai', who: 'Sol' });
  assert.deepEqual(ds.map((x) => x.k), ['k2', 'k1']);
  ds = G.themGhim(ds, { k: 'k1', t: 'một', who: 'Sol' });
  assert.deepEqual(ds.map((x) => x.k), ['k1', 'k2']);
});

test('themGhim: giữ tối đa TOI_DA tin, bỏ tin cũ nhất', () => {
  let ds = [];
  for (let i = 0; i < G.TOI_DA + 3; i++) ds = G.themGhim(ds, { k: 'k' + i, t: 't', who: 'x' });
  assert.equal(ds.length, G.TOI_DA);
  assert.equal(ds[0].k, 'k' + (G.TOI_DA + 2));
  assert.equal(G.laGhim(ds, 'k0'), false);
});

test('themGhim: mục hỏng (thiếu khoá) bị bỏ qua', () => {
  assert.deepEqual(G.themGhim([], { t: 'không có khoá' }), []);
  assert.deepEqual(G.themGhim([null, { k: '' }], { k: 'ok', t: 'x' }).map((x) => x.k), ['ok']);
});

test('boGhim: bỏ đúng tin theo khoá, các tin khác giữ nguyên thứ tự', () => {
  let ds = G.themGhim(G.themGhim([], { k: 'a', t: '1' }), { k: 'b', t: '2' });
  ds = G.boGhim(ds, 'b');
  assert.deepEqual(ds.map((x) => x.k), ['a']);
  assert.deepEqual(G.boGhim(ds, 'khong-co'), ds);
});

test('ghimGanNhat: trả tin ghim mới nhất, không có thì null', () => {
  assert.equal(G.ghimGanNhat([]), null);
  const ds = G.themGhim(G.themGhim([], { k: 'cu', t: 'cũ' }), { k: 'moi', t: 'mới' });
  assert.equal(G.ghimGanNhat(ds).k, 'moi');
  assert.equal(G.ghimGanNhat(G.boGhim(ds, 'moi')).k, 'cu');
});

test('chonPhanTu: tìm đúng phần tử theo dataset.k, không có thì null (tin đã bị cắt khỏi lịch sử)', () => {
  const nodes = [{ dataset: { k: 'a' } }, { dataset: { k: 'b' } }, {}];
  assert.equal(G.chonPhanTu(nodes, 'b'), nodes[1]);
  assert.equal(G.chonPhanTu(nodes, 'x'), null);
  assert.equal(G.chonPhanTu(undefined, 'a'), null);
});
