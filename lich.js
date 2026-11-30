// Lịch theo dõi việc (dùng trong index.html). Chỉ là logic thuần, không đụng DOM và không gọi mạng.
// Mỗi việc được đặt vào hai ngày: ngày hạn (deadline) và ngày agent báo xong (doneAt).
// Ngày lấy từ 10 ký tự đầu của chuỗi ISO (giữ nguyên múi giờ +07:00 của dữ liệu /viec).
// Chạy kiểm thử: node --test tests/*.mjs
(function (root) {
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
  function luoiThang(year, month) {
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

  const api = { ngayCuaMoc, congNgay, ngayHomNay, tuanChua, luoiThang, gomTheoNgay };
  root.LICH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
