// Kiểm tra nội dung thông báo đẩy (tiêu đề, dòng việc, đoạn đầu câu trả lời), nội dung toast,
// đường đi payload trong sw.js, và độ tương phản của toast trong index.html (>= 4.5:1).
// Chỉ đọc file trong repo này, không gọi mạng (fetch được giả lập).
// Chạy từ thư mục gốc repo: node --test tests/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const TB = require(fileURLToPath(new URL('../thong_bao.js', import.meta.url)));
const SRC_TB = readFileSync(fileURLToPath(new URL('../thong_bao.js', import.meta.url)), 'utf8');
const SRC_SW = readFileSync(fileURLToPath(new URL('../sw.js', import.meta.url)), 'utf8');
const HTML = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
// Danh sách agent không còn nằm trong repo; test chỉ cần một agent mẫu cho các giả lập bên dưới.
const AGENTS = [{ id: 'cmd-01', name: 'Nova' }];

// --- Tiêu đề, dòng việc, đoạn đầu câu trả lời ---

test('tiêu đề giữ dạng "<tên> - Claude finished"', () => {
  assert.equal(TB.tieuDe('cmd-01', 'Nova'), 'Nova - Claude finished');
});

test('body có dòng việc rồi đoạn đầu câu trả lời, cách nhau bằng xuống dòng', () => {
  assert.equal(
    TB.noiDungThongBao('Migration', 'Đã chạy xong phase4_collections trên Neon dev.'),
    'Migration\nĐã chạy xong phase4_collections trên Neon dev.'
  );
});

test('thiếu việc hoặc câu trả lời thì body chỉ còn phần có, và không có cả hai thì dùng câu mặc định', () => {
  assert.equal(TB.noiDungThongBao('Migration', ''), 'Migration');
  assert.equal(TB.noiDungThongBao('', 'Xong rồi.'), 'Xong rồi.');
  assert.equal(TB.noiDungThongBao('', ''), 'Có tin mới từ agent 💬');
});

test('dòng việc quá dài bị cắt tới 80 ký tự và có dấu …; khoảng trắng được rút gọn', () => {
  const dai = 'a'.repeat(200);
  const ketQua = TB.noiDungThongBao(dai, '');
  assert.equal(ketQua.length, 80);
  assert.ok(ketQua.endsWith('…'));
  assert.equal(TB.tomTat('  nhiều   khoảng\n\ttrắng  ', 80), 'nhiều khoảng trắng');
});

test('đoạn câu trả lời quá dài bị cắt tới 160 ký tự', () => {
  const ketQua = TB.noiDungThongBao('', 'b '.repeat(300));
  assert.ok(ketQua.length <= 160);
  assert.ok(ketQua.endsWith('…'));
});

test('tùy chọn thông báo: requireInteraction, không có nút hành động, body theo việc và câu trả lời', () => {
  const o = TB.tuyChonThongBao({ chu_de: 'Migration', tra_loi: 'Xong.' });
  assert.equal(o.requireInteraction, true);
  assert.equal(o.actions, undefined);
  assert.equal(o.body, 'Migration\nXong.');
  assert.equal(o.tag, 'atelier-msg');
});

test('tùy chọn không có dữ liệu vẫn có body mặc định và không có nút hành động', () => {
  const o = TB.tuyChonThongBao();
  assert.equal(o.body, 'Có tin mới từ agent 💬');
  assert.equal(o.requireInteraction, true);
});

// --- Toast trong app ---

test('toast: tiêu đề "<tên> vừa trả lời", thân gồm việc và đoạn đầu câu trả lời', () => {
  assert.deepEqual(TB.noiDungToast('Vesta', 'Duyệt bản tự khai', '[Từ Nova] Hannah đã chính thức duyệt'), {
    title: 'Vesta vừa trả lời',
    body: 'Duyệt bản tự khai\n[Từ Nova] Hannah đã chính thức duyệt',
  });
});

