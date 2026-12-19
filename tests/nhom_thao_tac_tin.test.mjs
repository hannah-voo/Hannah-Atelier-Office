// Kiểm thử mã nguồn: thanh thao tác của tin trong khung Nhóm (grpLog) gồm Sao chép, Trả lời, Ghim, giống chat thường.
// Kiểm tra: tin của agent và của Hannah có thanh nút (tin hệ thống thì không); Trả lời gửi kèm trích dẫn [[tra_loi|...]];
// Ghim lưu trên máy theo nhóm (vpd-ghim-nhom) và có thanh ghim #grpPinBar; icon lấy cùng đường vẽ với chat;
// CSS có cả nền sáng (body.light) và nền tối. Không kiểm tra hiển thị thật: đã chụp ở 390px và máy tính, sáng và tối, ghi trong mô tả PR.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Đoạn mã của một hàm (từ dòng khai báo tới dấu "}" ở đầu dòng kế tiếp)
function doan(ten) {
  const k = HTML.indexOf('function ' + ten + '(');
  assert.ok(k >= 0, 'thiếu hàm ' + ten);
  const ket = HTML.indexOf('\n}', k);
  return HTML.slice(k, ket + 2);
}

test('vùng khung Nhóm có thanh ghim và thanh trả lời, nằm đúng vị trí', () => {
  assert.match(HTML, /<div id="grpSum" hidden><\/div><div id="grpPinBar" hidden[^>]*>[\s\S]*?<div id="grpLog"><\/div>/);
  assert.match(HTML, /<form id="grpForm" hidden autocomplete="off"><div id="grpReplyBar" hidden><\/div><div id="grpMention" hidden><\/div>/);
  assert.match(HTML, /id="grpPinText"/);
  assert.match(HTML, /id="grpPinMore"/);
  assert.match(HTML, /id="grpPinUnpin"[^>]*>Bỏ ghim</);
});

test('tin của agent và của Hannah có thanh nút; tin hệ thống không có', () => {
  const log = doan('grpVeLog');
  assert.match(log, /const sys=m\.by==='he-thong';/);
  assert.match(log, /if\(!sys\)grpAddTools\(d,m,idx\);/);
});

test('thanh nút có đủ ba nút Sao chép, Trả lời, Ghim', () => {
  const tools = doan('grpAddTools');
  assert.match(tools, /title='Sao chép'/);
  assert.match(tools, /navigator\.clipboard\.writeText\(raw\)/);
  assert.match(tools, /title='Trả lời'/);
  assert.match(tools, /grpReplyTo=\{name:mine\?'Hannah':\(m\.ten\|\|m\.by\|\|''\),text:raw\}/);
  assert.match(tools, /pb\.className='pinb'/);
  assert.match(tools, /grpDoiGhim\(idx,text\)/);
});

test('nút Ghim và Sao chép dùng cùng đường vẽ icon với chat thường', () => {
  // Đường vẽ icon ở chat (addMsgTools) phải xuất hiện nguyên trong icon của nhóm
  for (const d of ['M5 15V5a2 2 0 0 1 2-2h10', 'M9 14 4 9l5-5', 'M4 9h11a5 5 0 0 1 5 5v5', 'M12 17v5', 'M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z']) {
    assert.ok(HTML.includes('d="' + d + '"'), 'thiếu đường vẽ chat ' + d);
  }
  const icon = doan('grpVeIcon');
  assert.match(icon, /createElementNS\(NS,'svg'\)/);
  assert.match(icon, /\['stroke-width','2'\]/);
});

test('Trả lời trong nhóm gửi kèm trích dẫn tin gốc (encodeReply) và xoá trả lời sau khi gửi', () => {
  const submit = HTML.slice(HTML.indexOf("$('grpForm').addEventListener('submit'"), HTML.indexOf("// Đầu khung: danh sách agent"));
  assert.match(submit, /if\(grpReplyTo\)noi=encodeReply\(grpReplyTo,noi\);/);
  assert.match(submit, /grpReplyTo=null;grpVeReply\(\);/);
  assert.match(HTML, /grpApi\(GRP_API\.gui,\{ma,noi_dung:p\.noi,cid:p\.k\}\)/);
});

