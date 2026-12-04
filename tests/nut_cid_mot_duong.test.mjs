// Kiểm thử đường gửi có cid dùng chung cho nút Yes/No (chat) và Duyệt/Không duyệt (nhóm): nutGuiCid trong index.html.
// Chạy đúng mã trong index.html (cắt hàm, không sửa), với mạng giả và đồng hồ giả: gửi kèm cid, rồi chờ kết quả qua /cid_trang.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const LAI_JS = HTML.match(/const laLoiMang=.*\n/)[0];
const CID_JS = HTML.slice(HTML.indexOf('async function nutGuiCid('), HTML.indexOf('// Nút Yes/No (answer.nut'));

// kb.gui(cid) trả về phản hồi của lần gửi; kb.trang(cid) trả về trạng thái /cid_trang
function taoNutGui(kb) {
  const log = [];
  const setTimeout = (fn, ms) => { if (ms < 25000) fn(); };     // chờ 2 giây chạy ngay; giới hạn 25 giây không bao giờ nổ
  const workerPost = async (path, payload) => { log.push(path + ' ' + payload.cid); return kb.trang(payload.cid); };
  const Date = { now: (() => { let t = 1_800_000_000_000; return () => (t += 1); })() };
  const f = new Function('workerPost', 'setTimeout', 'Date', LAI_JS + '\n' + CID_JS + '\nreturn nutGuiCid;');
  const nutGuiCid = f(workerPost, setTimeout, Date);
  const gui = async (cid) => { log.push('gui ' + cid); return kb.gui(cid); };
  return { nutGuiCid, gui, log };
}

test('gửi kèm cid; máy chủ nhận (nhan) rồi xong thì trả ket_qua từ /cid_trang', async () => {
  const k = taoNutGui({ gui: async () => ({ status: 'nhan', cid: 'c1' }), trang: () => ({ trang: 'xong', ket_qua: 'Đã duyệt' }) });
  assert.equal(await k.nutGuiCid(k.gui, 'c1'), 'Đã duyệt');
  assert.deepEqual(k.log, ['gui c1', '/cid_trang c1']);
});

test('lượt bấm lại (da_nhan kèm kết quả cũ) vẫn đọc được kết quả, không báo lỗi', async () => {
  const k = taoNutGui({ gui: async () => ({ status: 'da_nhan', trung: true, ket_qua: 'Đã duyệt' }), trang: () => ({ trang: 'xong', ket_qua: 'Đã duyệt' }) });
  assert.equal(await k.nutGuiCid(k.gui, 'c2'), 'Đã duyệt');
});

test('máy chủ báo loi qua /cid_trang: ném lỗi kèm lý do để hiện Chưa gửi được', async () => {
  const k = taoNutGui({ gui: async () => ({ status: 'nhan' }), trang: () => ({ trang: 'loi', loi: 'agent không tồn tại' }) });
  await assert.rejects(k.nutGuiCid(k.gui, 'c3'), /agent không tồn tại/);
});

test('mạng rớt sau khi gửi: không gửi lại, chỉ hỏi /cid_trang theo cid (tránh chạy trùng)', async () => {
  let lanGui = 0;
  const k = taoNutGui({
    gui: async () => { lanGui++; throw new Error('Failed to fetch'); },
    trang: () => ({ trang: 'xong', ket_qua: 'Đã gửi lựa chọn' }),
  });
  assert.equal(await k.nutGuiCid(k.gui, 'c4'), 'Đã gửi lựa chọn');
  assert.equal(lanGui, 1, 'chỉ gửi một lần');
});

test('máy chủ từ chối ngay (lỗi không phải mạng) thì ném lỗi, không hỏi tiếp', async () => {
  const k = taoNutGui({ gui: async () => { throw new Error('nút duyệt này đã dùng'); }, trang: () => ({ trang: 'khong' }) });
  await assert.rejects(k.nutGuiCid(k.gui, 'c5'), /nút duyệt này đã dùng/);
  assert.deepEqual(k.log, ['gui c5']);
});

test('máy chủ không ghi nhận (khong) ba lần: báo cần bấm lại, cid vẫn dùng được cho lần bấm sau', async () => {
  const k = taoNutGui({ gui: async () => { throw new Error('Failed to fetch'); }, trang: () => ({ trang: 'khong' }) });
  await assert.rejects(k.nutGuiCid(k.gui, 'c6'), /không ghi nhận lựa chọn này/);
  assert.equal(k.log.filter((x) => x.startsWith('/cid_trang')).length, 3);
});
