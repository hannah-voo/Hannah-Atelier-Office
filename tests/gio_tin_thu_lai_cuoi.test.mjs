// Kiểm thử hai việc: (1) Thử lại tin "Chưa gửi được" của chat chuyển tin xuống cuối khung, giữ cùng cid (index.html: pendThuLai);
// (2) giờ gửi theo giờ Việt Nam: gioTinChuoi (00:23, khác ngày thì thêm dd/mm), hiện ở tin chat của Hannah và của agent.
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

const GIO_JS = khoi('function gioTinChuoi(', '// Giờ gửi của tin Hannah trong chat');
const DEM_JS = HTML.match(/const pendKhop=[^\n]*\n/)[0] + HTML.match(/const pendDem=[^\n]*\n/)[0];
const THULAI_JS = khoi('function pendThuLai(', 'function pendSua(');

// ---- Giờ Việt Nam ----

const gioTinChuoi = new Function(GIO_JS + '\nreturn gioTinChuoi;')();

test('giờ trong ngày hôm nay: chỉ HH:mm, theo giờ Việt Nam', () => {
  const hom = Date.parse('2026-12-05T02:00:00+07:00');
  assert.equal(gioTinChuoi(Date.parse('2026-12-05T00:23:00+07:00'), hom), '00:23');
  assert.equal(gioTinChuoi('2026-12-04T17:23:00Z', Date.parse('2026-12-04T23:00:00Z')), '00:23', 'UTC 17:23 là 00:23 hôm sau giờ Việt Nam, nên phải đổi ngày');
});

test('khác ngày hôm nay thì thêm ngày dd/mm; đổi ngày theo giờ Việt Nam, không theo UTC', () => {
  const hom = Date.parse('2026-12-05T10:00:00+07:00');
  assert.equal(gioTinChuoi(Date.parse('2026-12-04T23:45:00+07:00'), hom), '04/12 23:45');
  // 17:23 UTC ngày 4/12 = 00:23 ngày 5/12 giờ Việt Nam: khác ngày 4/12 (hôm nay nếu tính theo UTC) nên hiện 05/12
  assert.equal(gioTinChuoi('2026-12-04T17:23:00Z', Date.parse('2026-12-04T10:00:00Z')), '05/12 00:23');
});

test('tin cũ không có thời điểm hoặc thời điểm lỗi: không hiện giờ', () => {
  assert.equal(gioTinChuoi(undefined), '');
  assert.equal(gioTinChuoi(null), '');
  assert.equal(gioTinChuoi(''), '');
  assert.equal(gioTinChuoi('không phải ngày'), '');
});

