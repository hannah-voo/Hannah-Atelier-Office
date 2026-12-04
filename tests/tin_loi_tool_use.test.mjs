// Kiểm thử báo lỗi tin chat (index.html: pendTheoDoi, nhánh lỗi của gửi trực tiếp).
// Lượt agent lỗi (vd. "lý do: tool_use") không được để tin Đã gửi hay hiện cả lỗi lẫn đang trả lời.
// Lượt agent còn chạy thì chờ kết quả, không báo lỗi. Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function thanHam(ten) {
  const moc = HTML.indexOf('async function ' + ten + '(');
  assert.ok(moc >= 0, 'không tìm thấy ' + ten);
  let i = HTML.indexOf('{', moc), sau = 0;
  for (; i < HTML.length; i++) {
    if (HTML[i] === '{') sau++;
    else if (HTML[i] === '}') { sau--; if (sau === 0) { i++; break; } }
  }
  return HTML.slice(moc, i);
}

// Chạy pendTheoDoi với API giả. Đồng hồ giả: mỗi lần chờ 4 giây. Trả về trạng thái cuối, lỗi, số lần gọi /status.
async function chayTheoDoi({ trangThai = 'dang', ts, statusDay, lichSu = [[]] }) {
  let gio = 1_800_000_000_000, iS = 0, iH = 0, soStatus = 0;
  const p = { t: 'bắt đầu', m: 'bắt đầu', c: 0, k: 'k1', s: trangThai, ts: ts === undefined ? gio : ts };
  const pendOut = { A: [p] };
  const api = async (path) => {
    if (path === '/status') { soStatus++; return { status: statusDay[Math.min(iS++, statusDay.length - 1)] }; }
    if (path === '/history') return { history: lichSu[Math.min(iH++, lichSu.length - 1)] };
    throw new Error('đường dẫn lạ ' + path);
  };
  const pendSet = (id, k, s, err) => { p.s = s; if (err) p.err = err; };
  const pendDem = (h, t) => h.filter((m) => m.role === 'user' && String(m.content).endsWith(t)).length;
  const Date = { now: () => gio };
  const ham = new Function('pendOut', 'pendDangTheo', 'dangLamTang', 'pendSet', 'api', 'dangLam', 'dangTxt',
    'chatWorkVe', 'pendDem', 'chatA', 'loadHist', 'lastSig', 'setTimeout', 'Date',
    thanHam('pendTheoDoi').replace(/^async function pendTheoDoi\(id,p\)/, 'return async function (id,p)') + ';')(
    pendOut, new Set(), () => {}, pendSet, api, {}, {}, () => {}, pendDem, null, async () => {}, {},
    (fn) => { gio += 4000; fn(); }, Date);
  await ham('A', p);
  return { p, soStatus };
}

const DA_VAO = [{ role: 'user', content: 'bắt đầu' }, { role: 'assistant', content: 'Xong' }];

test('pendTheoDoi nhận tin đã Đã gửi (da) để tiếp tục chờ: agent chạy rồi xong và tin vào lịch sử thì giữ Đã gửi', async () => {
  const { p } = await chayTheoDoi({ trangThai: 'da', statusDay: [{ t: 'đọc link' }, null], lichSu: [[], DA_VAO] });
  assert.equal(p.s, 'da');
});

test('agent đã chạy rồi dừng, tin không vào lịch sử: chuyển Chưa gửi được sau khoảng 12 giây', async () => {
  const { p } = await chayTheoDoi({ statusDay: [{ t: 'đọc link' }, null], lichSu: [[]] });
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'Agent dừng mà chưa trả lời, bấm Thử lại');
});

test('tin mới gửi, chưa thấy agent chạy: vẫn chờ tối thiểu 90 giây trước khi báo lỗi (máy chủ có thể còn nhận file)', async () => {
  const { p, soStatus } = await chayTheoDoi({ statusDay: [null], lichSu: [[]] });
  assert.equal(p.s, 'loi');
  assert.ok(soStatus >= 23, 'phải hỏi /status ít nhất 23 lần (khoảng 90 giây), thực tế ' + soStatus);
});

test('nhánh lỗi gửi trực tiếp: kiểm tra /status trước, nếu agent còn chạy thì theo dõi, không báo lỗi', () => {
  const nhanh = HTML.slice(HTML.indexOf('const roiMang=laLoiMang(err.message);'), HTML.indexOf('finally{sending=false;stopSt();'));
  assert.match(nhanh, /const dangChay=await api\('\/status',\{agent:idGui\}\)\.then\(s=>!!\(s&&s\.status&&s\.status\.t\)\)\.catch\(\(\)=>false\);/);
  assert.match(nhanh, /if\(dangChay\)\{[\s\S]*?pendTheoDoi\(idGui,p\);\s*\}else\{[\s\S]*?pendSet\(idGui,p\.k,'loi',err\.message\);/);
});

test('pendTheoDoi không bỏ qua tin đã ở trạng thái da (chỉ bỏ qua khi loi)', () => {
  assert.match(thanHam('pendTheoDoi'), /if\(!p\|\|p\.s==='loi'\|\|pendDangTheo\.has\(p\.k\)\)return;/);
});
