// Kiểm thử Kho lưu trữ: logic thuần trong kho.js (ngày theo giờ Việt Nam, tách ảnh/link/file, gom theo ngày)
// và cách nối vào index.html (nút mở kho ở chat riêng và nhóm, ba tab, menu ảnh, xem tin nhắn gốc).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const KHO = require(fileURLToPath(new URL('../kho.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Thân một hàm trong index.html (từ "function ten(" đến hàm kế tiếp cùng cấp)
function khoHam(ten) {
  const bat = HTML.search(new RegExp('(^|\\n)(async )?function ' + ten + '\\('));
  assert.ok(bat >= 0, 'thiếu hàm ' + ten);
  const sau = HTML.indexOf('\nfunction ', bat + 10);
  const sau2 = HTML.indexOf('\nasync function ', bat + 10);
  const cuoi = [sau, sau2].filter((x) => x > 0).sort((a, b) => a - b)[0] || HTML.length;
  return HTML.slice(bat, cuoi);
}

const VN = (s) => Date.parse(s + '+07:00');
const BAY_GIO = VN('2026-12-22T09:00:00');

test('nhãn ngày theo giờ Việt Nam: "Ngày 21 Tháng 12", thêm năm khi khác năm hiện tại', () => {
  assert.equal(KHO.nhanNgay(VN('2026-12-21T10:00:00'), BAY_GIO).nhan, 'Ngày 21 Tháng 12');
  assert.equal(KHO.nhanNgay(VN('2025-12-03T09:30:00'), BAY_GIO).nhan, 'Ngày 3 Tháng 12 2025');
  assert.equal(KHO.nhanNgay(null, BAY_GIO), null);
  assert.equal(KHO.nhanNgay('không phải ngày', BAY_GIO), null);
});

test('giờ UTC 18:00 ngày 20 là 01:00 ngày 21 theo giờ Việt Nam nên thuộc ngày 21', () => {
  assert.equal(KHO.nhanNgay(Date.parse('2026-12-20T18:00:00Z'), BAY_GIO).nhan, 'Ngày 21 Tháng 12');
});

test('gom theo ngày: mới nhất trước, mỗi ngày một nhóm, mục không có ngày nằm nhóm cuối', () => {
  const mucs = [
    { ten: 'cu.png', at: VN('2026-12-19T10:00:00') },
    { ten: 'moi.png', at: VN('2026-12-21T08:00:00') },
    { ten: 'khong-ngay.png', at: null },
    { ten: 'hom-qua-1.png', at: VN('2026-12-20T09:00:00') },
    { ten: 'hom-qua-2.png', at: VN('2026-12-20T20:00:00') }
  ];
  const g = KHO.gomTheoNgay(mucs, BAY_GIO);
  assert.deepEqual(g.map((x) => x.nhan), ['Ngày 21 Tháng 12', 'Ngày 20 Tháng 12', 'Ngày 19 Tháng 12', '']);
  assert.deepEqual(g[1].items.map((x) => x.ten), ['hom-qua-2.png', 'hom-qua-1.png'], 'trong ngày: mới trước');
});

test('tách tin: tên file đính kèm, ảnh đứng một dòng và link khác; trích dẫn trả lời không bị tính', () => {
  const nd = KHO.tachNoiDung('[[tra_loi|Minh|xem https://example.com/cu]]\n[đính kèm: a.png, bang.xlsx]\nẢnh:\nhttps://example.com/img/abc123\nXem https://docs.example.com/x, nhé.');
  assert.deepEqual(nd.ten, ['a.png', 'bang.xlsx']);
  assert.deepEqual(nd.anh, ['https://example.com/img/abc123']);
  assert.deepEqual(nd.link, ['https://docs.example.com/x']);
});

test('tách tin: link trùng trong một tin chỉ tính một lần; tin rỗng không có gì', () => {
  assert.deepEqual(KHO.tachNoiDung('https://a.example/x và https://a.example/x').link, ['https://a.example/x']);
  assert.deepEqual(KHO.tachNoiDung(null), { ten: [], anh: [], link: [] });
});

test('laAnh nhận đúng đuôi ảnh và không nhận file khác', () => {
  assert.equal(KHO.laAnh('anh.JPG'), true);
  assert.equal(KHO.laAnh('anh.heic'), true);
  assert.equal(KHO.laAnh('bao-cao.pdf'), false);
  assert.equal(KHO.laAnh(''), false);
});

test('chữ hiện cho link: bỏ http(s):// và dấu / cuối', () => {
  assert.equal(KHO.tenLink('https://example.com/bao-cao/'), 'example.com/bao-cao');
});

test('index.html nạp kho.js trước script chính', () => {
  const kho = HTML.indexOf('<script src="kho.js"></script>');
  const chinh = HTML.indexOf('<script type="module">');
  assert.ok(kho > 0 && chinh > kho, 'kho.js phải nạp trước script chính');
});

