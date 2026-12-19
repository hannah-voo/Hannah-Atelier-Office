// Kiểm thử nút Duyệt/Không duyệt của nhóm trên Office (index.html: grpVeNut, grpBamNut, grpTaiNhom).
// Phần tĩnh: /nhom_xem trả nut_duyet và khung nhóm vẽ nó; bấm thì gửi POST /nhom_gui với nut { ma, chon }, không kèm noi_dung.
// Phần chạy: lấy đúng khối hàm từ index.html, chạy với DOM giả, kiểm tra nút ẩn sau khi bấm và hiện trạng thái đã chọn.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const NUT_START = HTML.indexOf('// Nút Duyệt/Không duyệt của nhóm đang chờ Hannah duyệt');
const NUT_END = HTML.indexOf("$('grpListClose').onclick", NUT_START);
const NUT_JS = HTML.slice(NUT_START, NUT_END);
// Đường gửi có cid dùng chung (nutGuiCid, laLoiMang) nằm trong khối core chat
const CID_JS = HTML.slice(HTML.indexOf('async function nutGuiCid('), HTML.indexOf('// Nút Yes/No (answer.nut'));
const LAI_JS = HTML.match(/const laLoiMang=.*\n/)[0];

test('khối nút Duyệt nằm trong index.html và có đủ hàm vẽ, bấm', () => {
  assert.ok(NUT_START > 0 && NUT_END > NUT_START, 'không thấy khối nút Duyệt của nhóm');
  assert.match(NUT_JS, /function grpVeNut\(nut\)\{/);
  assert.match(NUT_JS, /async function grpBamNut\(n,chon\)\{/);
});

test('/nhom_xem có nut_duyet thì khung nhóm vẽ nút; khung nhóm đọc d.nut_duyet sau mỗi lần tải', () => {
  assert.match(HTML, /const lichNhom=Array\.isArray\(d\.lich_su\)\?d\.lich_su:\[\];[\s\S]*?grpVeLog\(lichNhom\);grpVeNut\(d\.nut_duyet\|\|null\);/);
});

test('bấm gửi POST /nhom_gui với nut { ma, chon } kèm ma nhóm và cid, không gửi noi_dung', () => {
  assert.match(NUT_JS, /nutGuiCid\(c=>grpApi\(GRP_API\.gui,\{ma:n\.nhom,nut:\{ma:n\.ma,chon\},cid:c\}\),'nhut:'\+n\.nhom\+':'\+n\.ma\+':'\+chon\)/);
  assert.doesNotMatch(NUT_JS, /noi_dung/);
});

test('nút dùng lớp Yes/No có sẵn (tduyet, tbtn ok/no, nutKq); chữ từ máy chủ đưa vào bằng textContent', () => {
  assert.match(NUT_JS, /bar\.className='tduyet'/);
  assert.match(NUT_JS, /b\.className='tbtn '\+\(l\.chon==='yes'\?'ok':'no'\)/);
  assert.match(NUT_JS, /kq\.className='nutKq';kq\.textContent=n\.ket_qua/);
  assert.match(NUT_JS, /tieu\.textContent=!cc\?'Duyệt: việc đang chờ ở tin trên':\(\/\^duyệt\/i\.test\(cc\)\?cc:'Duyệt: '\+cc\.replace\(\/\^chưa làm\\s\*:\\s\*\/i,''\)\)/);
  assert.match(NUT_JS, /mt\.className='duyetMoTa';mt\.textContent='Duyệt thì agent làm việc này; Không duyệt thì dừng lại\.'/);
  assert.doesNotMatch(NUT_JS, /innerHTML/);
});

// ---- Chạy thật khối hàm với DOM giả ----

function taoDom() {
  const el = (tag) => {
    const e = {
      tag, className: '', textContent: '', type: '', disabled: false, onclick: null, children: [], _cha: null,
      appendChild(c) { c._cha = this; this.children.push(c); return c; },
      insertBefore(c, ref) { c._cha = this; const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; },
      remove() { if (this._cha) this._cha.children = this._cha.children.filter((x) => x !== this); this._cha = null; },
      querySelectorAll(sel) { const cls = sel.slice(1); return this.children.filter((c) => c.className.split(' ').includes(cls)); },
      get childElementCount() { return this.children.length; },
    };
    return e;
  };
  return { el, log: el('div') };
}

// Dựng khối hàm trong một hàm, có DOM giả, biến nhóm và grpApi/grpTaiNhom ghi lại lời gọi
function dungKhoi({ apiTraVe, apiLoi, cidTrang } = {}) {
  const dom = taoDom();
  const goi = [];
  const body = `
    const document = { createElement: (tag) => DOC.el(tag) };
    let grpMo = 'NH-7', pass = 'mk', grpLichSu = [];
    let grpNhom = {};
    const grpLaMinh = (m) => m.by === 'hannah';
    const GRP_API = { gui: '/nhom_gui' };
    const $ = (id) => (id === 'grpLog' ? LOG : null);
    // Đồng hồ giả: chờ 2 giây chạy ngay; hẹn giờ 25 giây (giới hạn chờ mạng) không bao giờ nổ
    const setTimeout = (fn, ms) => { if (ms < 25000) fn(); };
    const workerPost = async (path, payload) => { CALLS.push([path, payload]); return POLL(payload); };
    const grpApi = async (path, payload) => { CALLS.push([path, payload]); if (APILOI) throw new Error(APILOI); return APITRAVE; };
    const grpTaiNhom = (ma) => { TAI.push(ma); };
    ${LAI_JS}
    ${CID_JS}
    ${NUT_JS}
    return { grpVeNut, grpBamNut, grpNutTheo, setMo: (v) => { grpMo = v; }, setPass: (v) => { pass = v; }, setLich: (v) => { grpLichSu = v; } };
  `;
  const f = new Function('LOG', 'DOC', 'CALLS', 'TAI', 'APILOI', 'APITRAVE', 'POLL', body);
  const TAI = [];
  const poll = cidTrang || (() => ({ trang: 'khong' }));
  const POLL = (payload) => poll(payload);
  const api = f(dom.log, dom, goi, TAI, apiLoi || null, apiTraVe || { status: 'nhan', cid: 'x' }, POLL);
  return { ...api, log: dom.log, goi, TAI, el: dom.el };
}
const KQ_DUYET = { trang: 'xong', ket_qua: 'Đã duyệt. Các thành viên trao đổi trong nhóm.' };
const KQ_RA = { trang: 'xong', ket_qua: 'Đã không duyệt. Nhóm đã rã.' };

const NUT_SERVER = {
  ma: 'ABC123', cau_hoi: 'Duyệt cho nhóm trao đổi tiếp tục?',
  nut: [{ nhan: 'Duyệt', chon: 'yes' }, { nhan: 'Không duyệt', chon: 'no' }],
};

function theThe(log) {
  return log.children.filter((c) => c.className.split(' ').includes('grpNut'));
}
function cacNut(the) {
  const bar = the.children.find((c) => c.className === 'tduyet');
  return bar ? bar.children : [];
}

test('nút đang chờ: hai nút Duyệt (ok) và Không duyệt (no), cùng kiểu với Yes/No', () => {
  const k = dungKhoi();
  k.grpVeNut(NUT_SERVER);
  const the = theThe(k.log);
  assert.equal(the.length, 1);
  assert.equal(the[0].children[0].children[0].textContent, 'Duyệt cho nhóm trao đổi tiếp tục?');
  const nut = cacNut(the[0]);
  assert.deepEqual(nut.map((b) => b.textContent), ['Duyệt', 'Không duyệt']);
  assert.deepEqual(nut.map((b) => b.className), ['tbtn ok', 'tbtn no']);
  assert.ok(nut.every((b) => b.disabled === false));
});

test('bấm Duyệt: gửi nut { ma, chon } kèm cid tới /nhom_gui; sau đó thẻ biến mất, không hiện "Đã duyệt"', async () => {
  const k = dungKhoi({ cidTrang: () => KQ_DUYET });
  k.grpVeNut(NUT_SERVER);
  const n = k.grpNutTheo.ABC123;
  await k.grpBamNut(n, 'yes');
  assert.deepEqual(k.goi[0], ['/nhom_gui', { ma: 'NH-7', nut: { ma: 'ABC123', chon: 'yes' }, cid: 'nhut:NH-7:ABC123:yes' }]);
  assert.deepEqual(k.goi[1], ['/cid_trang', { cid: 'nhut:NH-7:ABC123:yes' }], 'kết quả đọc qua /cid_trang');
  assert.equal(theThe(k.log).length, 0, 'sau khi duyệt không còn thẻ duyệt trong khung nhóm');
  assert.deepEqual(k.TAI, ['NH-7'], 'tải lại khung nhóm sau khi bấm');
});

test('kết quả lỗi đã nhớ trên trang không chặn nút: máy chủ vẫn báo nút đang chờ thì hiện lại Duyệt/Không duyệt', () => {
  const k = dungKhoi();
  k.grpNutTheo.ABC123 = { ma: 'ABC123', nhom: 'NH-7', cau_hoi: NUT_SERVER.cau_hoi, lua: [{ nhan: 'Duyệt', chon: 'yes' }, { nhan: 'Không duyệt', chon: 'no' }], ket_qua: 'Nút này đã hết hạn hoặc đã dùng. Chưa lập nhóm.', dang: false };
  k.grpVeNut(NUT_SERVER);
  const the = theThe(k.log);
  assert.equal(the.length, 1);
  assert.equal(the[0].children.find((c) => c.className === 'nutKq'), undefined, 'không được hiện kết quả cũ');
  assert.deepEqual(cacNut(the[0]).map((b) => b.textContent), ['Duyệt', 'Không duyệt']);
});

test('bấm Không duyệt: gửi chon no; máy chủ báo nhóm rã thì hiện "Đã không duyệt"', async () => {
  const k = dungKhoi({ cidTrang: () => KQ_RA });
  k.grpVeNut(NUT_SERVER);
  await k.grpBamNut(k.grpNutTheo.ABC123, 'no');
  assert.deepEqual(k.goi[0][1].nut, { ma: 'ABC123', chon: 'no' });
  assert.equal(theThe(k.log).length, 0, 'sau khi không duyệt, thẻ biến mất');
});

test('sau khi duyệt, lần tải lại vẫn không vẽ lại thẻ (kể cả máy chủ còn trả nut cũ), và khi không còn nut thì không vẽ gì', async () => {
  const k = dungKhoi({ cidTrang: () => KQ_DUYET });
  k.grpVeNut(NUT_SERVER);
  await k.grpBamNut(k.grpNutTheo.ABC123, 'yes');
  k.grpVeNut(NUT_SERVER);
  assert.equal(theThe(k.log).length, 0, 'nut cũ còn trên máy chủ không được vẽ lại');
  k.grpVeNut(null);
  assert.equal(theThe(k.log).length, 0);
});

test('nhóm đã duyệt rồi (không còn nut_duyet, không có kết quả nhớ): khung nhóm không vẽ thẻ nào và không có nutKq', () => {
  const k = dungKhoi();
  k.grpVeNut(null);
  assert.equal(theThe(k.log).length, 0);
  assert.equal(k.log.children.filter((c) => c.className.includes('nutKq')).length, 0);
});

test('khi có giờ của nut (nut.at), thẻ đặt trước tin đầu tiên có giờ sau giờ đó, không ghim cuối', () => {
  const k = dungKhoi();
  k.setLich([{ at: '2026-12-05T02:40:00Z' }, { at: '2026-12-05T02:50:00Z' }]);
  const tin0 = { className: 'gm', dataset: { idx: '0' }, children: [], _cha: null };
  const tin1 = { className: 'gm', dataset: { idx: '1' }, children: [], _cha: null };
  k.log.children.push(tin0, tin1);
  k.grpVeNut({ ...NUT_SERVER, at: '2026-12-05T02:45:00Z' });
  const the = theThe(k.log);
  assert.equal(the.length, 1);
  assert.equal(k.log.children.indexOf(the[0]), 1, 'thẻ nằm giữa tin 0 (02:40) và tin 1 (02:50)');
});

test('không có giờ của nut thì thẻ nằm cuối khung như trước', () => {
  const k = dungKhoi();
  k.setLich([{ at: '2026-12-05T02:40:00Z' }]);
  const tin0 = { className: 'gm', dataset: { idx: '0' }, children: [], _cha: null };
  k.log.children.push(tin0);
  k.grpVeNut(NUT_SERVER);
  assert.equal(k.log.children[k.log.children.length - 1].className, 'gm grpNut');
});

test('lỗi khi gửi: không cho bấm lại, báo lỗi (tránh duyệt hai lần)', async () => {
  const k = dungKhoi({ apiLoi: 'nút duyệt này đã dùng hoặc nhóm không còn chờ duyệt' });
  k.grpVeNut(NUT_SERVER);
  await k.grpBamNut(k.grpNutTheo.ABC123, 'yes');
  const the = theThe(k.log);
  assert.equal(cacNut(the[0]).length, 0);
  assert.match(the[0].children.find((c) => c.className === 'nutKq').textContent, /^Chưa gửi được: nút duyệt này đã dùng/);
});

test('máy chủ báo lỗi qua /cid_trang: hiện "Chưa gửi được" kèm lý do, không cho bấm lại', async () => {
  const k = dungKhoi({ cidTrang: () => ({ trang: 'loi', loi: 'nhóm đã rã' }) });
  k.grpVeNut(NUT_SERVER);
  await k.grpBamNut(k.grpNutTheo.ABC123, 'yes');
  const the = theThe(k.log);
  assert.equal(cacNut(the[0]).length, 0);
  assert.equal(the[0].children.find((c) => c.className === 'nutKq').textContent, 'Chưa gửi được: nhóm đã rã. Xem khung nhóm trước khi thử lại.');
});

test('trong lúc đang gửi, nút bị khoá (không bấm được hai lần)', async () => {
  const k = dungKhoi({ cidTrang: () => KQ_DUYET });
  k.grpVeNut(NUT_SERVER);
  const n = k.grpNutTheo.ABC123;
  n.dang = true;
  k.grpVeNut(NUT_SERVER);
  const nut = cacNut(theThe(k.log)[0]);
  assert.ok(nut.every((b) => b.disabled === true));
  await k.grpBamNut(n, 'yes');
  assert.equal(k.goi.length, 0, 'bấm khi đang gửi không gửi thêm');
});

test('không có nut_duyet và chưa bấm gì thì không vẽ thẻ nào', () => {
  const k = dungKhoi();
  k.grpVeNut(null);
  assert.equal(theThe(k.log).length, 0);
});

test('nút của nhóm khác không hiện khi đang xem nhóm này', async () => {
  const k = dungKhoi({ cidTrang: () => KQ_DUYET });
  k.grpVeNut(NUT_SERVER);
  await k.grpBamNut(k.grpNutTheo.ABC123, 'yes');
  k.setMo('NH-8');
  k.grpVeNut(null);
  assert.equal(theThe(k.log).length, 0);
});

test('thẻ có tiêu đề "Duyệt: <việc>" và dòng giải thích; câu hỏi đã bắt đầu bằng Duyệt thì giữ nguyên', () => {
  const k = dungKhoi();
  k.grpVeNut({ ...NUT_SERVER, cau_hoi: 'Nhóm BQ-12 làm báo cáo' });
  const the = theThe(k.log)[0];
  assert.equal(the.children[0].children[0].textContent, 'Duyệt: Nhóm BQ-12 làm báo cáo');
  assert.equal(the.children[1].textContent, 'Duyệt thì agent làm việc này; Không duyệt thì dừng lại.');
  const k2 = dungKhoi();
  k2.grpVeNut(NUT_SERVER);
  assert.equal(theThe(k2.log)[0].children[0].children[0].textContent, 'Duyệt cho nhóm trao đổi tiếp tục?');
});

test('Hannah đã gõ Duyệt bằng chữ sau tin của agent (không có giờ): thẻ ẩn, không còn nút', () => {
  const k = dungKhoi();
  k.setLich([{ by: 'agent-a', noi_dung: 'chờ Hannah duyệt' }, { by: 'hannah', noi_dung: 'Duyệt' }]);
  k.grpVeNut(NUT_SERVER);
  assert.equal(theThe(k.log).length, 0);
});

test('Hannah gõ trước tin cuối của agent (không có giờ): thẻ vẫn hiện', () => {
  const k = dungKhoi();
  k.setLich([{ by: 'hannah', noi_dung: 'chào' }, { by: 'agent-a', noi_dung: 'chờ Hannah duyệt' }]);
  k.grpVeNut(NUT_SERVER);
  assert.equal(theThe(k.log).length, 1);
});

test('có giờ của nut: Hannah trả lời sau giờ đó thì ẩn; trả lời trước giờ đó thì vẫn hiện', () => {
  const k = dungKhoi();
  k.setLich([{ by: 'hannah', at: '2026-12-05T02:30:00Z', noi_dung: 'cũ' }, { by: 'hannah', at: '2026-12-05T03:00:00Z', noi_dung: 'Duyệt' }]);
  k.grpVeNut({ ...NUT_SERVER, at: '2026-12-05T02:45:00Z' });
  assert.equal(theThe(k.log).length, 0);
  const k2 = dungKhoi();
  k2.setLich([{ by: 'hannah', at: '2026-12-05T02:30:00Z', noi_dung: 'cũ' }]);
  k2.grpVeNut({ ...NUT_SERVER, at: '2026-12-05T02:45:00Z' });
  assert.equal(theThe(k2.log).length, 1);
});
