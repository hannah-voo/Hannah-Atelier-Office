// Kiểm thử logic ghim tin nhắn (ghim.js): khoá nội dung, đối chiếu vị trí khi lịch sử đổi, ghim/bỏ ghim, ghim gần nhất,
// đồng bộ với máy chủ (/pin_set, dùng fetch giả lập). Không chạy DOM (phần nhảy tới tin nằm trong index.html). Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { khoaTin, nhanDe, giaiQuyet, themGhim, laGhim, boGhim, ghimGanNhat, docTuBo, tuServer, dongBoGhim } = require(fileURLToPath(new URL('../ghim.js', import.meta.url)));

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

test('khoaTin: cắt ở 300 ký tự để khớp với máy chủ', () => {
  const dai = 'b'.repeat(500);
  assert.equal(khoaTin(dai).length, 300);
  assert.equal(khoaTin('x'.repeat(300)), 'x'.repeat(300));
});

test('tuServer: ghim máy chủ đổi sang dạng trình duyệt, giữ thứ tự mới nhất đứng đầu', () => {
  const h = lich('tin A', 'tin B', 'tin C');
  const pins = [{ k: 'tin C', t: 'tin C', who: 'Lan' }, { k: 'tin A', t: 'tin A', who: 'Hannah' }];
  const ds = tuServer(pins, h, []);
  assert.deepEqual(ds.map((e) => [e.i, e.k]), [[2, 'tin C'], [0, 'tin A']]);
  assert.ok(ghimGanNhat(ds).k === 'tin C');
});

test('tuServer: giữ vị trí và ts đã có trên máy cho ghim cùng khoá', () => {
  const cu = [{ i: 1, k: 'tin B', ts: 77 }];
  const ds = tuServer([{ k: 'tin B', t: 'tin B', who: '' }], lich('tin A', 'tin B'), cu);
  assert.deepEqual(ds, [{ i: 1, k: 'tin B', ts: 77 }]);
});

test('tuServer: ghim máy chủ không còn trong lịch sử thì bỏ; danh sách rỗng hoặc hỏng thì trả rỗng', () => {
  assert.deepEqual(tuServer([{ k: 'đã mất', t: '', who: '' }], lich('a'), []), []);
  assert.deepEqual(tuServer(null, lich('a'), []), []);
  assert.deepEqual(tuServer([null, { k: 7 }], lich('a'), []), []);
});

// Fetch giả lập: ghi lại các yêu cầu, trả theo hàng đợi kịch bản (số = mã HTTP, 'loi' = lỗi mạng)
function fetchGia(kichBan) {
  const goi = [];
  const fn = async (url, opt) => {
    goi.push({ url, body: JSON.parse(opt.body), method: opt.method, headers: opt.headers });
    const buoc = kichBan.shift();
    if (buoc === 'loi') throw new TypeError('Failed to fetch');
    const status = buoc || 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => (status === 200 ? { ok: true, pins: [{ k: goi.at(-1).body.k, t: goi.at(-1).body.t, who: goi.at(-1).body.who }] } : { error: 'x' }),
    };
  };
  return { fn, goi };
}
const BASE = 'https://worker.example';

test('dongBoGhim: gửi đúng định dạng POST /pin_set (agent, k, t, who, on, pass)', async () => {
  const { fn, goi } = fetchGia([200]);
  const hang = [{ k: 'Giao việc BQ-12', t: 'Giao việc BQ-12', who: 'Lan', on: true }];
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', hang);
  assert.equal(goi.length, 1);
  assert.equal(goi[0].url, BASE + '/pin_set');
  assert.equal(goi[0].method, 'POST');
  assert.equal(goi[0].headers['Content-Type'], 'application/json');
  assert.deepEqual(goi[0].body, { pass: 'mk', agent: 'lan', k: 'Giao việc BQ-12', t: 'Giao việc BQ-12', who: 'Lan', on: true });
  assert.deepEqual(r.hang, []);
  assert.equal(r.pins.length, 1);
});

test('dongBoGhim: bỏ ghim gửi on:false và chạy theo thứ tự', async () => {
  const { fn, goi } = fetchGia([200, 200]);
  const hang = [{ k: 'a', t: 'a', who: '', on: true }, { k: 'a', t: '', who: '', on: false }];
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', hang);
  assert.deepEqual(goi.map((g) => g.body.on), [true, false]);
  assert.deepEqual(r.hang, []);
});

test('dongBoGhim: lỗi mạng giữ lại toàn bộ hàng chờ, không báo lỗi ra ngoài', async () => {
  const { fn, goi } = fetchGia(['loi']);
  const hang = [{ k: 'a', t: 'a', who: '', on: true }];
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', hang);
  assert.equal(goi.length, 1);
  assert.deepEqual(r.hang, hang);
  assert.equal(r.pins, null);
});

test('dongBoGhim: máy chủ 5xx hoặc 401 (sai mật khẩu) thì giữ lại để thử lần sau', async () => {
  for (const ma of [500, 401, 429]) {
    const { fn } = fetchGia([ma]);
    const hang = [{ k: 'a', t: 'a', who: '', on: true }];
    const r = await dongBoGhim(fn, BASE, 'sai', 'lan', hang);
    assert.deepEqual(r.hang, hang, 'mã ' + ma);
  }
});

test('dongBoGhim: lỗi 400 (lệnh sai) bỏ qua để không kẹt, thao tác sau vẫn gửi', async () => {
  const { fn, goi } = fetchGia([400, 200]);
  const hang = [{ k: '', t: '', who: '', on: true }, { k: 'b', t: 'b', who: '', on: true }];
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', hang);
  assert.equal(goi.length, 2);
  assert.deepEqual(r.hang, []);
});

test('dongBoGhim: gửi một nửa rồi lỗi thì chỉ giữ phần chưa gửi', async () => {
  const { fn } = fetchGia([200, 'loi']);
  const hang = [{ k: 'a', t: 'a', who: '', on: true }, { k: 'b', t: 'b', who: '', on: true }];
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', hang);
  assert.deepEqual(r.hang, [{ k: 'b', t: 'b', who: '', on: true }]);
  assert.equal(r.pins.length, 1);
});

test('dongBoGhim: hàng chờ rỗng không gọi mạng', async () => {
  const { fn, goi } = fetchGia([]);
  const r = await dongBoGhim(fn, BASE, 'mk', 'lan', []);
  assert.equal(goi.length, 0);
  assert.deepEqual(r, { hang: [], pins: null });
});
