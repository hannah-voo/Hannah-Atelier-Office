// Kiểm thử trạng thái tin Hannah gửi (index.html: trangTinTao, pendAdd/pendSet/pendPrune, grpOutThem/grpLocOut)
// và chỉ báo "agent đang trả lời" (#chatWork, #grpWork) trên chat riêng và khung nhóm.
// Phần tĩnh: chuỗi chữ, nút Thử lại/Sửa, quy tắc CSS sáng/tối và giảm chuyển động.
// Phần chạy: lấy đúng khối hàm từ index.html, chạy với DOM giả, kiểm tra từng trạng thái đang gửi / đã gửi / chưa gửi được.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

function khoi(batDau, ketThuc) {
  const a = HTML.indexOf(batDau);
  assert.ok(a >= 0, 'không thấy: ' + batDau);
  const b = HTML.indexOf(ketThuc, a);
  assert.ok(b > a, 'không thấy điểm kết thúc: ' + ketThuc);
  return HTML.slice(a, b);
}

// ---- Phần tĩnh ----

test('chữ trạng thái và nút đúng như yêu cầu: Đang gửi, Đã gửi, Chưa gửi được, Thử lại', () => {
  for (const chu of ['Đang gửi…', '✓ Đã gửi', 'Chưa gửi được', "'Thử lại'", "'Sửa'"]) {
    assert.ok(HTML.includes(chu), 'thiếu: ' + chu);
  }
});

test('chỉ báo đang làm nằm ngay trên ô nhập, cả chat riêng và khung nhóm', () => {
  assert.match(HTML, /<div class="work" id="chatWork" role="status" hidden>[\s\S]*?<\/div><form id="chatForm">/);
  assert.match(HTML, /<form id="grpForm" hidden[^>]*>[\s\S]*?<div class="work" id="grpWork" role="status" hidden>[\s\S]*?<div class="grpIrow">/);
});

