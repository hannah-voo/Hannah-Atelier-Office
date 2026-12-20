// Kiểm thử đồng bộ ghim tin nhóm lên máy chủ: dongBoGhimNhom gửi POST /nhom_pin_set (ma, k, t, who, on, pass),
// và khung nhóm (index.html) dùng đúng đường này, ghim của máy chủ là chuẩn khi không còn thao tác chờ.
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const GHIM = require(fileURLToPath(new URL('../ghim.js', import.meta.url)));
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const BASE = 'https://worker.example';

test('dongBoGhimNhom: gửi POST /nhom_pin_set với ma nhóm, k, t, who, on và pass, theo thứ tự', async () => {
  const goi = [];
  const fn = async (url, opt) => {
    goi.push({ url, body: JSON.parse(opt.body) });
    return { ok: true, status: 200, json: async () => ({ ok: true, pins: [{ k: 'a', t: '1', who: 'Lan' }] }) };
  };
  const hang = [{ k: 'a', t: '1', who: 'Lan', on: true }, { k: 'b', t: '', who: 'Hannah', on: false }];
  const r = await GHIM.dongBoGhimNhom(fn, BASE, 'mk', 'NH-001', hang);
  assert.equal(goi.length, 2);
  assert.equal(goi[0].url, BASE + '/nhom_pin_set');
  assert.deepEqual(goi[0].body, { pass: 'mk', ma: 'NH-001', k: 'a', t: '1', who: 'Lan', on: true });
  assert.equal(goi[1].body.on, false);
  assert.deepEqual(r.hang, []);
  assert.deepEqual(r.pins, [{ k: 'a', t: '1', who: 'Lan' }]);
});

test('dongBoGhimNhom: lỗi mạng giữ lại hàng chờ để gửi lần sau', async () => {
  const fn = async () => { throw new Error('mất mạng'); };
  const hang = [{ k: 'a', t: '1', who: 'Lan', on: true }];
  const r = await GHIM.dongBoGhimNhom(fn, BASE, 'mk', 'NH-001', hang);
  assert.deepEqual(r.hang, hang);
  assert.equal(r.pins, null);
});

test('dongBoGhim của agent vẫn gửi POST /pin_set với khoá agent', async () => {
  let url = '';
  let body = null;
  await GHIM.dongBoGhim(async (u, o) => { url = u; body = JSON.parse(o.body); return { ok: true, json: async () => ({ pins: [] }) }; }, BASE, 'mk', 'lan', [{ k: 'a', t: '1', who: 'x', on: true }]);
  assert.equal(url, BASE + '/pin_set');
  assert.equal(body.agent, 'lan');
  assert.equal(body.ma, undefined);
});

test('khung nhóm đẩy ghim lên máy chủ qua /nhom_pin_set và đọc pins từ /nhom_xem', () => {
  assert.match(HTML, /function grpDoiGhim\(idx,text\)\{[\s\S]*?grpLuuGhimCho\(\);grpDongBoGhim\(ma\);\s*\}/);
  assert.match(HTML, /GHIM\.dongBoGhimNhom\(fetch,WORKER_URL,pass,ma,hang\)/);
  assert.match(HTML, /if\(Array\.isArray\(d\.pins\)&&!\(grpGhimCho\[ma\]\|\|\[\]\)\.length&&\(grpGhimDoiLuc\[ma\]\|\|0\)<batDau\)/);
  // Thao tác thêm trong lúc gửi không bị xoá khi hàng được ghi lại
  assert.match(HTML, /const con=r\.hang\.concat\(\(grpGhimCho\[ma\]\|\|\[\]\)\.slice\(hang\.length\)\);/);
});
