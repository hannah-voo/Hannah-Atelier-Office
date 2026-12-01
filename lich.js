// Lịch theo dõi việc (dùng trong index.html). Chỉ là logic thuần: không đụng DOM và không gọi mạng.
// Việc lấy từ /viec (state.tasks). Mỗi việc được đặt vào hai ngày:
//   - "han": ngày đến hạn (deadline), mọi việc có hạn;
//   - "xong": ngày agent báo hoàn thành (doneAt), chỉ việc đã xong.
// Ngày tính theo giờ Việt Nam (Asia/Ho_Chi_Minh), khoá ngày dạng 'YYYY-MM-DD'.
// Việc không có hạn thì không hiện trên lịch (đếm riêng bằng khongCoHan).
// Chạy kiểm thử: node --test tests/*.mjs
(function (root) {
  const MUI_GIO = 'Asia/Ho_Chi_Minh';
  const NGAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

  // Khoá ngày (giờ VN) của một mốc thời gian ISO, hoặc null nếu không đọc được.
  function ngayVN(iso) {
    if (iso == null || iso === '') return null;
    const ms = Date.parse(String(iso));
    if (isNaN(ms)) return null;
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: MUI_GIO, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    const get = (t) => p.find((x) => x.type === t).value;
    return get('year') + '-' + get('month') + '-' + get('day');
  }

  // Khoá ngày hôm nay theo giờ VN (nhận now để kiểm thử).
  function homNay(now) {
    return ngayVN(new Date(now == null ? Date.now() : now).toISOString());
  }

  // Ngày dương lịch theo UTC để cộng trừ không bị lệch múi giờ của máy.
  function ngayTuKhoa(key) {
    const m = NGAY_RE.exec(key || '');
    if (!m) return null;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }
  function khoaTuNgay(d) {
    const y = d.getUTCFullYear(), mo = String(d.getUTCMonth() + 1).padStart(2, '0'), da = String(d.getUTCDate()).padStart(2, '0');
    return y + '-' + mo + '-' + da;
  }
  function congNgay(key, soNgay) {
    const d = ngayTuKhoa(key);
    if (!d) return null;
    d.setUTCDate(d.getUTCDate() + soNgay);
    return khoaTuNgay(d);
  }

  // Thứ trong tuần, 0 = thứ Hai ... 6 = Chủ nhật (tuần bắt đầu từ thứ Hai).
  function thuThu2Based(key) {
    const d = ngayTuKhoa(key);
    return d ? (d.getUTCDay() + 6) % 7 : 0;
  }

  // Bảy ngày của tuần chứa key (từ thứ Hai đến Chủ nhật).
  function tuanChua(key) {
    const dau = congNgay(key, -thuThu2Based(key));
    const out = [];
    for (let i = 0; i < 7; i++) out.push(congNgay(dau, i));
    return out;
  }

  // Lưới tháng: mảng các tuần, mỗi tuần 7 ô {key, trongThang}. Ô đầu/cuối là ngày của tháng khác (để lưới đủ hàng).
  function luoiThang(nam, thang) {
    const dau = nam + '-' + String(thang).padStart(2, '0') + '-01';
    const soNgay = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
    const cuoi = nam + '-' + String(thang).padStart(2, '0') + '-' + String(soNgay).padStart(2, '0');
    const batDau = congNgay(dau, -thuThu2Based(dau));
    const ketThuc = congNgay(cuoi, 6 - thuThu2Based(cuoi));
    const tuan = [];
    let hang = [];
    for (let k = batDau; k <= ketThuc; k = congNgay(k, 1)) {
      hang.push({ key: k, trongThang: k.slice(0, 7) === dau.slice(0, 7) });
      if (hang.length === 7) { tuan.push(hang); hang = []; }
    }
    return tuan;
  }

  // Tháng (nam, thang 1-12) của khoá ngày.
  function thangCua(key) {
    const m = NGAY_RE.exec(key || '');
    return m ? { nam: Number(m[1]), thang: Number(m[2]) } : null;
  }

  // Dịch tháng đi n tháng (âm hoặc dương).
  function dichThang(nam, thang, n) {
    const t = nam * 12 + (thang - 1) + n;
    return { nam: Math.floor(t / 12), thang: (t % 12) + 1 };
  }

  // Gom việc theo ngày. orgOf(t) trả về mã tổ chức (cmd, bq, mka, el) của việc.
  // Trả về { ngay: {khoa: {han:[], xong:[], theoTo:{oid:{han,xong}}}}, khongCoHan, tong }.
  function gomViec(tasks, orgOf) {
    const ngay = {};
    let khongCoHan = 0;
    const list = Array.isArray(tasks) ? tasks : [];
    const oid = (t) => (typeof orgOf === 'function' ? orgOf(t) : t.dept) || 'khac';
    const o = (k) => (ngay[k] = ngay[k] || { han: [], xong: [], theoTo: {} });
    const dem = (entry, org, loai) => {
      entry.theoTo[org] = entry.theoTo[org] || { han: 0, xong: 0 };
      entry.theoTo[org][loai]++;
    };
    list.forEach((t) => {
      if (!t || typeof t !== 'object') return;
      const org = oid(t);
      const kHan = ngayVN(t.deadline || t.due);
      if (kHan) { const e = o(kHan); e.han.push(t); dem(e, org, 'han'); }
      else khongCoHan++;
      if (t.status === 'done') {
        const kXong = ngayVN(t.doneAt);
        if (kXong) { const e = o(kXong); e.xong.push(t); dem(e, org, 'xong'); }
      }
    });
    return { ngay, khongCoHan, tong: list.length };
  }

  // Tổng hợp một ngày (hoặc tuần, danh sách khoá) theo tổ chức: {oid: {han, xong}}.
  function demTheoTo(gom, keys) {
    const out = {};
    keys.forEach((k) => {
      const e = gom.ngay[k];
      if (!e) return;
      Object.keys(e.theoTo).forEach((org) => {
        out[org] = out[org] || { han: 0, xong: 0 };
        out[org].han += e.theoTo[org].han;
        out[org].xong += e.theoTo[org].xong;
      });
    });
    return out;
  }

  const pad = n => (n < 10 ? '0' : '') + n;

  // 'YYYY-MM-DD' từ chuỗi thời gian; chuỗi rỗng hoặc sai định dạng thì trả về ''
  function ngayCuaMoc(s) {
    const m = String(s == null ? '' : s).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }

  // Cộng n ngày vào 'YYYY-MM-DD' (tính theo UTC nên không lệch do múi giờ máy)
  function congNgay(day, n) {
    const d = new Date(day + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  // Ngày hôm nay theo giờ Việt Nam, 'YYYY-MM-DD'
  function ngayHomNay(now) {
    const d = now instanceof Date ? now : new Date();
    const vn = new Date(d.getTime() + 7 * 3600 * 1000);
    return vn.getUTCFullYear() + '-' + pad(vn.getUTCMonth() + 1) + '-' + pad(vn.getUTCDate());
  }

  // Bảy ngày của tuần (thứ Hai đến Chủ nhật) chứa ngày day
  function tuanChua(day) {
    const dow = new Date(day + 'T00:00:00Z').getUTCDay(); // 0 = Chủ nhật
    const offset = (dow + 6) % 7;
    const monday = congNgay(day, -offset);
    return Array.from({ length: 7 }, (_, i) => congNgay(monday, i));
  }

  // Lưới tháng: 42 ô (6 tuần) bắt đầu từ thứ Hai; month là 1–12
  function luoiThangPhang(year, month) {
    const first = year + '-' + pad(month) + '-01';
    const monday = congNgay(first, -((new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => congNgay(monday, i));
  }

  // Gom việc theo ngày. orgOf(t) trả về mã tổ chức của việc (cmd, bq, mka, el...).
  // Trả về { [day]: { items: [{ task, kind: 'due'|'done', org }], orgs: { [org]: { due, done } } } }
  // Việc không có ngày hạn/ngày báo xong hợp lệ thì không xuất hiện trong lịch.
  function gomTheoNgay(tasks, orgOf) {
    const out = {};
    const ensure = (day) => (out[day] || (out[day] = { items: [], orgs: {} }));
    (Array.isArray(tasks) ? tasks : []).forEach(t => {
      const org = (orgOf && orgOf(t)) || '';
      const due = ngayCuaMoc(t.deadline || t.due);
      const done = t.status === 'done' ? ngayCuaMoc(t.doneAt) : '';
      const add = (day, kind) => {
        if (!day) return;
        const cell = ensure(day);
        cell.items.push({ task: t, kind, org });
        const o = cell.orgs[org] || (cell.orgs[org] = { due: 0, done: 0 });
        o[kind]++;
      };
      add(due, 'due');
      add(done, 'done');
    });
    return out;
  }


  const api = { ngayVN, homNay, congNgay, thuThu2Based, tuanChua, luoiThang, thangCua, dichThang, gomViec, demTheoTo, ngayCuaMoc, ngayHomNay, luoiThangPhang, gomTheoNgay };
  root.LICH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
