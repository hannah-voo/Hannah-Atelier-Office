// Kiểm thử bố cục danh sách nhóm (index.html: #grpList, renderGrpList, grpDong).
// Kiểm tra tĩnh trên mã nguồn: "Đang làm" đứng trước "Đã rã" có vạch tách, nhóm đã rã làm mờ và có nhãn,
// trên điện thoại khung chừa đáy bằng safe-area, và header danh sách giữ nguyên.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

test('danh sách nhóm: "Đang làm" đứng trước "Đã rã", mục sau có class sep (vạch tách và khoảng trống)', () => {
  assert.match(HTML, /\[\['Đang làm',g=>g\.trang_thai==='mo'\],\['Đã rã',g=>g\.trang_thai!=='mo'\]\]/);
  assert.match(HTML, /h\.className='grpSec'\+\(box\.childElementCount\?' sep':''\)/);
  assert.match(HTML, /\.grpSec\.sep\{margin-top:18px;padding-top:12px;border-top:1px dashed/);
});

test('nhóm đã rã làm mờ nhẹ, có viền nét đứt và nhãn "đã rã" trên chip', () => {
  assert.match(HTML, /\.grpRow\.ra\{opacity:\.6;border-style:dashed;/);
  assert.match(HTML, /c\.textContent=mo\?'đang làm':'đã rã'/);
  assert.match(HTML, /if\(!mo\)b\.setAttribute\('aria-label',\(grpTen\(g\)\|\|'Nhóm'\)\+' \(đã rã\)'\);/);
});

test('trên điện thoại khung danh sách chừa đáy bằng safe-area và padding, không sát mép', () => {
  assert.match(HTML, /@media \(max-width:640px\)\{#grpList\{left:8px;right:8px;bottom:calc\(env\(safe-area-inset-bottom,0px\) \+ 72px\);/);
  assert.match(HTML, /#grpList #grpRows\{padding-bottom:calc\(12px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(HTML, /name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/);
});

test('header danh sách nhóm giữ nguyên kiểu giống chat (không đổi nút × và tiêu đề)', () => {
  assert.match(HTML, /<div id="grpList"[^>]*><header><span>Nhóm<\/span><button id="grpListClose" type="button" class="gIc" title="Đóng" aria-label="Đóng"><svg/);
});
