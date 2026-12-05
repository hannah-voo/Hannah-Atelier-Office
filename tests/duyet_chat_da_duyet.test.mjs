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
  return new Function('document', `${HELPERS}\nreturn { tduyetVeTieu, tduyetKetQua };`)(document);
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

test('bubble: khi có tin của Hannah sau tin agent thì không vẽ nút; chỉ nhận duyệt/không duyệt ở đầu câu (bỏ phần trích dẫn)', () => {
  const khoi = HTML.slice(HTML.indexOf("let tm=String(text).match(/Giao việc"), HTML.indexOf("w.append(im,d);$('chatLog')"));
  assert.match(khoi, /const traLoi=\(lastHistArr\[chatA&&chatA\.id\]\|\|\[\]\)\.slice\(\(idx==null\?1e9:idx\)\+1\)\.find\(m=>m\.role==='user'\);/);
  assert.match(khoi, /if\(traLoi\)\{[\s\S]*?\}else\{const bar=document\.createElement\('div'\);bar\.className='tduyet';/);
  assert.match(khoi, /const tl=boTrichDan\(String\(traLoi\.content\|\|''\)\)\.trim\(\);/);
  assert.match(khoi, /if\(\/không\\s\*duyệt\|chưa\\s\*duyệt\/i\.test\(tl\)\)tduyetKetQua\(d,false\);/);
  assert.match(khoi, /else if\(\/\^\(✅\\s\*\)\?duyệt\\b\/i\.test\(tl\)\)tduyetKetQua\(d,true\);/);
});