test('CSS: ẩn được chỉ báo (hidden thắng display), có bản sáng và tắt chuyển động khi người dùng yêu cầu', () => {
  assert.match(HTML, /\.work\[hidden\]\{display:none\}/);
  assert.match(HTML, /body\.light \.work\{/);
  assert.match(HTML, /@media \(prefers-reduced-motion:reduce\)\{\.work \.wdots i,\.mst\.dang span::after\{animation:none\}/);
});

test('không còn đường làm mất tin lỗi (pendDrop, cờ grpDangGui đã bỏ), và không có innerHTML cho nội dung tin', () => {
  assert.doesNotMatch(HTML, /pendDrop|grpDangGui/);
  const phan = khoi('const trangKhoa=', 'async function loadHist(){') + khoi('// Gửi tin vào nhóm: tin hiện ngay', '// Đầu khung: danh sách agent');
  assert.doesNotMatch(phan, /innerHTML/);
});

// ---- Phần chạy: DOM giả tối thiểu ----

function taoDom() {
  const el = (tag) => {
    const e = {
      tag, className: '', textContent: '', type: '', title: '', disabled: false, onclick: null, children: [], dataset: {},
      appendChild(c) { this.children.push(c); return c; },
      append(...cs) { cs.forEach((c) => this.children.push(c)); },
      addEventListener() {},
      get innerHTML() { throw new Error('không được đọc/ghi innerHTML'); },
      set innerHTML(v) { throw new Error('không được ghi innerHTML'); },
    };
    return e;
  };
  return { createElement: el };
}

// Chạy khối chat (trạng thái tin) và khối nhóm (khung chờ) trong cùng một hàm, với các hàm bên ngoài giả lập
function dungMoiTruong({ lichSuNhom = [] } = {}) {
  const chat = khoi('const trangKhoa=', 'async function loadHist(){');
  const nhom = khoi('const GRP_OUT_KEY=', 'let grpCho=null');
  const nhomHam = khoi('// Gửi tin vào nhóm: tin hiện ngay', '// Đầu khung: danh sách agent');
  const body = `
    let chatA = null, grpMo = 'G1', grpNhom = { ma: 'G1', trang_thai: 'mo', thanh_vien: ['bot'] };
    let grpLichSu = LICH_SU_NHOM;
    const grpLaMinh = (m) => m.by !== 'bot';
    const grpAgentsOf = () => [{ id: 'bot', name: 'Bot' }];
    const grpApi = async () => ({});
    const bubble = () => {}; const addThumbs = () => {}; const loadHist = async () => {};
    const sendQueue = []; const pumpQueue = () => {}; const lastSig = {}; const drafts = {};
    const grpVeLog = () => {}; const grpTaiNhom = () => {}; const grpVeNoi = () => {}; const grpVeReply = () => {};
    const grpAnMention = () => {}; const grpGio = () => '';
    const $ = () => ({ addEventListener() {}, focus() {}, value: '', textContent: '' });
    const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
    const document = DOC;
    const encodeReply = (r, t) => '[[tra_loi|' + r.name + '|' + r.text + ']]\\n' + t;
    const replyTo = null, grpReplyTo = null;
    ${chat}
    ${nhom}
    ${nhomHam}
    return {
      pendAdd, pendSet, pendPrune, pendChuanHoa, pendOut: () => pendOut, trangTinTao, trangKhoa, boTrichDan,
      grpOutThem, grpLocOut, grpDemNoi, grpDemAgent, grpOut: () => grpOut, grpThuLai, grpSua,
      setChat: (v) => { chatA = v; }, setLichSu: (v) => { grpLichSu = v; }, setGrpMo: (v) => { grpMo = v; }
    };
  `;
  const f = new Function('DOC', 'LICH_SU_NHOM', body);
  return f(taoDom(), lichSuNhom);
}

const MOT_PHUT = 60 * 1000;

test('tin chat: đang gửi → đã gửi qua pendSet; bản ghi giữ trạng thái và khoá', () => {
  const m = dungMoiTruong();
  const p = m.pendAdd('dt', 'xin chào', [], 'xin chào');
  assert.equal(p.s, 'dang');
  assert.ok(p.k && p.k.length > 4);
  m.pendSet('dt', p.k, 'da');
  assert.equal(m.pendOut().dt[0].s, 'da');
  m.pendSet('dt', p.k, 'loi', 'mạng lỗi');
  assert.equal(m.pendOut().dt[0].s, 'loi');
  assert.equal(m.pendOut().dt[0].err, 'mạng lỗi');
});

test('tin chat lỗi không bị gỡ khi lịch sử chưa có; bị gỡ đúng một lần khi lịch sử đã có (máy chủ đã nhận)', () => {
  const m = dungMoiTruong();
  const p = m.pendAdd('dt', 'câu lỗi', [], 'câu lỗi');
  m.pendSet('dt', p.k, 'loi', 'x');
  m.pendPrune('dt', []);
  assert.equal(m.pendOut().dt.length, 1, 'tin lỗi phải còn khi chưa thấy trong lịch sử');
  m.pendPrune('dt', [{ role: 'user', content: 'câu lỗi' }]);
  assert.equal(m.pendOut().dt.length, 0, 'máy chủ đã có tin thì gỡ thẻ, không gửi lại trùng');
});

test('tin đang gửi quá 10 phút thì chuyển thành lỗi để thử lại; tin đã gửi quá 10 phút mà lịch sử không có thì gỡ', () => {
  const m = dungMoiTruong();
  const a = m.pendAdd('dt', 'treo', [], 'treo');
  const b = m.pendAdd('dt', 'đã gửi', [], 'đã gửi');
  m.pendSet('dt', b.k, 'da');
  m.pendOut().dt.forEach((p) => { p.ts = Date.now() - 11 * MOT_PHUT; });
  m.pendPrune('dt', []);
  const ds = m.pendOut().dt;
  assert.equal(ds.length, 1);
  assert.equal(ds[0].k, a.k);
  assert.equal(ds[0].s, 'loi');
  assert.match(ds[0].err, /chưa có trả lời/);
});

test('tải lại trang: tin còn đang gửi thành lỗi (yêu cầu đã mất); bản ghi cũ dạng chuỗi vẫn đọc được', () => {
  const m = dungMoiTruong();
  const p1 = m.pendChuanHoa({ t: 'a', m: 'a', s: 'dang', ts: Date.now(), k: 'k1' });
  assert.equal(p1.s, 'loi');
  assert.match(p1.err, /Tải lại trang/);
  const p2 = m.pendChuanHoa('chuỗi cũ');
  assert.equal(p2.t, 'chuỗi cũ');
  assert.equal(p2.s, 'loi');
  assert.ok(p2.k);
  const p3 = m.pendChuanHoa({ t: 'b', m: 'b', s: 'da', ts: Date.now(), k: 'k3' });
  assert.equal(p3.s, 'da');
});

test('dòng trạng thái: đang gửi không có nút; đã gửi có chữ ✓; lỗi có Thử lại và Sửa (chữ), chỉ Thử lại (file)', () => {
  const m = dungMoiTruong();
  const thu = () => {}; const sua = () => {};
  const dang = m.trangTinTao({ s: 'dang', k: 'x' }, thu, sua);
  assert.equal(dang.className, 'mst dang');
  assert.equal(dang.children[0].textContent, 'Đang gửi…');
  assert.equal(dang.children.length, 1);
  const da = m.trangTinTao({ s: 'da', k: 'x' }, thu, sua);
  assert.equal(da.children[0].textContent, '✓ Đã gửi');
  const loiChu = m.trangTinTao({ s: 'loi', k: 'x', err: 'hỏng' }, thu, sua);
  assert.equal(loiChu.children[0].textContent, '⚠ Chưa gửi được');
  assert.deepEqual(loiChu.children.slice(1).map((b) => b.textContent), ['Thử lại', 'Sửa']);
  assert.equal(loiChu.title, 'hỏng');
  assert.equal(loiChu.children[2].className, 'bo');
  const loiFile = m.trangTinTao({ s: 'loi', k: 'x' }, thu, null);
  assert.deepEqual(loiFile.children.slice(1).map((b) => b.textContent), ['Thử lại']);
});

test('Sửa đưa lại chữ gốc, bỏ phần trích dẫn [[tra_loi|...]]', () => {
  const m = dungMoiTruong();
  assert.equal(m.boTrichDan('[[tra_loi|Bot|câu cũ]]\nnội dung mới'), 'nội dung mới');
  assert.equal(m.boTrichDan('chỉ chữ'), 'chỉ chữ');
});

test('khung nhóm: tin chờ ghi số tin cùng nội dung lúc gửi; lịch sử có tin thì gỡ đúng một lần', () => {
  const lich = [{ by: 'chi', noi_dung: 'chào', at: 1 }];
  const m = dungMoiTruong({ lichSuNhom: lich });
  m.setLichSu(lich);
  const p = m.grpOutThem('G1', 'chào');
  assert.equal(p.c, 1, 'lịch sử đã có một "chào" của Hannah');
  assert.equal(p.s, 'dang');
  m.setLichSu([...lich, { by: 'chi', noi_dung: 'chào', at: 2 }]);
  m.grpLocOut('G1', [...lich, { by: 'chi', noi_dung: 'chào', at: 2 }]);
  assert.equal(m.grpOut().G1.length, 0, 'tin mới có trong lịch sử thì gỡ thẻ chờ');
});

test('khung nhóm: đếm đúng tin của Hannah và tin của agent (bỏ tin hệ thống)', () => {
  const m = dungMoiTruong();
  const ls = [
    { by: 'chi', noi_dung: 'a' },
    { by: 'bot', noi_dung: 'b' },
    { by: 'he-thong', noi_dung: 'a' },
    { by: 'chi', noi_dung: '  a  ' },
  ];
  assert.equal(m.grpDemNoi(ls, 'a'), 2);
  assert.equal(m.grpDemAgent(ls), 1);
});

test('khung nhóm: thử lại và sửa chỉ với tin đang lỗi', () => {
  const m = dungMoiTruong();
  const p = m.grpOutThem('G1', 'thử');
  m.grpThuLai('G1', p.k);
  assert.equal(m.grpOut().G1[0].s, 'dang', 'tin đang gửi không thể "thử lại" lần hai');
  m.grpOut().G1[0].s = 'loi';
  m.grpSua('G1', p.k);
  assert.equal(m.grpOut().G1.length, 0, 'Sửa gỡ tin lỗi khỏi khung để chữ quay về ô nhập');
});
