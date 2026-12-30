// Lịch theo dõi việc (dùng trong index.html). Chỉ là logic thuần: không đụng DOM và không gọi mạng.
// Việc lấy từ /viec (state.tasks). Mỗi việc được đặt vào hai ngày:
//   - "han": ngày đến hạn (deadline), chỉ việc CHƯA xong;
//   - "xong": ngày agent báo hoàn thành (doneAt), chỉ việc đã xong (việc đã xong không nằm ở "han").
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

  // Nhãn gốc (raw) được coi là đã xong, so sánh không phân biệt hoa thường và dấu (NFC).
  const NHAN_DA_XONG = ['completed', 'done', 'xong', 'hoàn thành', 'hoan thanh'];
  // Việc đã xong: status 'done' (đã chuẩn hoá) hoặc trạng thái gốc là một nhãn hoàn thành (COMPLETED, Xong, Hoàn thành, done).
  function laXong(t) {
    if (!t || typeof t !== 'object') return false;
    if (t.status === 'done') return true;
    const raw = String(t.raw == null ? '' : t.raw).normalize('NFC').trim().toLowerCase();
    return NHAN_DA_XONG.includes(raw);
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
      // Việc đã xong chỉ nằm ở "agent báo xong" (theo doneAt); việc chưa xong mới nằm ở "đến hạn" (theo deadline).
      if (laXong(t)) {
        const kXong = ngayVN(t.doneAt);
        if (kXong) { const e = o(kXong); e.xong.push(t); dem(e, org, 'xong'); }
        return;
      }
      const kHan = ngayVN(t.deadline || t.due);
      if (kHan) { const e = o(kHan); e.han.push(t); dem(e, org, 'han'); }
      else khongCoHan++;
    });
    return { ngay, khongCoHan, tong: list.length };
  }

  // Việc đã huỷ (nhãn gốc Hủy, Đã hủy, Cancelled, Canceled), so sánh không phân biệt hoa thường và dấu.
  const NHAN_HUY = ['cancelled', 'canceled', 'huỷ', 'hủy', 'đã huỷ', 'đã hủy', 'da huy', 'da huỷ'];
  function laHuy(t) {
    if (!t || typeof t !== 'object') return false;
    const raw = String(t.raw == null ? '' : t.raw).normalize('NFC').trim().toLowerCase();
    return NHAN_HUY.includes(raw);
  }

  // Việc trễ hạn: deadline trước ngày hôm nay (khoá ngày VN, hom), chưa xong và chưa huỷ.
  // Trả về mảng việc, sắp theo hạn tăng dần. Việc đã xong (kể cả agent báo xong muộn) không nằm ở đây.
  // ngayBoQua (tuỳ chọn): khoá ngày đang xem; việc có hạn đúng ngày đó đã nằm ở "đến hạn" nên không lặp lại ở đây.
  function gomTre(tasks, orgOf, hom, ngayBoQua) {
    const today = hom || homNay();
    const list = Array.isArray(tasks) ? tasks : [];
    return list
      .filter((t) => t && typeof t === 'object' && !laXong(t) && !laHuy(t))
      .map((t) => ({ t, kHan: ngayVN(t.deadline || t.due) }))
      .filter((x) => x.kHan && x.kHan < today && x.kHan !== ngayBoQua)
      .sort((a, b) => (a.kHan < b.kHan ? -1 : a.kHan > b.kHan ? 1 : 0))
      .map((x) => x.t);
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

  // Đếm agent theo việc chưa xong: agent có ít nhất một việc chưa xong (không done, không agent báo xong, không bị huỷ) là "hoạt động",
  // các agent còn lại là "rảnh". Việc huỷ không tính là việc đang làm. /viec gắn việc với agent qua owner (mã agent, ví dụ bq-08);
  // owner không phải mã agent (ví dụ 'hannah', 'content') thì không khớp agent nào. hoatDong + ranh luôn bằng số agent.
  function demAgentViec(agents, tasks) {
    const ds = (Array.isArray(agents) ? agents : []).filter((a) => a && typeof a === 'object');
    const viec = Array.isArray(tasks) ? tasks : [];
    const coViecChuaXong = new Set();
    viec.forEach((t) => {
      if (!t || typeof t !== 'object' || laXong(t) || laHuy(t)) return;
      const ma = t.owner || t.agent;
      if (ma != null && ma !== '') coViecChuaXong.add(String(ma));
    });
    const hoatDong = ds.filter((a) => coViecChuaXong.has(String(a.id))).length;
    return { hoatDong, ranh: ds.length - hoatDong };
  }

  const api = { ngayVN, homNay, congNgay, thuThu2Based, tuanChua, luoiThang, thangCua, dichThang, laXong, laHuy, gomViec, gomTre, demTheoTo, demAgentViec };
  root.LICH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
