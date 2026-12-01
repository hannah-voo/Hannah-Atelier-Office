// Chạy: node --test prototype/hannah-atelier-office/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

function loadLogic() {
  const m = html.match(/<script id="app-logic">([\s\S]*?)<\/script>/);
  assert.ok(m, 'thiếu script#app-logic');
  const ctx = {};
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(m[1], ctx);
  return ctx.HAO;
}

const H = loadLogic();

test('dữ liệu mẫu: 4 tổ chức, 18 agent, đủ 4 trạng thái', () => {
  assert.equal(H.ORGS.length, 4);
  assert.equal(H.AGENTS.length, 18);
  const ids = new Set(H.AGENTS.map((a) => a.id));
  assert.equal(ids.size, H.AGENTS.length, 'id agent trùng');
  const c = H.statusCount(H.AGENTS);
  assert.equal(c.total, 18);
  for (const s of ['ready', 'waiting', 'idle', 'planned']) assert.ok(c[s] > 0, `thiếu trạng thái ${s}`);
  assert.equal(c.ready + c.waiting + c.idle + c.planned, 18);
});

test('mọi agent đều thuộc tổ chức và phòng ban hợp lệ', () => {
  for (const a of H.AGENTS) {
    assert.ok(H.ORG_BY[a.org], `org sai: ${a.name}`);
    assert.ok(H.DEPT_BY[a.dept], `dept sai: ${a.name}`);
    assert.equal(H.DEPT_BY[a.dept].org, a.org, `dept ${a.dept} không thuộc ${a.org}`);
  }
});

test('filterAgents: lọc theo tổ chức, phòng ban, trạng thái, tìm kiếm không dấu', () => {
  const byOrg = H.filterAgents(H.AGENTS, { org: 'asia' });
  assert.ok(byOrg.length > 0 && byOrg.every((a) => a.org === 'asia'));
  const byDept = H.filterAgents(H.AGENTS, { dept: 'data' });
  assert.ok(byDept.every((a) => a.dept === 'data'));
  const byStatus = H.filterAgents(H.AGENTS, { status: 'waiting' });
  assert.ok(byStatus.every((a) => a.status === 'waiting'));
  assert.equal(H.filterAgents(H.AGENTS, { status: 'all' }).length, 18);
  const search = H.filterAgents(H.AGENTS, { q: 'BAO GIA' });
  assert.ok(search.some((a) => a.name === 'Luna'), 'tìm "báo giá" không dấu phải ra Luna');
  const combo = H.filterAgents(H.AGENTS, { org: 'atelier', status: 'ready' });
  assert.deepEqual(Array.from(combo, (a) => a.id).sort(), ['nova', 'terra']);
  assert.equal(H.filterAgents(H.AGENTS, { q: 'khong-co-gi' }).length, 0);
});

test('readyRate và đếm trạng thái đúng với danh sách rỗng và có dữ liệu', () => {
  assert.equal(H.readyRate([]), 0);
  assert.equal(H.readyRate(H.AGENTS), Math.round((H.statusCount(H.AGENTS).ready / 18) * 100));
  assert.equal(H.statusCount([]).total, 0);
});

test('reduce: chọn agent đồng bộ tổ chức và phòng ban', () => {
  let s = H.reduce(H.DEFAULT_STATE, { agent: 'luna' });
  assert.equal(s.agent, 'luna');
  assert.equal(s.org, 'bachquang');
  assert.equal(s.dept, 'sales');
});

test('reduce: đổi tổ chức thì xóa agent và phòng ban của tổ chức cũ', () => {
  let s = H.reduce(H.DEFAULT_STATE, { agent: 'luna' });
  s = H.reduce(s, { org: 'asia' });
  assert.equal(s.agent, null);
  assert.equal(s.dept, null);
  assert.equal(s.org, 'asia');
});

test('reduce: chọn phòng ban tự suy ra tổ chức; phòng ban khác tổ chức bị bỏ', () => {
  let s = H.reduce(H.DEFAULT_STATE, { dept: 'media' });
  assert.equal(s.org, 'ember');
  s = H.reduce(s, { org: 'atelier' });
  assert.equal(s.dept, null);
});

test('reduce: agent không tồn tại bị bỏ, bỏ chọn bằng agent null', () => {
  let s = H.reduce(H.DEFAULT_STATE, { agent: 'khong-ton-tai' });
  assert.equal(s.agent, null);
  s = H.reduce(H.reduce(H.DEFAULT_STATE, { agent: 'nova' }), { agent: null });
  assert.equal(s.agent, null);
  assert.equal(s.org, 'atelier', 'bỏ chọn agent không được xóa tổ chức');
});

test('đồng bộ: lọc theo tổ chức rồi chọn agent khác tổ chức thì tổ chức đổi theo agent', () => {
  let s = H.reduce(H.DEFAULT_STATE, { org: 'ember' });
  s = H.reduce(s, { agent: 'nova' });
  assert.equal(s.org, 'atelier');
});

test('contrast: chữ chính và chữ phụ đạt 4,5:1 trên nền và thẻ (cả hai chế độ)', () => {
  const block = (sel) => {
    const re = new RegExp(sel.replace('.', '\\.') + '\\s*\\{([\\s\\S]*?)\\}');
    const m = html.match(re);
    assert.ok(m, 'thiếu khối ' + sel);
    const vars = {};
    for (const [, k, v] of m[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) vars[k] = v;
    return vars;
  };
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  for (const [name, sel] of [['tối', ':root'], ['sáng', 'body.light']]) {
    const v = block(sel);
    for (const bg of ['bg', 'card']) {
      assert.ok(ratio(v.ink, v[bg]) >= 4.5, `${name}: --ink trên --${bg} chưa đạt 4,5:1`);
      assert.ok(ratio(v.mut, v[bg]) >= 4.5, `${name}: --mut trên --${bg} chưa đạt 4,5:1`);
    }
    assert.ok(ratio(v.acc, v.card) >= 3, `${name}: --acc trên --card dưới 3:1 (chữ lớn)`);
  }
});

test('an toàn: không gọi CDN ngoài ngoài Google Fonts, không gọi API, không có three.js', () => {
  const scripts = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, [], 'không được có script src ngoài');
  const externals = [...html.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  for (const u of externals) assert.ok(u.startsWith('https://fonts.'), 'liên kết ngoài lạ: ' + u);
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|navigator\.sendBeacon/);
  assert.doesNotMatch(html, /importmap|three|WebGL/i, 'không còn cảnh 3D');
  assert.doesNotMatch(html, /chatFab|id="chat"|pinBar|replyBar|imgViewer|passModal/, 'không còn trợ lý Hannah');
});

test('dashboard dùng planet.png có sẵn trong repo', () => {
  assert.match(html, /<img class="planet" src="planet\.png"/);
  assert.ok(existsSync(new URL('./planet.png', import.meta.url)), 'thiếu planet.png');
});

test('tiêu đề hero lấy số agent từ dữ liệu mẫu', () => {
  assert.match(html, /<span id="heroCount">0<\/span> agent đã vào ca, sẵn sàng nhận việc/);
  assert.match(html, /\$\('heroCount'\)\.textContent = H\.AGENTS\.length/);
});