test('toast không có tên agent thì dùng "Agent"', () => {
  assert.equal(TB.noiDungToast(null, '', 'Xong').title, 'Agent vừa trả lời');
});

// --- Tin mới nhất của agent cho thông báo "tin nhắn mới" ---

test('tinAgentMoiNhat: bỏ tin của owner, lấy tin trả lời của agent có giờ mới nhất (không phải tin cũ)', () => {
  const history = [
    { role: 'user', content: 'Việc cũ của chị', at: 1000 },
    { role: 'assistant', content: 'Trả lời cũ', at: 2000 },
    { role: 'user', content: 'Chị nhắn thêm sau đó', at: 5000 },
    { role: 'assistant', content: 'Tin mới của agent', at: 6000 },
  ];
  assert.equal(TB.tinAgentMoiNhat(history).content, 'Tin mới của agent');
});

test('tinAgentMoiNhat: tin cuối của owner không bị lấy; không có tin agent hoặc danh sách hỏng thì null', () => {
  assert.equal(TB.tinAgentMoiNhat([{ role: 'assistant', content: 'A' }, { role: 'user', content: 'Owner' }]).content, 'A');
  assert.equal(TB.tinAgentMoiNhat([{ role: 'user', content: 'Chỉ có owner' }]), null);
  assert.equal(TB.tinAgentMoiNhat(undefined), null);
});

test('tinAgentMoiNhat: không có giờ thì lấy tin agent đứng sau cùng', () => {
  const history = [
    { role: 'assistant', content: 'Cũ' },
    { role: 'user', content: 'Owner' },
    { role: 'assistant', content: 'Mới' },
  ];
  assert.equal(TB.tinAgentMoiNhat(history).content, 'Mới');
});

test('pollThreads (index.html): thông báo chỉ dùng tin agent mới nhất, không đưa việc hay tin của owner vào', () => {
  const bat = HTML.indexOf('async function pollThreads(){');
  assert.ok(bat >= 0, 'không tìm thấy pollThreads');
  const js = HTML.slice(bat, HTML.indexOf('\nasync function api(', bat));
  assert.doesNotMatch(js, /lastU/, 'không được lấy tin của owner');
  assert.doesNotMatch(js, /lastA/, 'không được lấy tin cuối theo cách cũ');
  assert.match(js, /ThongBao\.tinAgentMoiNhat\(d\.history\)/);
  assert.match(js, /noiDungToast\(a\?a\.name:'Agent', '', tinMoi\?String\(tinMoi\.content\|\|''\):''\)/);
});

test('thông báo tin mới: tiêu đề và nội dung chỉ là tin agent mới nhất', () => {
  const history = [
    { role: 'assistant', content: 'Câu trả lời cũ', at: 100 },
    { role: 'user', content: 'Tin của chị', at: 200 },
    { role: 'assistant', content: 'Đã xong phần việc mới', at: 300 },
  ];
  const nd = TB.noiDungToast('Nova', '', TB.tinAgentMoiNhat(history).content);
  assert.equal(nd.title, 'Nova vừa trả lời');
  assert.equal(nd.body, 'Đã xong phần việc mới');
});

// --- Làm sạch nội dung xem trước (bỏ mã [[...]] và trích dẫn lồng) ---

test('lamSachNoiDung: bỏ khối [[tra_loi|tên|...]] kèm trích dẫn lồng, giữ phần chữ sau nó', () => {
  assert.equal(
    TB.lamSachNoiDung('[[tra_loi|Lyra|[Từ Pulsar [Từ Pulsar - BQ-38 xong]]\nDuyệt giúp em nhé'),
    'Duyệt giúp em nhé'
  );
});

test('lamSachNoiDung: bỏ mọi mã [[...]] còn lại và [[ ]] lẻ, nhưng giữ [Từ Nova] thường', () => {
  assert.equal(TB.lamSachNoiDung('[[abc|x]] Xong [[ lỗi'), 'Xong lỗi');
  assert.equal(TB.lamSachNoiDung('[Từ Nova] Hannah đã duyệt'), '[Từ Nova] Hannah đã duyệt');
});

