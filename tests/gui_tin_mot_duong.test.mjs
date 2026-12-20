// Kiểm thử đường gửi chung cho mọi tin Hannah (index.html: guiChatTin, guiChatMot, theoDoiChat, grpGuiTin, theoDoiNhom).
// Chạy đúng mã trong index.html (cắt khối code, không sửa), với mạng giả (fetch, api) và đồng hồ giả.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function cat(batDau, ketThuc) {
  const a = HTML.indexOf(batDau);
  assert.ok(a >= 0, 'không thấy ' + batDau.slice(0, 40));
  const b = HTML.indexOf(ketThuc, a);
  assert.ok(b > a, 'không thấy điểm kết thúc ' + ketThuc.slice(0, 40));
  return HTML.slice(a, b);
}
const LAI = cat('const laLoiMang=', '\n');
const LOI_CHAT = cat('// ===== Một đường gửi chung', '// Nút Yes/No (answer.nut');
const LOI_NHOM = cat('const grpTheoDoi=new Set();', 'function grpThuLai(ma,k){');
const THAN = [LAI, LOI_CHAT, LOI_NHOM].join('\n') + '\nreturn {guiChatTin,guiChatMot,theoDoiChat,theoDoiNhom,grpGuiTin,danhDauChatLoi,CHO_NHAN_MS,theoDoiDang,grpTheoDoi};';

// Tạo một môi trường: kịch bản cho /chat, /cid_trang, /status, /history và đồng hồ giả (mỗi lần chờ 3 giây)
function moMoiTruong(kb = {}) {
  let gio = 1_800_000_000_000;
  const log = [];
  const pendOut = { A: [] };
  const grpOut = { 'NH-1': [] };
  const chatA = { id: 'A', name: 'Lumen' };
  const dangLam = {}; const dangTxt = {};
  const trang = { chat: [], nhom: [] };
  const Date = { now: () => gio };
  const fetchGia = async (url, opt) => {
    const u = String(url); const body = JSON.parse(opt.body);
    if (u.endsWith('/cid_trang')) {
      log.push('cid_trang ' + body.cid);
      const kq = (kb.cidTrang || (() => ({ trang: 'khong' })))(body.cid);
      return new Response(JSON.stringify(kq), { status: 200 });
    }
    if (u.endsWith('/nhom_gui')) {
      log.push('nhom_gui ' + body.cid);
      const kq = (kb.nhomGui || (async () => ({ status: 'nhan', cid: body.cid })))(body);
      return new Response(JSON.stringify(await kq), { status: 200 });
    }
    throw new Error('đường dẫn lạ ' + u);
  };
  const api = async (path, payload) => {
    if (path === '/status') return { status: (kb.status || (() => null))() };
    if (path === '/history') return { history: (kb.history || (() => []))() };
    if (path === '/chat') {
      log.push('chat ' + payload.cid + ' ' + payload.message);
      return (kb.chat || (async () => ({ status: 'nhan', cid: payload.cid, trung: false })))(payload);
    }
    throw new Error('api lạ ' + path);
  };
  const pendSet = (id, k, s, err) => { const p = pendOut[id].find((x) => x.k === k); if (!p) return; p.s = s; if (err) p.err = err; log.push('set ' + s); };
  const pendDem = (h, t) => h.filter((m) => m.role === 'user' && String(m.content).endsWith(t)).length;
  // Hẹn giờ ngắn (chờ 3 giây giữa các lần kiểm tra) chạy ngay và đẩy đồng hồ; hẹn giờ dài (giới hạn chờ máy chủ) không bao giờ nổ
  const hamGia = (fn, ms) => { if (ms >= 25000) return; gio += ms; fn(); };
  const ham = new Function('pendOut', 'grpOut', 'grpMo', 'grpLuuOut', 'grpVeLog', 'grpLichSu', 'grpTaiNhom', 'grpVeWork',
    'grpChoBatDau', 'grpApi', 'GRP_API', 'WORKER_URL', 'pass', 'api', 'pendSet', 'pendDem', 'dangLam', 'dangTxt', 'dangLamTang',
    'chatWorkVe', 'chatA', 'loadHist', 'lastSig', 'nutThem', '$', 'Date', 'setTimeout', 'fetch', 'pendFileMem', 'grpFileMem', 'grpChuoiGui', 'sending',
    THAN)(
    pendOut, grpOut, 'NH-1', () => {}, () => {}, [], () => {}, () => {}, () => {},
    async (path, payload) => { const r = await fetchGia('https://worker.test' + path, { body: JSON.stringify({ ...payload, pass: 'mk' }) }); return r.json(); },
    { gui: '/nhom_gui' }, 'https://worker.test', 'mk', api, pendSet, pendDem, dangLam, dangTxt,
    (id, d) => { dangLam[id] = (dangLam[id] || 0) + d; if (dangLam[id] <= 0) { delete dangLam[id]; delete dangTxt[id]; } },
    () => {}, chatA, async () => { log.push('loadHist'); }, {}, (id, m, i) => {}, () => ({ textContent: '' }),
    Date, (fn, ms) => hamGia(fn, ms), fetchGia, {}, {}, Promise.resolve(), false);
  return { ham, pendOut, grpOut, log, chatA, dangLam, dangTxt, adv: (ms) => { gio += ms; } };
}

