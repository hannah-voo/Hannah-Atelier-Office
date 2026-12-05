// Kiểm thử thẻ Duyệt trong tin chat riêng (index.html: tduyetVeTieu, tduyetKetQua, bubble).
// Thẻ có tiêu đề 'Duyệt: <việc>' và dòng giải thích; khi Hannah đã trả lời sau tin (bấm hoặc gõ chữ) thì khóa thành nhãn, không còn nút.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const HELPERS = HTML.slice(HTML.indexOf('// Thẻ duyệt trong tin chat'), HTML.indexOf('function bubble(text,mine,idx'));

function taoDom() {
  const el = (tag) => ({
    tag, className: '', textContent: '', children: [],
    append(...cs) { this.children.push(...cs); },
    appendChild(c) { this.children.push(c); return c; },
  });
  return { createElement: el };
}

function layHam() {
  const document = taoDom();
  return new Function('document', `${HELPERS}\nreturn { tduyetVeTieu, tduyetKetQua, tduyetTen, duyetKetQua, maViecTrongTin, tduyetTraLoi };`)(document);
}

test('khối helper nằm trong index.html', () => {
  assert.ok(HELPERS.length > 200, 'không thấy khối thẻ duyệt');
  assert.match(HELPERS, /function tduyetVeTieu\(d,text,id\)\{/);
  assert.match(HELPERS, /function tduyetKetQua\(d,daDuyet\)\{/);
});

test('tiêu đề lấy tên việc sau "Giao việc <mã>:" và có dòng giải thích', () => {
  const { tduyetVeTieu } = layHam();
  const d = { children: [], append(...cs) { this.children.push(...cs); } };
  tduyetVeTieu(d, 'Giao việc BQ-12: làm báo cáo tuần', 'BQ-12');
  assert.equal(d.children[0].textContent, 'Duyệt: làm báo cáo tuần');
  assert.equal(d.children[1].textContent, 'Duyệt thì agent làm việc này; Không duyệt thì dừng lại.');
});

test('không có tên việc thì tiêu đề dùng mã việc; không có cả mã thì ghi việc ở tin trên', () => {
  const { tduyetVeTieu } = layHam();
  const a = { children: [], append(...cs) { this.children.push(...cs); } };
  tduyetVeTieu(a, 'Chờ Hannah duyệt', 'BQ-12');
  assert.equal(a.children[0].textContent, 'Duyệt: BQ-12');
  const b = { children: [], append(...cs) { this.children.push(...cs); } };
  tduyetVeTieu(b, 'Chờ Hannah duyệt', '');
  assert.equal(b.children[0].textContent, 'Duyệt: việc đang chờ ở tin trên');
});

test('nhãn đã duyệt / đã không duyệt là chữ tĩnh, không có nút', () => {
  const { tduyetKetQua } = layHam();
  const d = { children: [], appendChild(c) { this.children.push(c); return c; } };
  tduyetKetQua(d, true);
  tduyetKetQua(d, false);
  assert.equal(d.children[0].textContent, '✅ Đã duyệt');
  assert.equal(d.children[0].className, 'tduyetKq ok');
  assert.equal(d.children[1].textContent, '✖ Đã không duyệt');
  assert.equal(d.children[1].className, 'tduyetKq no');
});

test('tiêu đề lấy đúng câu mô tả từ tin của agent: "Chưa làm:" và "Duyệt:"', () => {
  const { tduyetTen } = layHam();
  assert.equal(tduyetTen('Chưa làm: Gỡ việc A-34 khỏi danh sách theo dõi và nhắc việc', 'A-34'), 'Gỡ việc A-34 khỏi danh sách theo dõi và nhắc việc');
  assert.equal(tduyetTen('Duyệt: Gỡ việc A-34 khỏi danh sách theo dõi và nhắc việc', 'A-34'), 'Gỡ việc A-34 khỏi danh sách theo dõi và nhắc việc');
});

test('agent chỉ gửi mã: tiêu đề ghi mã kèm dòng đầu của tin, không lặp chữ "chờ Hannah duyệt"', () => {
  const { tduyetTen } = layHam();
  assert.equal(tduyetTen('Chờ Hannah duyệt A-34', 'A-34'), 'A-34');
  assert.equal(tduyetTen('A-34 · Gỡ việc khỏi danh sách\nchi tiết khác', 'A-34'), 'A-34 · Gỡ việc khỏi danh sách');
  assert.equal(tduyetTen('Chờ Hannah duyệt', ''), '');
});

test('duyetKetQua: "Duyệt A-34: làm task này ngay" là duyệt, "Không duyệt"/"Chưa duyệt" là không duyệt, còn lại không phải quyết định', () => {
  const { duyetKetQua } = layHam();
  assert.equal(duyetKetQua('Duyệt A-34: làm task này ngay'), true);
  assert.equal(duyetKetQua('✅ Duyệt A-34: làm task này ngay'), true);
  assert.equal(duyetKetQua('duyệt: làm việc đang chờ duyệt ở tin trên ngay'), true);
  assert.equal(duyetKetQua('Không duyệt A-34: không làm task này'), false);
  assert.equal(duyetKetQua('chưa duyệt'), false);
  assert.equal(duyetKetQua('ok làm đi'), null);
  assert.equal(duyetKetQua('Duyệtt A-34'), null);
});

test('tduyetTraLoi: gõ chữ duyệt đúng mã khóa thẻ; gõ mã khác không khóa; tin đang gửi cũng tính', () => {
  const { tduyetTraLoi } = layHam();
  const chay = (lich, cho, id, idx) => {
    const khoi = { lastHistArr: { c1: lich }, pendOut: { c1: cho }, chatA: { id: 'c1' }, boTrichDan: (t) => String(t).replace(/^\[\[tra_loi\|[^|]*\|[\s\S]*?\]\]\n?/, '') };
    const { tduyetTraLoi: f } = new Function(...Object.keys(khoi), `${HELPERS}\nreturn { tduyetTraLoi };`)(...Object.values(khoi)) ;
    return f(id, idx);
  };
  const agent = { role: 'assistant', content: 'Giao việc A-34: làm báo cáo' };
  assert.deepEqual(chay([agent, { role: 'user', content: 'Duyệt A-34: làm task này ngay' }], [], 'A-34', 0), { kq: true, daTra: true });
  assert.deepEqual(chay([agent, { role: 'user', content: 'Không duyệt A-34' }], [], 'A-34', 0), { kq: false, daTra: true });
  assert.deepEqual(chay([agent, { role: 'user', content: 'Duyệt B-2: việc khác' }], [], 'A-34', 0), { kq: null, daTra: false });
  assert.deepEqual(chay([agent], [{ m: 'Duyệt A-34: làm ngay' }], 'A-34', 0), { kq: true, daTra: true });
  assert.deepEqual(chay([agent], [], 'A-34', 0), { kq: null, daTra: false });
  assert.deepEqual(chay([agent, { role: 'user', content: 'hỏi thêm chút' }], [], 'A-34', 0), { kq: null, daTra: true });
});

test('bubble: thẻ khóa theo tduyetTraLoi (đúng mã), chỉ vẽ nút khi chưa có trả lời; bỏ phần trích dẫn trước khi xét', () => {
  const khoi = HTML.slice(HTML.indexOf("if(!tm&&/(chờ|cần) Hannah duyệt/i.test"), HTML.indexOf("w.append(im,d);$('chatLog')"));
  assert.match(khoi, /const tl=idx==null\?\{kq:null,daTra:false\}:tduyetTraLoi\(id,idx\);/);
  assert.match(khoi, /if\(tl\.kq!=null\)tduyetKetQua\(d,tl\.kq\);\s*else if\(!tl\.daTra\)\{const bar=document\.createElement\('div'\);bar\.className='tduyet';/);
  assert.match(HTML, /function tduyetTraLoi\(id,idx\)\{[\s\S]*?boTrichDan\(String\(m\.content\|\|''\)\)/);
});