test('lamSachNoiDung: chỉ có khối trích dẫn thì kết quả rỗng; chuỗi không có mã thì giữ nguyên', () => {
  assert.equal(TB.lamSachNoiDung('[[tra_loi|Lyra|[Từ Pulsar - BQ-38 xong]]'), '');
  assert.equal(TB.lamSachNoiDung('Bình thường'), 'Bình thường');
  assert.equal(TB.lamSachNoiDung(null), '');
});

test('xem trước: noiDungThongBao và toast không còn mã [[ ]] và được cắt bằng … khi dài', () => {
  const tra = '[[tra_loi|Lyra|[Từ Pulsar [Từ Pulsar - BQ-38...]]\n' + 'c '.repeat(200);
  const body = TB.noiDungThongBao('[[tra_loi|Lyra|[Từ Pulsar - BQ-38...]]\nViệc thật', tra);
  assert.ok(!/\[\[|\]\]/.test(body), 'không được còn mã [[ ]]');
  assert.equal(body.split('\n')[0], 'Việc thật');
  assert.ok(body.split('\n')[1].endsWith('…'));
  assert.ok(body.split('\n')[1].length <= 160);
  const nd = TB.noiDungToast('Lyra', '[[tra_loi|Pulsar|a]]\nDuyệt', '[[tra_loi|Lyra|b]]\nXong');
  assert.equal(nd.body, 'Duyệt\nXong');
});

test('toast dùng hình robot (robot.png) làm avatar, không còn chữ cái đầu', () => {
  assert.match(HTML, /const av=document\.createElement\('img'\);av\.className='av';av\.src='robot\.png'/);
  assert.ok(!/av\.textContent=\(\(a\?a\.name/.test(HTML), 'không được còn chữ cái đầu của agent trong avatar');
});

// --- Dữ liệu payload do Worker gửi ---

test('payload hợp lệ cần có agent; ten không bắt buộc; thiếu agent hoặc hỏng thì null', () => {
  assert.deepEqual(TB.docDuLieuPush({ agent: 'cmd-01', chu_de: 'Migration', tra_loi: 'Xong' }), {
    agent: 'cmd-01', ten: '', chu_de: 'Migration', tra_loi: 'Xong',
  });
  assert.equal(TB.docDuLieuPush({ agent: 'cmd-01', ten: 'Nova' }).ten, 'Nova');
  assert.equal(TB.docDuLieuPush({ chu_de: 'x' }), null);
  assert.equal(TB.docDuLieuPush(null), null);
  assert.equal(TB.docDuLieuPush('chuỗi'), null);
});

// Chạy sw.js thật với self, fetch và event giả lập; ghi lại các URL đã gọi.
function chayServiceWorker({ data, inbox, agents }) {
  const listeners = {};
  const shown = [];
  const fetched = [];
  const self = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([]), openWindow: () => Promise.resolve() },
    registration: {
      scope: 'https://example.invalid/',
      showNotification: (title, opts) => { shown.push({ title, opts }); return Promise.resolve(); },
    },
  };
  const fetch = (url) => {
    fetched.push(url);
    const body = url.includes('/inbox') ? inbox : agents;
    return Promise.resolve({ ok: body !== undefined, json: () => Promise.resolve(body) });
  };
  const ctx = {
    self, fetch, AbortController, console,
    // Hẹn giờ 12 giây chạy ngay để sự kiện push kết thúc; các hẹn giờ khác (fetch) không chạy.
    setTimeout: (fn, ms) => { if (ms === 12000) fn(); return 0; }, clearTimeout: () => {},
    importScripts: () => vm.runInContext(SRC_TB, ctx),
  };
  vm.createContext(ctx);
  vm.runInContext(SRC_SW, ctx);
  const event = {
    data: data === undefined ? undefined : { json: () => data },
    waitUntil: (p) => { event.waited = p; },
  };
  listeners.push(event);
  return { event, shown, fetched };
}