// Chờ đến khi điều kiện đúng (các việc theo dõi chạy nền): nhường lượt cho tác vụ thật (setImmediate), tối đa 5000 lượt
async function choDen(dieuKien) {
  for (let i = 0; i < 5000 && !dieuKien(); i++) await new Promise((r) => setImmediate(r));
}

function tinChat(pendOut, id, noi, cid) {
  const p = { t: noi, m: noi, c: 0, k: cid, s: 'dang', ts: 1_800_000_000_000 };
  pendOut[id].push(p);
  return p;
}

test('tin chat: máy chủ nhận (nhan) thì Đã gửi; agent xong và tin vào lịch sử thì giữ Đã gửi và tải lại lịch sử', async () => {
  let lich = [];
  const m = moMoiTruong({ cidTrang: () => ({ trang: 'xong' }), history: () => lich });
  const p = tinChat(m.pendOut, 'A', 'bắt đầu', 'k1');
  lich = [{ role: 'user', content: 'bắt đầu' }];
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k1'));
  assert.equal(p.s, 'da');
  assert.equal(m.log.includes('set loi'), false);
  assert.ok(m.log.includes('loadHist'), 'phải tải lại lịch sử khi xong');
});

test('tin chat trùng (dang_chay) vẫn chỉ là Đã gửi rồi theo dõi, không gửi lại POST', async () => {
  const m = moMoiTruong({ chat: async () => ({ status: 'dang_chay', trung: true }), cidTrang: () => ({ trang: 'xong' }), history: () => [{ role: 'user', content: 'x' }] });
  const p = tinChat(m.pendOut, 'A', 'x', 'k2');
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k2'));
  assert.notEqual(p.s, 'loi');
  assert.equal(m.log.filter((l) => l.startsWith('chat ')).length, 1);
});

test('máy chủ báo lỗi qua cid (lý do rõ): Chưa gửi được, có lý do', async () => {
  const m = moMoiTruong({ cidTrang: () => ({ trang: 'loi', loi: 'AI không trả lời được (lý do: tool_use)' }) });
  const p = tinChat(m.pendOut, 'A', 'x', 'k3');
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k3'));
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'AI không trả lời được (lý do: tool_use)');
});

test('máy chủ từ chối ngay (404, không phải mạng): Chưa gửi được ngay, không hỏi cid', async () => {
  const m = moMoiTruong({ chat: async () => { throw new Error('không tìm thấy agent'); } });
  const p = tinChat(m.pendOut, 'A', 'x', 'k4');
  await m.ham.guiChatMot('A', p, []);
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'không tìm thấy agent');
  assert.equal(m.log.some((l) => l.startsWith('cid_trang')), false);
});

test('mạng rớt, máy chủ không có cid: sau khoảng 90 giây thì Chưa gửi được (không để Đang gửi mãi)', async () => {
  const m = moMoiTruong({ chat: async () => { throw new Error('Failed to fetch'); }, cidTrang: () => ({ trang: 'khong' }) });
  const p = tinChat(m.pendOut, 'A', 'x', 'k5');
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k5'));
  assert.equal(p.s, 'loi');
  assert.match(p.err, /không ghi nhận/);
  assert.ok(m.log.filter((l) => l.startsWith('cid_trang')).length >= 25, 'phải chờ khoảng 90 giây trước khi báo lỗi');
});

