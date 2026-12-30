// Luồng thật của thẻ "Đang hoạt động / Đang rảnh": lấy đúng hàm renderStats trong index.html, chạy với state giống sau khi
// /agents_danh_sach và /viec đã trả về (agent id và owner cùng dạng mã như bq-08, việc chưa xong gắn qua owner).
// Dữ liệu dưới đây là mẫu rút gọn có cấu trúc giống Worker trả về, không phải dữ liệu thật của văn phòng.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const LICH = require(fileURLToPath(new URL('../lich.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

// Lấy đúng thân hàm renderStats từ index.html (không sửa, không viết lại)
function nguonRenderStats() {
  const bat = HTML.indexOf('function renderStats(){');
  if (bat < 0) throw new Error('không tìm thấy renderStats');
  return HTML.slice(bat, HTML.indexOf('\n}', bat) + 2);
}

// Chạy renderStats với DOM giả: mỗi id là một ô có textContent
function chayRenderStats(state) {
  const oSo = {};
  const ids = ['sAll', 'sRd', 'sHd', 'sRa'];
  // Ô giả: gán số sẽ thành chuỗi như trên DOM thật
  ids.forEach((id) => {
    oSo[id] = { _v: '', set textContent(v) { this._v = String(v); }, get textContent() { return this._v; } };
  });
  const ctx = { state, LICH, $: (id) => oSo[id] };
  vm.createContext(ctx);
  vm.runInContext(nguonRenderStats() + '\nrenderStats();', ctx);
  return Object.fromEntries(ids.map((id) => [id, oSo[id].textContent]));
}

// Danh sách agent như /agents_danh_sach (rút gọn)
const agents = ['bq-08', 'bq-10', 'bq-12', 'mka-18', 'mka-19', 'el-31', 'cmd-01'].map((id, i) => ({
  id, name: 'Agent ' + id, dept: id.split('-')[0] === 'cmd' ? 'cmd' : id.split('-')[0], status: 'ready', order: i,
}));

// Việc như /viec (worker/live/worker.js): owner là mã agent, status doing/done, raw là trạng thái gốc
const tasks = [
  { dept: 'bq', status: 'doing', raw: 'IN_PROGRESS', id: 'BQ-01', owner: 'bq-10', deadline: null, doneAt: null },
  { dept: 'bq', status: 'doing', raw: 'WAITING_REPLY', id: 'BQ-02', owner: 'bq-08', deadline: null, doneAt: null },
  { dept: 'mka', status: 'doing', raw: 'ASSIGNED', id: 'MKA-01', owner: 'mka-18', deadline: null, doneAt: null },
  { dept: 'mka', status: 'done', raw: 'COMPLETED', id: 'MKA-02', owner: 'mka-19', deadline: null, doneAt: '2026-12-10T10:00:00+07:00' },
  { dept: 'cmd', status: 'doing', raw: 'IN_PROGRESS', id: 'AT-09', owner: 'hannah', deadline: null, doneAt: null },
  { dept: 'el', status: 'done', raw: 'COMPLETED', id: 'EL-01', owner: 'el-31', deadline: null, doneAt: '2026-12-11T10:00:00+07:00' },
];

test('luồng thật: sau khi nạp /viec và /agents_danh_sach, thẻ đếm theo owner (bq-08 khớp id agent)', () => {
  const so = chayRenderStats({ agents, tasks, viecOk: true });
  assert.equal(so.sAll, '7');
  // Đang hoạt động: bq-10, bq-08, mka-18. Đang rảnh: bq-12, mka-19, el-31, cmd-01 (hannah không phải agent)
  assert.equal(so.sHd, '3');
  assert.equal(so.sRa, '4');
  assert.equal(Number(so.sHd) + Number(so.sRa), agents.length);
});

test('luồng thật: trước khi nạp xong /viec thì hai thẻ cuối hiện –, không hiện số sai', () => {
  const so = chayRenderStats({ agents, tasks: [], viecOk: false });
  assert.equal(so.sHd, '–');
  assert.equal(so.sRa, '–');
});

test('luồng thật: chưa có danh sách agent thì cả bốn thẻ hiện –', () => {
  const so = chayRenderStats({ agents: [], tasks, viecOk: true });
  assert.deepEqual(so, { sAll: '–', sRd: '–', sHd: '–', sRa: '–' });
});

test('index.html: renderCols gọi renderStats ngay đầu (vẽ lại dải thẻ mỗi khi danh sách việc đổi)', () => {
  const bat = HTML.indexOf('function renderCols(){');
  assert.match(HTML.slice(bat, bat + 200), /renderStats\(\);/);
});
