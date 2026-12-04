// Kiểm thử: chỉ có một chỉ báo "agent đang trả lời" trong chat riêng, ở #chatWork ngay trên ô nhập.
// Không còn ghi chữ đang làm vào #chatNote (trước đây trùng với #chatWork: "Đang trả lời Hannah…" và "X đang trả lời · …").
// Kiểm tra tĩnh trên mã nguồn; kiểm tra hiển thị trên điện thoại và máy tính, sáng và tối được ghi trong mô tả PR.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const CHAT_JS = HTML.slice(HTML.indexOf("$('chatForm').onsubmit=async e=>"), HTML.indexOf('// ---- Thông báo đẩy'));
const QUEUE_JS = HTML.slice(HTML.indexOf('// Gửi tin xếp hàng ngầm'), HTML.indexOf('// Nút Yes/No (answer.nut'));

test('không ghi chữ đang làm vào #chatNote trong toàn bộ mã chat', () => {
  assert.doesNotMatch(CHAT_JS, /chatNote'\)\.textContent='👾 Đang/);
  assert.doesNotMatch(CHAT_JS, /👀 Đã nhận|👾 Đang làm/);
  assert.doesNotMatch(QUEUE_JS, /👾 Đang gửi tin xếp hàng/);
  assert.doesNotMatch(HTML, /👾 Đang '\+s\.status\.t/);
});

test('trạng thái của agent (/status) vẫn đưa vào chỉ báo #chatWork', () => {
  assert.match(HTML, /dangTxt\[id\]=st\.t;chatWorkVe\(\);/);
  assert.match(HTML, /function chatWorkVe\(\)\{const w=\$\('chatWork'\)/);
});

test('#chatWork đứng ngay trên ô nhập và là chỉ báo đang làm duy nhất của chat', () => {
  assert.match(HTML, /<div class="work" id="chatWork" role="status" hidden>[\s\S]*?<\/div><form id="chatForm">/);
  assert.equal((HTML.match(/id="chatWork"/g) || []).length, 1);
});

test('tin chuyển sang Đã gửi khi agent bắt đầu trả lời (poll /status), không đợi POST /chat xong', () => {
  assert.match(HTML, /if\(dangTr&&p&&p\.s==='dang'\)pendSet\(id,p\.k,'da'\);/);
  // Không đợi có chữ trạng thái: agent đang làm (status khác done) là đủ để báo đã nhận
  assert.doesNotMatch(HTML, /s\.status\.t\)\{/);
  // Tin đang gửi trong hàng đợi cũng được theo dõi như tin gửi thường
  assert.match(HTML, /startSt\(it\.agent,/);
  // Chỉ "Chưa gửi được" khi lỗi thật: nhánh lỗi là nhánh duy nhất đặt 'loi' cho lần gửi thường
  assert.equal((CHAT_JS.match(/pendSet\(idGui,p\.k,'loi'/g) || []).length, 1);
});
