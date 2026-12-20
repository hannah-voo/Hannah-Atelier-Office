// Kiểm thử thứ tự và khớp tin tạm của chat riêng (index.html: pendAdd, loadHist, startSt, pumpQueue)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const HTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('tin tạm lưu số tin lịch sử lúc gửi (n) để vẽ đúng chỗ theo thời gian', () => {
  assert.match(HTML, /const hs=lastHistArr\[id\]\|\|\[\];const p=\{t,m:m==null\?t:m,c:pendDem\(hs,t\),n:hs\.length,/);
});

test('loadHist vẽ tin tạm trước tin lịch sử có chỉ số >= lúc gửi, không dán cuối danh sách', () => {
  assert.match(HTML, /const pendQ=\(pendOut\[chatA\.id\]\|\|\[\]\)\.slice\(\);/);
  assert.match(HTML, /d\.history\.forEach\(\(m,i\)=>\{pendVao\(i\);bubble\(m\.content,/);
  assert.match(HTML, /q&&q\.n!=null&&q\.n<=i/);
  assert.match(HTML, /pendRender\(chatA\.id,pendQ\);/);
});

test('pendRender chỉ vẽ nốt các tin tạm còn lại, không vẽ lại tin đã vẽ theo thứ tự', () => {
  assert.match(HTML, /function pendRender\(id,q\)\{\(q\|\|pendOut\[id\]\|\|\[\]\)\.forEach/);
});

test('trạng thái đang làm của /status: theo dõi chat hỏi /status để hiện "đang trả lời" và tên việc đang làm', () => {
  const fn = HTML.slice(HTML.indexOf('async function theoDoiChat(id,p)'), HTML.indexOf('function danhDauDaNhan'));
  assert.match(fn, /const s=await api\('\/status',\{agent:id\}\)\.catch\(\(\)=>null\);/);
  assert.match(fn, /if\(st&&st\.t&&dangLam\[id\]\)\{dangTxt\[id\]=st\.t;chatWorkVe\(\);\}/);
});

test('tin gửi qua hàng đợi (chat): giữ thứ tự theo từng chat, và theo dõi kết quả qua cid sau khi máy chủ nhận', () => {
  const chuoi = HTML.slice(HTML.indexOf('function guiChatTin(id,p,files)'), HTML.indexOf('function danhDauChatLoi'));
  assert.match(chuoi, /chatChuoi\[id\]=\(chatChuoi\[id\]\|\|Promise\.resolve\(\)\)\.then\(\(\)=>guiChatMot\(id,p,files\)\)/);
  const mot = HTML.slice(HTML.indexOf('async function guiChatMot(id,p,files)'), HTML.indexOf('// Theo dõi một tin chat đến khi có kết quả'));
  assert.match(mot, /theoDoiChat\(id,p\);/);
});

test('chỉ có một dòng trạng thái đang làm: #chatWork; không có chữ đang làm nào ghi vào #chatNote', () => {
  assert.equal((HTML.match(/id="chatWork"/g) || []).length, 1);
  assert.doesNotMatch(HTML, /chatNote'\)\.textContent='[^']*(Đang làm|đang trả lời)/);
});

test('mạng rớt hoặc hết giờ sau khi gửi không đánh dấu "Chưa gửi được" ngay: hỏi lại theo cid', () => {
  const mot = HTML.slice(HTML.indexOf('async function guiChatMot(id,p,files)'), HTML.indexOf('// Theo dõi một tin chat đến khi có kết quả'));
  assert.match(mot, /if\(laLoiMang\(err\.message\)\)theoDoiChat\(id,p\);\s*else danhDauChatLoi\(id,p,err\.message\);/);
  assert.match(HTML, /const laLoiMang=m=>\/load failed\|failed to fetch\|networkerror\|quá lâu\|the network connection was lost\|cancelled\|timed out\/i\.test\(String\(m\|\|''\)\);/);
});


test('mỗi tin gửi (chat, Thử lại, nhóm) mang cid = khoá tin, để máy chủ bỏ qua tin trùng', () => {
  assert.match(HTML, /api\('\/chat',\{agent:id,message:p\.m,files,cid:p\.k\}\)/);
  assert.match(HTML, /grpApi\(GRP_API\.gui,\{ma,noi_dung:p\.noi,cid:p\.k,\.\.\.\(p\.f\?\{files:grpFileMem\[p\.k\]\}:\{\}\)\}\)/);
});

test('tin Chưa gửi được có nút Xoá (chat và nhóm) cùng kiểu với Thử lại, Sửa', () => {
  assert.match(HTML, /if\(bo\)\{const b3=document\.createElement\('button'\);b3\.type='button';b3\.className='bo';b3\.textContent='Xoá';/);
  assert.match(HTML, /const pendMstChat=\(id,p\)=>trangTinTao\(p,\(\)=>pendThuLai\(id,p\.k\),p\.f\?null:\(\)=>pendSua\(id,p\.k\),\(\)=>pendBo\(id,p\.k\),p\.ts\);/);
  assert.match(HTML, /trangTinTao\(p,\(\)=>grpThuLai\(ma,p\.k\),\(\)=>grpSua\(ma,p\.k\),\(\)=>grpBo\(ma,p\.k\)\)/);
  assert.match(HTML, /function pendBo\(id,k\)\{pendOut\[id\]=\(pendOut\[id\]\|\|\[\]\)\.filter\(x=>x\.k!==k\);delete pendFileMem\[k\];/);
});