test('nút Kho lưu trữ có trong thanh tiêu đề của cả chat riêng và nhóm', () => {
  assert.match(HTML, /<button id="chatKho" type="button" class="khoBtn" title="Kho lưu trữ" aria-label="Kho lưu trữ"/);
  assert.match(HTML, /<button id="grpKho" type="button" class="khoBtn" title="Kho lưu trữ" aria-label="Kho lưu trữ"/);
  assert.match(HTML, /\$\('chatKho'\)\.onclick=/);
  assert.match(HTML, /\$\('grpKho'\)\.onclick=/);
});

test('kho có đúng ba tab Ảnh/Video, Files, Links và tiêu đề Kho lưu trữ', () => {
  const kho = HTML.slice(HTML.indexOf('<div id="kho"'), HTML.indexOf('<div id="chat" hidden>'));
  assert.match(kho, /id="khoTabAnh"[^>]*>Ảnh\/Video</);
  assert.match(kho, /id="khoTabFile"[^>]*>Files</);
  assert.match(kho, /id="khoTabLink"[^>]*>Links</);
  assert.match(kho, /<b>Kho lưu trữ<\/b>/);
});

test('ảnh xếp lưới theo ngày, tự chia cột theo bề rộng khung (3 cột trên điện thoại)', () => {
  assert.match(HTML, /\.kho-grid\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(100px,1fr\)\)/);
  const ve = khoHam('khoVe');
  assert.match(ve, /KHO\.gomTheoNgay\(list\)/);
  assert.match(ve, /kho-day/);
  assert.match(ve, /kho-grid/);
});

test('bấm ảnh mở xem lớn bằng trình xem có sẵn; giữ bấm hoặc ⋯ mở menu', () => {
  const tile = khoHam('khoTile');
  assert.match(tile, /window\.xemAnhLon\(im\.src,im\.alt\)/);
  assert.match(tile, /setTimeout\(\(\)=>\{lpT=null;lpDa=true;khoMoMenu\(w,it\);\},500\)/);
  assert.match(tile, /more\.onclick=e=>\{e\.stopPropagation\(\);khoMoMenu\(w,it\);\}/);
  assert.match(tile, /addEventListener\('contextmenu'/);
});

test('menu ảnh có đúng bốn mục: Copy, Chia sẻ, Lưu về máy, Xem tin nhắn gốc', () => {
  const menu = khoHam('khoMoMenu');
  const thu = ['Copy', 'Chia sẻ', 'Lưu về máy', 'Xem tin nhắn gốc'];
  let vt = -1;
  for (const t of thu) {
    const i = menu.indexOf("'" + t + "'");
    assert.ok(i > vt, 'thiếu hoặc sai thứ tự mục ' + t);
    vt = i;
  }
});

test('Xem tin nhắn gốc: đóng kho, nhảy tới tin và tô sáng; chat dùng nhayToi, nhóm dùng grpHienTin', () => {
  const goc = khoHam('khoXemGoc');
  assert.match(goc, /khoDong\(\);/);
  assert.match(goc, /nhayToi\(idx\)/);
  assert.match(goc, /grpHienTin\(el\)/);
  assert.match(goc, /\.m\[data-idx="'\+idx\+'"\]/);
  assert.match(goc, /\.gm\[data-idx="'\+idx\+'"\]/);
});

test('kho đóng khi đóng hoặc thu nhỏ chat, đổi agent, đóng nhóm; làm mới khi lịch sử đổi', () => {
  assert.match(HTML, /\$\('chatClose'\)\.onclick=\(\)=>\{khoDong\(\);/);
  assert.match(HTML, /\$\('chatMin'\)\.onclick=\(\)=>\{khoDong\(\);/);
  assert.match(HTML, /function openChat\(a\)\{\n  khoDong\(\);/);
  assert.match(HTML, /function grpDongXem\(\)\{khoDong\(\);/);
  assert.match(HTML, /updateJump\(\);\n  khoLamMoi\(\);\n\}/);
  assert.match(HTML, /grpVeWork\(\);\n  khoLamMoi\(\);\n\}/);
});

test('ảnh và file lấy từ máy chủ đưa vào bằng textContent hoặc thuộc tính, không dùng innerHTML cho dữ liệu', () => {
  const block = HTML.slice(HTML.indexOf('// ---------- Kho lưu trữ'), HTML.indexOf('$(\'chatKho\').onclick'));
  assert.doesNotMatch(block, /innerHTML/);
  assert.match(block, /nd\.textContent=KHO\.tenLink\(it\.url\)/);
});

test('tải về ảnh khác gốc lấy thành blob trước, không để trang chính điều hướng đi', () => {
  const tai = khoHam('khoTaiVe');
  assert.match(tai, /createObjectURL\(await \(await fetch\(u\)\)\.blob\(\)\)/);
  assert.match(tai, /window\.open\(u,'_blank','noopener'\)/);
});
