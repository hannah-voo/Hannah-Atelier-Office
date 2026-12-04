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

test('trạng thái đang làm của /status: chỉ cần agent đang làm (không cần có chữ), tin chuyển Đã gửi ngay', () => {
  assert.match(HTML, /const startSt=\(id,p\)=>\{stopSt\(\);/);
  assert.match(HTML, /const dangTr=!!st&&st\.done!==true&&!!\(st\.t\|\|st\.done===false\);/);
  assert.match(HTML, /if\(dangTr&&p&&p\.s==='dang'\)pendSet\(id,p\.k,'da'\);/);
});

test('tin gửi qua hàng đợi cũng được theo dõi và dừng theo dõi khi xong', () => {
  const pump = HTML.slice(HTML.indexOf('async function pumpQueue()'), HTML.indexOf('// Nút Yes/No'));
  assert.match(pump, /startSt\(it\.agent,it\.k\?/);
  assert.match(pump, /stopSt\(\);dangLamTang\(it\.agent,-1\);/);
});

test('chỉ có một dòng trạng thái đang làm: #chatWork; không có chữ đang làm nào ghi vào #chatNote', () => {
  assert.equal((HTML.match(/id="chatWork"/g) || []).length, 1);
  assert.doesNotMatch(HTML, /chatNote'\)\.textContent='[^']*(Đang làm|đang trả lời)/);
});

test('mạng rớt hoặc hết giờ sau khi gửi không đánh dấu "Chưa gửi được" ngay: theo dõi /status và lịch sử', () => {
  const catchBlock = HTML.slice(HTML.indexOf('const roiMang=laLoiMang(err.message);'), HTML.indexOf('finally{sending=false;stopSt();'));
  assert.match(catchBlock, /if\(roiMang\)\{[\s\S]*?pendTheoDoi\(idGui,p\);\s*\}else\{[\s\S]*?pendSet\(idGui,p\.k,'loi',err\.message\);/);
  assert.match(HTML, /const laLoiMang=m=>\/load failed\|failed to fetch\|networkerror\|quá lâu\|the network connection was lost\|cancelled\|timed out\/i\.test\(String\(m\|\|''\)\);/);
});

test('pendTheoDoi: chỉ báo "Chưa gửi được" sau 10 phút hoặc khi agent dừng mà tin không vào lịch sử', () => {
  const fn = HTML.slice(HTML.indexOf('async function pendTheoDoi(id,p)'), HTML.indexOf('let queueBusy=false;'));
  assert.match(fn, /10\*60\*1000/);
  assert.match(fn, /if\(st&&st\.t\)\{thayChay=true;hetChay=0;if\(p\.s==='dang'\)pendSet\(id,p\.k,'da'\);\}/);
  assert.match(fn, /pendDem\(h\.history,p\.t\)-\(p\.c\|\|0\)>0\)\{xacNhan=true;/);
  assert.match(fn, /if\(hetChay>=3&&\(thayChay\|\|!p\.ts\|\|Date\.now\(\)-p\.ts>90\*1000\)\)break;/);
  assert.match(fn, /pendSet\(id,p\.k,'loi',thayChay\?'Agent dừng mà chưa trả lời, bấm Thử lại':'Chưa thấy máy chủ nhận tin, bấm Thử lại'\)/);
  assert.match(fn, /finally\{pendDangTheo\.delete\(p\.k\);dangLamTang\(id,-1\);\}/);
});

test('mỗi tin gửi (lần đầu, hàng đợi, Thử lại) mang cid = khoá tin tạm, để máy chủ bỏ qua tin trùng', () => {
  assert.match(HTML, /api\('\/chat',\{message:encSend,files,cid:p\.k\}\)/);
  assert.match(HTML, /api\('\/chat',\{agent:it\.agent,message:it\.txt,files:it\.files,cid:it\.k\}\)/);
});

test('tin Chưa gửi được có nút Xoá (chat và nhóm) cùng kiểu với Thử lại, Sửa', () => {
  assert.match(HTML, /if\(bo\)\{const b3=document\.createElement\('button'\);b3\.type='button';b3\.className='bo';b3\.textContent='Xoá';/);
  assert.match(HTML, /const pendMstChat=\(id,p\)=>trangTinTao\(p,\(\)=>pendThuLai\(id,p\.k\),p\.f\?null:\(\)=>pendSua\(id,p\.k\),\(\)=>pendBo\(id,p\.k\)\);/);
  assert.match(HTML, /trangTinTao\(p,\(\)=>grpThuLai\(ma,p\.k\),\(\)=>grpSua\(ma,p\.k\),\(\)=>grpBo\(ma,p\.k\)\)/);
  assert.match(HTML, /function pendBo\(id,k\)\{pendOut\[id\]=\(pendOut\[id\]\|\|\[\]\)\.filter\(x=>x\.k!==k\);delete pendFileMem\[k\];sendQueue=sendQueue\.filter\(x=>x\.k!==k\);/);
});