test('sw.js thật: push có payload thì dùng ten và nội dung trong payload, không gọi mạng', async () => {
  const sw = chayServiceWorker({
    data: { agent: 'cmd-01', ten: 'Nova', chu_de: 'Migration', tra_loi: '`20261130_093121_phase4_collections` đã chạy trên Neon dev.' },
    agents: { agents: AGENTS },
  });
  await sw.event.waited;
  assert.equal(sw.shown.length, 1);
  assert.equal(sw.shown[0].title, 'Nova - Claude finished');
  assert.equal(sw.shown[0].opts.body, 'Migration\n`20261130_093121_phase4_collections` đã chạy trên Neon dev.');
  assert.equal(sw.shown[0].opts.requireInteraction, true);
  assert.deepEqual(sw.fetched, [], 'không gọi /inbox hay danh sách agent công khai');
});

test('sw.js thật: push không có payload thì hiện tiêu đề mặc định, không gọi mạng', async () => {
  const sw = chayServiceWorker({
    data: undefined,
    inbox: { items: [{ agent: 'cmd-01', ms: 5 }] },
    agents: { agents: AGENTS },
  });
  await sw.event.waited;
  assert.equal(sw.shown[0].title, 'Hannah Atelier');
  assert.deepEqual(sw.fetched, []);
  assert.equal(sw.shown[0].opts.body, 'Có tin mới từ agent 💬');
});

test('sw.js thật: payload không đọc được (JSON hỏng) thì rơi về /inbox', async () => {
  const sw = chayServiceWorker({ data: undefined, inbox: { items: [] }, agents: { agents: AGENTS } });
  // Event có e.data nhưng json() ném lỗi.
  sw.event.data = { json: () => { throw new SyntaxError('bad'); } };
  await sw.event.waited;
  assert.equal(sw.shown[0].title, 'Hannah Atelier');
});

// --- Độ tương phản của toast (đọc màu thật từ index.html) ---

function layMauCuoi(selector, prop) {
  // Lấy khai báo cuối cùng của selector trong khối CSS (quy tắc sau ghi đè quy tắc trước).
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(esc + '\\{([^}]*)\\}', 'g');
  let m, last = null;
  while ((m = re.exec(HTML))) last = m[1];
  assert.ok(last, 'không tìm thấy quy tắc ' + selector);
  const d = last.match(new RegExp('(?:^|;)' + prop + ':([^;]+)'));
  assert.ok(d, 'không tìm thấy ' + prop + ' trong ' + selector);
  return d[1].trim();
}

