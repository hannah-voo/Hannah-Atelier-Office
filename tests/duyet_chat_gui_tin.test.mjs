// Kiểm thử nút Duyệt/Không duyệt ở chat riêng (trường hợp ảnh 15:51) đi qua đường gửi chung guiChatTin.
// Nút Duyệt điền ô nhập rồi gọi requestSubmit; form gửi chat gọi guiChatTin, không có đường gửi riêng.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('nút Duyệt/Không duyệt trong tin chat: điền chatIn rồi gọi chatForm.requestSubmit (không gọi api trực tiếp)', () => {
  assert.match(HTML, /b\.onclick=\(\)=>\{bar\.querySelectorAll\('button'\)\.forEach\(x=>x\.disabled=true\);b\.classList\.add\('on'\);\$\('chatIn'\)\.value=msg;\$\('chatForm'\)\.requestSubmit\(\);\};return b;\};/);
  const khoi = HTML.slice(HTML.indexOf("const mk=(label,cls,msg)=>"), HTML.indexOf("d.appendChild(bar);}", HTML.indexOf("const mk=(label,cls,msg)=>")));
  assert.doesNotMatch(khoi, /api\(|workerPost\(|fetch\(/);
});

test('form gửi chat gọi guiChatTin(idGui,p,files) ở cuối, và mọi tin chat đều qua guiChatTin', () => {
  const iSubmit = HTML.indexOf("$('chatForm').onsubmit=async e=>{");
  const iKetThuc = HTML.indexOf('\n};', iSubmit);
  const khoi = HTML.slice(iSubmit, iKetThuc);
  assert.match(khoi, /guiChatTin\(idGui,p,files\);/);
  assert.doesNotMatch(khoi, /api\('\/chat'/);
  assert.doesNotMatch(khoi, /workerPost\('\/chat'/);
});

test('không còn đường gửi chat nào ngoài guiChatTin: mọi lời gọi /chat của tin nhắn đi qua guiChatMot', () => {
  const cacLoiGoi = HTML.match(/api\('\/chat',\{agent:id,message:/g) || [];
  assert.equal(cacLoiGoi.length, 1, 'chỉ guiChatMot gọi /chat cho tin nhắn');
  assert.match(HTML, /async function guiChatMot\(id,p,files\)\{/);
});