test('lịch sử chat gửi thời điểm cho mọi tin: tin của Hannah và tin agent đều hiện giờ; tin không có giờ thì không', () => {
  assert.match(HTML, /function bubble\(text,mine,idx,isRead,model,backup,nha,at,tep\)\{/);
  assert.match(HTML, /d\.history\.forEach\(\(m,i\)=>\{pendVao\(i\);bubble\(m\.content,m\.role==='user',i,rs\.has\(i\),m\.model,m\.backup,m\.nha,m\.at,m\.tep\);\}\);/);
  assert.match(HTML, /if\(mine&&at\)\{d\.dataset\.at=String\(at\);const g=gioDong\(at\);if\(g\)d\.appendChild\(g\);\}/);
  assert.match(HTML, /if\(!mine&&\(model\|\|gioTinChuoi\(at\)\)\)\{/);
  assert.match(HTML, /ml\.textContent='🤖 '\+\[nhan,gioTinChuoi\(at\)\]\.filter\(Boolean\)\.join\(' · '\);/);
});

test('tin Đã gửi cuối của Hannah: giờ nằm cạnh trạng thái; tin đang gửi/chưa gửi cũng có giờ gửi', () => {
  assert.match(HTML, /const ngCuoiChat=\[\.\.\.log\.querySelectorAll\('\.m\.u'\)\]\.pop\(\);if\(ngCuoiChat&&!ngCuoiChat\.querySelector\('\.mst:not\(\.gio\)'\)\)\{const st=trangTinTao\(\{s:'da',k:''\},null,null,null,ngCuoiChat\.dataset\.at\);/);
  assert.match(HTML, /const pendMstChat=\(id,p\)=>trangTinTao\(p,.*,p\.ts\);/);
  assert.match(HTML, /\.mst time\.mgio\{white-space:nowrap\}/);
});

test('khung nhóm: giờ của mọi tin dùng cùng cách hiển thị gọn (gioTinChuoi)', () => {
  assert.match(HTML, /tm\.textContent=gioTinChuoi\(m\.at\);/);
  assert.match(HTML, /tm\.textContent=gioTinChuoi\(p\.ts\);/);
});

// ---- Thử lại: tin xuống cuối khung ----

function chayThuLai(p, hist) {
  const goi = { pendSet: [], guiChatTin: [], loadHist: 0 };
  const pendOut = { bq: [p] };
  const pendFileMem = {};
  const lastHistArr = { bq: hist };
  const chatA = { id: 'bq' };
  const lastSig = { bq: 'cu' };
  const $ = () => ({ scrollTop: 0 });
  const pendSet = (id, k, s) => { goi.pendSet.push([id, k, s]); p.s = s; delete p.err; };   // như pendSet thật: bỏ lỗi cũ
  const guiChatTin = (id, pp, files) => goi.guiChatTin.push([id, pp, files]);
  const loadHist = () => { goi.loadHist++; return Promise.resolve(); };
  const f = new Function('pendOut', 'pendFileMem', 'lastHistArr', 'chatA', 'lastSig', '$', 'pendSet', 'guiChatTin', 'loadHist',
    DEM_JS + THULAI_JS + '\nreturn pendThuLai;');
  f(pendOut, pendFileMem, lastHistArr, chatA, lastSig, $, pendSet, guiChatTin, loadHist)('bq', p.k);
  return { goi, lastSig };
}

test('Thử lại: tin chuyển xuống cuối (số tin lịch sử lúc gửi lại), giữ cùng cid, giờ là lúc bấm', () => {
  const hist = [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'x' }, { role: 'user', content: 'b' }, { role: 'assistant', content: 'y' }];
  const p = { t: 'b', m: 'b', k: 'cid-123', s: 'loi', n: 2, c: 0, ts: 1000, err: 'lỗi cũ' };
  const { goi, lastSig } = chayThuLai(p, hist);
  assert.equal(p.n, 4, 'tin phải nằm sau tin cuối của lịch sử');
  assert.equal(p.k, 'cid-123', 'giữ cùng cid để không gửi trùng');
  assert.ok(p.ts > 1000, 'giờ hiện là giờ bấm Thử lại');
  assert.equal(p.err, undefined);
  assert.deepEqual(goi.pendSet.map((x) => x[2]), ['dang']);
  assert.equal(goi.guiChatTin.length, 1);
  assert.equal(goi.guiChatTin[0][1], p);
  assert.equal(goi.loadHist, 1, 'vẽ lại khung để tin hiện ở cuối');
  assert.equal(lastSig.bq, undefined);
});

test('Thử lại khi tin không ở trạng thái lỗi thì không làm gì', () => {
  const p = { t: 'b', k: 'c', s: 'dang', n: 0, c: 0, ts: 1 };
  const { goi } = chayThuLai(p, [{ role: 'user', content: 'b' }]);
  assert.equal(p.n, 0);
  assert.equal(goi.guiChatTin.length, 0);
  assert.equal(goi.loadHist, 0);
});

test('Thử lại chỉ gọi tải lại khung khi đúng là chat đang mở (lastSig đã xoá cho chat này)', () => {
  const p = { t: 'b', k: 'c', s: 'loi', n: 0, c: 0, ts: 1 };
  const hist = [{ role: 'user', content: 'b' }];
  const { goi } = chayThuLai(p, hist);
  assert.equal(goi.loadHist, 1);
  assert.equal(p.c, 1, 'số tin cùng nội dung đã có trong lịch sử, để việc dọn tin chờ vẫn đúng');
});