test('tin đã gửi kèm trích dẫn hiện khối trích (.q) trong nhóm, như chat', () => {
  const noi = doan('grpVeNoi');
  assert.match(noi, /\/\^\\\[\\\[tra_loi\\\|\(\[\^\|\]\*\)\\\|\(\[\\s\\S\]\*\?\)\\\]\\\]\\n\?\(\[\\s\\S\]\*\)\$\//);
  assert.match(noi, /q\.className='q'/);
});

test('Esc huỷ trả lời trong nhóm; bấm Huỷ trả lời cũng bỏ trả lời', () => {
  assert.match(HTML, /if\(e\.key==='Escape'&&grpReplyTo\)\{e\.preventDefault\(\);grpReplyTo=null;grpVeReply\(\);return;\}/);
  assert.match(doan('grpVeReply'), /x\.onclick=\(\)=>\{grpReplyTo=null;grpVeReply\(\);\};/);
});

test('ghim nhóm lưu riêng trên máy theo mã nhóm, dùng logic ghim.js (không gửi máy chủ)', () => {
  assert.match(HTML, /const GRP_GHIM_KEY='vpd-ghim-nhom';/);
  const doi = doan('grpDoiGhim');
  assert.match(doi, /GHIM\.laGhim\(ds,idx\)/);
  assert.match(doi, /grpGhimAll\[ma\]=dang\?GHIM\.boGhim\(ds,idx\):GHIM\.themGhim\(ds,idx,text\)/);
  assert.match(doi, /grpLuuGhimAll\(\);grpVeGhim\(\);/);
  // Không có lệnh gửi ghim của nhóm lên máy chủ
  assert.doesNotMatch(HTML.slice(HTML.indexOf('function grpDoiGhim('), HTML.indexOf('function grpVeLog(')), /pin_set|dongBoGhim/);
});

test('thanh ghim nhóm: hiện tin ghim gần nhất, bấm để tới tin, ⋯ mở menu Bỏ ghim', () => {
  const bar = doan('grpVeGhim');
  assert.match(bar, /GHIM\.tachGhim\(ds\)\.hien/);
  assert.match(bar, /\$\('grpPinText'\)\.textContent=GHIM\.nhanDe/);
  assert.match(HTML, /\$\('grpPinBar'\)\.addEventListener\('click',e=>\{if\(e\.target\.closest\('#grpPinMore,#grpPinMenu'\)\)return;const c=GHIM\.tachGhim\(grpGhimHienTai\(\)\)\.hien;if\(c\)grpNhayTheoViTri\(c\.i\);\}\);/);
  assert.match(HTML, /\$\('grpPinUnpin'\)\.onclick=e=>\{e\.stopPropagation\(\);const c=GHIM\.ghimGanNhat\(grpGhimHienTai\(\)\);dongGmenu\(\);if\(c\)grpDoiGhim\(c\.i,''\);\};/);
});

test('mở/đóng nhóm xoá trả lời và ghim đang hiện, không để sót sang nhóm khác', () => {
  assert.match(doan('grpDongXem'), /grpReplyTo=null;grpVeReply\(\);grpLichSu=\[\];grpVeGhim\(\);/);
  assert.match(HTML, /grpLichSu=\[\];grpReplyTo=null;grpPinListMo=false;grpVeReply\(\);grpVeGhim\(\);/);
});

test('thanh nút của tin nhóm có kiểu sáng và tối, và không dùng màu của chat', () => {
  // Tối: mặc định của khung nhóm
  assert.match(HTML, /#grpLog \.gm \.mtb\{position:absolute;[^}]*background:rgba\(20,20,28,\.97\)/);
  assert.match(HTML, /#grpLog \.gm:hover \.mtb,#grpLog \.gm\.tb \.mtb\{display:flex\}/);
  // Sáng: khung nhóm có body.light
  assert.match(HTML, /body\.light #grpLog \.gm \.mtb\{background:#fff;/);
  assert.match(HTML, /body\.light #grpReplyBar\{/);
  assert.match(HTML, /body\.light #grpPinBar\{background:#fff;/);
  assert.match(HTML, /body\.light #grpPinMenu\{background:#fff;/);
  // Thanh ghim và thanh trả lời của chat không bị đổi
  assert.match(HTML, /#pinBar\{position:relative;display:flex;align-items:center;gap:8px;margin:8px 12px 0;/);
  assert.match(HTML, /#replyBar\{margin:0 96px 6px 12px;/);
});

test('chat thường giữ nguyên: thanh nút tin, Duyệt/Không duyệt, tóm tắt và thanh ghim', () => {
  assert.match(HTML, /function addMsgTools\(d,text,mine,idx\)\{/);
  assert.match(HTML, /'✅ Duyệt'/);
  assert.match(HTML, /'✖ Không duyệt'/);
  assert.match(HTML, /<div id="pinBar" hidden/);
  assert.match(HTML, /<div id="replyBar" hidden><\/div>/);
  assert.match(doan('grpVeLog'), /m\.tom_tat\?' tt':''/);
});

test('khung nhóm có danh sách ghim (mở từ menu ⋯, bỏ ghim từng tin) và nút ↓ xuống cuối như chat thường', () => {
  assert.match(HTML, /<div id="grpPinList" hidden>/);
  assert.match(HTML, /<button id="grpPinXemDS" type="button" hidden>Xem danh sách ghim<\/button>/);
  assert.match(HTML, /<div class="logwrap grpLogWrap"><div id="grpLog"><\/div><button type="button" id="grpJump" class="jump"[^>]*hidden>↓<\/button><\/div>/);
  assert.match(doan('grpVeDanhSachGhim'), /bo\.onclick=ev=>\{ev\.stopPropagation\(\);menu\.hidden=true;grpDoiGhim\(e\.i,''\);\};/);
  assert.match(doan('grpCapNhatJump'), /b\.hidden=!grpMo\|\|log\.scrollHeight-log\.scrollTop-log\.clientHeight<40;/);
});