function kenhSang(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function doSang(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * kenhSang(r) + 0.7152 * kenhSang(g) + 0.0722 * kenhSang(b);
}
function tySo(a, b) {
  const la = doSang(a), lb = doSang(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Kính mờ: trộn màu rgba(...) với nền trang (hex) để kiểm tra tương phản trên nền thật.
function tronNen(nenCss, nenTrang) {
  const lop = [...nenCss.matchAll(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/g)];
  assert.ok(lop.length >= 1, 'nền phải có màu rgba');
  const n = [1, 3, 5].map((i) => parseInt(nenTrang.slice(i, i + 2), 16));
  return lop.map((m) => {
    const a = parseFloat(m[4]);
    const c = [1, 2, 3].map((k) => Math.round(a * Number(m[k]) + (1 - a) * n[k - 1]));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  });
}

// Sáng: chữ tối trên kính trắng, nền trang #eef0ff và #ffffff. Tối: chữ sáng trên kính tối, nền trang #0c0828 và #000000.
const NEN_SANG = ['#eef0ff', '#ffffff'];
const NEN_TOI = ['#0c0828', '#000000'];

for (const [che, nenTrang] of [['body.light', NEN_SANG], ['body:not(.light)', NEN_TOI]]) {
  test(`toast (${che}): tiêu đề và phụ đề có tương phản >= 4.5:1 trên mọi nền trang`, () => {
    const nen = layMauCuoi(`${che} #toastBox .toast`, 'background');
    assert.ok([...nen.matchAll(/rgba\(/g)].length >= 2, 'nền toast phải là gradient kính nhiều lớp màu');
    const chuTieuDe = layMauCuoi(`${che} #toastBox .toast b`, 'color');
    const chuPhu = layMauCuoi(`${che} #toastBox .toast span`, 'color');
    for (const trang of nenTrang) {
      for (const mau of tronNen(nen, trang)) {
        assert.ok(tySo(chuTieuDe, mau) >= 4.5, 'tiêu đề trên ' + mau + ': ' + tySo(chuTieuDe, mau).toFixed(2));
        assert.ok(tySo(chuPhu, mau) >= 4.5, 'phụ đề trên ' + mau + ': ' + tySo(chuPhu, mau).toFixed(2));
      }
    }
  });

  test(`toast (${che}): nút × có tương phản >= 4.5:1`, () => {
    const nenX = layMauCuoi(`${che} #toastBox .toast .toast-x`, 'background');
    const chuX = layMauCuoi(`${che} #toastBox .toast .toast-x`, 'color');
    for (const trang of nenTrang) {
      const mauX = nenX.startsWith('rgba') ? tronNen(nenX, trang)[0] : nenX;
      assert.ok(tySo(chuX, mauX) >= 4.5, 'nút × trên ' + mauX + ': ' + tySo(chuX, mauX).toFixed(2));
    }
  });
}

test('toast: nút × có nhãn trợ năng, vùng bấm 44px (28px + 8px mỗi phía), căn giữa góc phải', () => {
  assert.ok(HTML.includes("setAttribute('aria-label','Đóng thông báo')"));
  assert.match(HTML, /#toastBox \.toast \.toast-x\{[^}]*top:50%[^}]*right:8px/);
  assert.match(HTML, /#toastBox \.toast \.toast-x\{[^}]*width:28px;height:28px/);
  assert.match(HTML, /#toastBox \.toast \.toast-x::after\{content:"";position:absolute;inset:-8px\}/);
});

test('toast: thẻ cao 60px, không che nhau (xếp chồng cách 8px), thẻ mới ở trên, tối đa 3 thẻ', () => {
  assert.match(HTML, /#toastBox\{[^}]*gap:8px/);
  assert.match(HTML, /#toastBox \.toast\{[^}]*height:60px/);
  const start = HTML.indexOf('function toast(title,body,agentId)');
  const end = HTML.indexOf('// Tiếng "ting"', start);
  const ham = HTML.slice(start, end);
  assert.ok(ham.includes('box.insertBefore(t,box.firstChild)'));
  assert.ok(ham.includes('while(box.children.length>3)dongToast(box.lastElementChild)'));
});

test('toast tự ẩn sau khoảng 6 giây nếu không bấm, và dọn bộ hẹn giờ khi đóng', () => {
  const start = HTML.indexOf('function toast(title,body,agentId)');
  const end = HTML.indexOf('// Tiếng "ting"', start);
  const ham = HTML.slice(start, end);
  assert.ok(ham.includes("t._hen=setTimeout(()=>{t.classList.add('out');t._hen2=setTimeout(()=>dongToast(t),250);},6000)"));
  assert.match(HTML, /function dongToast\(t\)\{clearTimeout\(t\._hen\);clearTimeout\(t\._hen2\);t\.remove\(\);\}/);
});

test('toast của agent có việc mới: tiêu đề "<tên> có việc mới", phụ đề "Đang xử lý · bấm để xem"', () => {
  assert.ok(HTML.includes("toast((a0?a0.name:'Agent')+' có việc mới','Đang xử lý · bấm để xem',x.agent)"));
});
