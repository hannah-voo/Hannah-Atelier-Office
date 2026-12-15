// Kiểm thử nút tải file trong tin trả lời (index.html: tepNut, bubble, lịch sử): file do tao_pptx tạo hiện thành nút tải ngay trong chat.
// Kiểm tra tĩnh cho đường nối, và chạy thử tepNut trên một DOM giả: link đúng thì có nút tải, link lạ thì bỏ qua, quá 24 giờ thì hiện là hết hạn.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const TEP_JS = HTML.slice(HTML.indexOf('// File do agent tạo (tao_pptx'), HTML.indexOf('function bubble('));

function taoDomGia() {
  const tao = (tag) => ({ tag, className: '', textContent: '', href: '', download: '', rel: '', style: {}, children: [], appendChild(c) { this.children.push(c); return c; } });
  return { createElement: tao };
}

function chayTepNut(d, list) {
  const doc = taoDomGia();
  const fn = new Function('document', 'Date', TEP_JS + '\nreturn tepNut;');
  // Date giả để kiểm soát "bây giờ": tepNut dùng Date.now() và Date.parse
  const tepNut = fn(doc, Date);
  tepNut(d, list);
  return d.children;
}

test('index.html có hàm tepNut, bubble nhận tham số tep, và lịch sử truyền m.tep', () => {
  assert.match(HTML, /function tepNut\(d,list\)\{/);
  assert.match(HTML, /function bubble\(text,mine,idx,isRead,model,backup,nha,at,tep\)/);
  assert.match(HTML, /bubble\(m\.content,m\.role==='user',i,rs\.has\(i\),m\.model,m\.backup,m\.nha,m\.at,m\.tep\);/);
  assert.match(HTML, /\}else\{d\.innerHTML=fmt\(text\);bindTw\(d\);\}if\(!mine\)tepNut\(d,tep\);/);
});

test('file hợp lệ thành nút tải có download đúng tên', () => {
  const d = { children: [], appendChild(c) { this.children.push(c); return c; } };
  const kq = chayTepNut(d, [{ ten: 'Bao-cao.pptx', url: 'https://worker.example.com/tep/abc123', het: new Date(Date.now() + 3600e3).toISOString() }]);
  assert.equal(kq.length, 1);
  assert.equal(kq[0].href, 'https://worker.example.com/tep/abc123');
  assert.equal(kq[0].download, 'Bao-cao.pptx');
  assert.equal(kq[0].className, 'tbtn ok');
  assert.match(kq[0].textContent, /Tải Bao-cao\.pptx/);
});

test('link không phải https tới /tep/ thì bỏ qua, không tạo nút', () => {
  const d = { children: [], appendChild(c) { this.children.push(c); return c; } };
  const kq = chayTepNut(d, [
    { ten: 'a.pptx', url: 'javascript:alert(1)' },
    { ten: 'b.pptx', url: 'http://worker.example.com/tep/abc' },
    { ten: 'c.pptx', url: 'https://worker.example.com/img/abc' },
    { ten: 'd.pptx', url: 'https://worker.example.com/tep/abc/../x' },
  ]);
  assert.equal(kq.length, 0);
});

test('file quá 24 giờ thì hiện là hết hạn, không có link', () => {
  const d = { children: [], appendChild(c) { this.children.push(c); return c; } };
  const kq = chayTepNut(d, [{ ten: 'cu.pptx', url: 'https://worker.example.com/tep/abc', het: new Date(Date.now() - 1000).toISOString() }]);
  assert.equal(kq.length, 1);
  assert.equal(kq[0].href, '');
  assert.match(kq[0].textContent, /hết hạn/);
});

test('không có trường tep thì không thêm gì', () => {
  const d = { children: [], appendChild(c) { this.children.push(c); return c; } };
  assert.equal(chayTepNut(d, undefined).length, 0);
});
