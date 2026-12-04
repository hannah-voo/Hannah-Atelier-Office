// Kiểm thử theo dõi tin chờ (index.html: pendTheoDoi, pumpQueue) khi máy chủ báo tin trùng (da_nhan/dang_chay)
// hoặc khi agent chạy rồi dừng mà không trả lời. Hàm pendTheoDoi được lấy từ index.html và chạy với API giả, đồng hồ giả.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Cắt thân hàm pendTheoDoi từ mã nguồn (đếm ngoặc nhọn)
function thanPendTheoDoi() {
  const moc = HTML.indexOf('async function pendTheoDoi(');
  assert.ok(moc >= 0, 'không tìm thấy pendTheoDoi');
  let i = HTML.indexOf('{', moc), sau = 0;
  for (; i < HTML.length; i++) {
    if (HTML[i] === '{') sau++;
    else if (HTML[i] === '}') { sau--; if (sau === 0) { i++; break; } }
  }
  return HTML.slice(moc, i);
}

// Chạy pendTheoDoi cho một tin 'có chữ'. statusDay: lần lượt các giá trị /status; lichSu: lần lượt /history.
// Đồng hồ giả: mỗi lần chờ 4 giây; API giả hết danh sách thì lặp giá trị cuối.
function chayTheoDoi(statusDay, lichSu) {
  let gio = 1_800_000_000_000, iS = 0, iH = 0;
  const Date = { now: () => gio };
  const p = { t: 'có chữ', m: 'có chữ', c: 0, k: 'k1', s: 'dang' };
  const trangSo = [];
  const pendOut = { A: [p] };
  const api = async (path) => {
    if (path === '/status') return { status: statusDay[Math.min(iS++, statusDay.length - 1)] };
    if (path === '/history') return { history: lichSu[Math.min(iH++, lichSu.length - 1)] };
    throw new Error('đường dẫn lạ ' + path);
  };
  const pendSet = (id, k, s, err) => { p.s = s; if (err) p.err = err; trangSo.push(s); };
  const pendDem = (h, t) => h.filter((m) => m.role === 'user' && String(m.content).endsWith(t)).length;
  const hamGia = (fn) => { gio += 4000; fn(); };
  const pendTheoDoi = new Function('pendOut', 'pendDangTheo', 'dangLamTang', 'pendSet', 'api', 'dangLam', 'dangTxt',
    'chatWorkVe', 'pendDem', 'chatA', 'loadHist', 'lastSig', 'setTimeout', 'Date',
    thanPendTheoDoi().replace(/^async function pendTheoDoi\(id,p\)/, 'return async function (id,p)') + ';')(
    pendOut, new Set(), () => {}, pendSet, api, {}, {}, () => {}, pendDem, null, async () => {}, {}, hamGia, Date);
  return pendTheoDoi('A', p).then(() => ({ p, trangSo }));
}

const TIN_DA_VAO = [{ role: 'user', content: 'có chữ' }, { role: 'assistant', content: 'Comet trả lời' }];

test('agent chạy xong và tin vào lịch sử: Đã gửi, không báo lỗi', async () => {
  const { p, trangSo } = await chayTheoDoi(
    [{ t: 'đang nghĩ' }, { t: 'đang nghĩ' }, null],
    [[], [], TIN_DA_VAO]);
  assert.equal(p.s, 'da');
  assert.equal(trangSo.includes('loi'), false);
});

test('máy chủ không bao giờ nhận tin: Chưa gửi được kèm Thử lại', async () => {
  const { p } = await chayTheoDoi([null], [[]]);
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'Chưa thấy máy chủ nhận tin, bấm Thử lại');
});

test('agent chạy rồi dừng mà tin không vào lịch sử: không kẹt ở Đã gửi, chuyển sang Chưa gửi được', async () => {
  const { p, trangSo } = await chayTheoDoi(
    [{ t: 'đang nghĩ' }, { t: 'đang nghĩ' }, null, null, null],
    [[], [], [], [], []]);
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'Agent dừng mà chưa trả lời, bấm Thử lại');
  assert.equal(trangSo[trangSo.length - 1], 'loi');
});

test('pumpQueue: máy chủ trả trung thì theo dõi tin, không đặt Đã gửi ngay', () => {
  const i = HTML.indexOf('const pqOk=');
  assert.ok(i > 0, 'thiếu xử lý trung trong pumpQueue');
  assert.match(HTML.slice(i, i + 400), /if\(d&&d\.trung&&pqOk\)pendTheoDoi\(it\.agent,pqOk\);\s*else if\(it\.k\)pendSet\(it\.agent,it\.k,'da'\);/);
});