test('mạng rớt nhưng máy chủ đang chạy (cid dang) rồi xong: không báo lỗi, không gửi lại', async () => {
  let n = 0;
  let lich = [];
  const m = moMoiTruong({ chat: async () => { throw new Error('Load failed'); }, cidTrang: () => (++n < 3 ? { trang: 'dang' } : { trang: 'xong' }), history: () => lich });
  const p = tinChat(m.pendOut, 'A', 'x', 'k6');
  lich = [{ role: 'user', content: 'x' }];
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k6'));
  assert.notEqual(p.s, 'loi');
  assert.equal(m.log.filter((l) => l.startsWith('chat ')).length, 1, 'không gửi lại POST');
});

test('đã nhận (da) rồi máy chủ mất bản ghi cid: sau vài lần kiểm tra thì chuyển Chưa gửi được', async () => {
  const m = moMoiTruong({ chat: async () => ({ status: 'nhan', cid: 'k7' }), cidTrang: () => ({ trang: 'khong' }) });
  const p = tinChat(m.pendOut, 'A', 'x', 'k7');
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k7'));
  assert.equal(p.s, 'loi');
});

test('tin chat dài (agent chạy hơn 10 phút, máy chủ vẫn báo dang): không báo lỗi giữa chừng', async () => {
  let n = 0;
  const m = moMoiTruong({ cidTrang: () => (++n < 300 ? { trang: 'dang' } : { trang: 'xong' }), history: () => (n >= 300 ? [{ role: 'user', content: 'dài' }] : []) });
  const p = tinChat(m.pendOut, 'A', 'dài', 'k10');
  await m.ham.guiChatMot('A', p, []);
  await choDen(() => !m.ham.theoDoiDang.has('k10'));
  assert.equal(p.s, 'da');
  assert.equal(m.log.includes('set loi'), false);
});

test('hai tin cùng lúc: tin thứ hai gửi ngay khi tin thứ nhất đã được nhận, không đợi agent xong (không kẹt Đang gửi)', async () => {
  const m = moMoiTruong({ cidTrang: (cid) => (cid === 'k9' ? { trang: 'xong' } : { trang: 'dang' }), history: () => [{ role: 'user', content: 'Duyệt A-35' }] });
  const p1 = tinChat(m.pendOut, 'A', 'Check nha', 'k8');
  const p2 = tinChat(m.pendOut, 'A', 'Duyệt A-35', 'k9');
  m.ham.guiChatTin('A', p1, []);
  m.ham.guiChatTin('A', p2, []);
  await choDen(() => p2.s !== 'dang' && !m.ham.theoDoiDang.has('k9'));
  assert.equal(p2.s, 'da', 'tin thứ hai phải được nhận dù tin thứ nhất còn đang chạy');
  assert.ok(m.log.indexOf('chat k8 Check nha') < m.log.indexOf('chat k9 Duyệt A-35'), 'giữ đúng thứ tự gửi');
});

test('tin nhóm: máy chủ báo lỗi qua cid thì Chưa gửi được kèm lý do', async () => {
  const m = moMoiTruong({ cidTrang: () => ({ trang: 'loi', loi: 'Nhóm đã rã' }) });
  const p = { k: 'g1', noi: 'họp nhé', s: 'dang', ts: 1_800_000_000_000, c: 0 };
  m.grpOut['NH-1'].push(p);
  m.ham.grpGuiTin('NH-1', p);
  await choDen(() => p.s !== 'dang' && !m.ham.grpTheoDoi.has('g1'));
  assert.equal(p.s, 'loi');
  assert.equal(p.err, 'Nhóm đã rã');
});

test('tin nhóm: cid xong thì Đã gửi, không báo lỗi', async () => {
  const m = moMoiTruong({ cidTrang: () => ({ trang: 'xong' }) });
  const p = { k: 'g2', noi: 'ok', s: 'dang', ts: 1_800_000_000_000, c: 0 };
  m.grpOut['NH-1'].push(p);
  m.ham.grpGuiTin('NH-1', p);
  await choDen(() => p.s !== 'dang' && !m.ham.grpTheoDoi.has('g2'));
  assert.equal(p.s, 'da');
});
