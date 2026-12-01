// Kiểm tra độ tương phản chữ theo WCAG 2.x (dùng trong tests/tuong_phan.test.mjs).
// Chữ thường cần tỉ lệ ít nhất 4,5:1; chữ lớn (từ 24px, hoặc 18,66px đậm trở lên) cần 3:1.
// Bảng màu BANG_CHU là các cặp màu chữ/nền đang dùng trong index.html. Khi đổi màu trong index.html, đổi luôn ở đây;
// kiểm thử sẽ báo nếu một cặp dưới ngưỡng, và kiểm tra rằng mọi mã màu trong bảng đều có mặt trong index.html.
(function (root) {
  const NGUONG_THUONG = 4.5;
  const NGUONG_LON = 3;

  // Đọc màu dạng #rgb, #rrggbb, rgb(r,g,b) hoặc rgba(r,g,b,a). Trả về {r,g,b,a} (r,g,b từ 0 đến 255).
  function parseMau(s) {
    const t = String(s).trim();
    let m = /^#([0-9a-f]{3})$/i.exec(t);
    if (m) {
      const h = m[1];
      return { r: parseInt(h[0] + h[0], 16), g: parseInt(h[1] + h[1], 16), b: parseInt(h[2] + h[2], 16), a: 1 };
    }
    m = /^#([0-9a-f]{6})$/i.exec(t);
    if (m) {
      const h = m[1];
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
    }
    m = /^rgba?\(([^)]+)\)$/i.exec(t);
    if (m) {
      const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    throw new Error('Không đọc được màu: ' + s);
  }

  // Đặt lớp trên (có độ trong suốt) lên lớp dưới đã đặc, cho ra màu đặc.
  function chongLen(tren, duoi) {
    const a = tren.a + duoi.a * (1 - tren.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    const f = (x, y) => (x * tren.a + y * duoi.a * (1 - tren.a)) / a;
    return { r: f(tren.r, duoi.r), g: f(tren.g, duoi.g), b: f(tren.b, duoi.b), a };
  }

  // Độ sáng tương đối (WCAG).
  function doSang(c) {
    const kenh = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * kenh(c.r) + 0.7152 * kenh(c.g) + 0.0722 * kenh(c.b);
  }

  // Tỉ lệ tương phản giữa chữ và nền. Chữ bán trong suốt được trộn lên nền trước khi tính.
  function tyLeTuongPhan(chu, nen) {
    const n = typeof nen === 'string' ? parseMau(nen) : nen;
    const c0 = typeof chu === 'string' ? parseMau(chu) : chu;
    const nenDac = n.a < 1 ? chongLen(n, { r: 255, g: 255, b: 255, a: 1 }) : n;
    const chuDac = chongLen(c0, nenDac);
    const L1 = doSang(chuDac), L2 = doSang(nenDac);
    const hi = Math.max(L1, L2), lo = Math.min(L1, L2);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  }

  function nguongChu(coChu, dam) {
    const lon = coChu >= 24 || (coChu >= 18.66 && dam >= 700);
    return lon ? NGUONG_LON : NGUONG_THUONG;
  }

  // Kiểm tra danh sách cặp {ten, chu, nen, co?, dam?}. Trả về các cặp không đạt, kèm tỉ lệ và ngưỡng.
  function kiemTraCap(danhSach) {
    return danhSach
      .map((p) => {
        const ty = tyLeTuongPhan(p.chu, p.nen);
        const nguong = nguongChu(p.co || 16, p.dam || 400);
        return { ten: p.ten, tyLe: ty, nguong, dat: ty >= nguong };
      });
  }

  // Các cặp chữ/nền đang dùng. Giữ đồng bộ với index.html (xem kiểm thử).
  const BANG_CHU = {
    sang: {
      nen: '#eef3fa', // nền trang sáng
      nenKhung: '#fbfaff', // nền khung chat sáng (đặc)
      chu: '#1d1747', // chữ chính
      mo: '#4a4468', // chữ phụ (mô tả, nhãn)
      xanhLa: '#0b6e4f', // trạng thái: xong, sẵn sàng
      do: '#b4233f', // trạng thái: trễ hạn
      vang: '#7a5300', // trạng thái: đang chờ
      tim: '#5b3fc0', // nhãn, liên kết, tiêu đề nhỏ
      nutChu: '#ffffff', // chữ trên nút gradient
      nutNen: '#5b3fc0', // nền nút gradient (điểm đậm nhất)
      toastNen: '#ffffff',
    },
    toi: {
      nen: '#0b1020', // nền trang tối
      nenKhung: '#0c0828', // nền khung chat tối (đặc)
      chu: '#f5f2ff',
      mo: '#d6cff0',
      xanhLa: '#35d6a0',
      do: '#ff8a96',
      vang: '#ffd25e',
      tim: '#c4b5ff',
      nutChu: '#ffffff',
      nutNen: '#6a4ae6',
      toastNen: '#1d1640',
    },
  };

  // Các cặp cần đạt trong từng chế độ
  function capChoChe(che) {
    const b = BANG_CHU[che];
    const caps = [
      { ten: 'chữ chính trên nền trang', chu: b.chu, nen: b.nen },
      { ten: 'chữ chính trên khung chat', chu: b.chu, nen: b.nenKhung },
      { ten: 'chữ phụ trên nền trang', chu: b.mo, nen: b.nen },
      { ten: 'chữ phụ trên khung chat', chu: b.mo, nen: b.nenKhung },
      { ten: 'trạng thái xong', chu: b.xanhLa, nen: b.nen },
      { ten: 'trạng thái trễ hạn', chu: b.do, nen: b.nen },
      { ten: 'trạng thái đang chờ', chu: b.vang, nen: b.nen },
      { ten: 'nhãn và liên kết', chu: b.tim, nen: b.nen },
      { ten: 'chữ nút gradient', chu: b.nutChu, nen: b.nutNen, co: 14, dam: 700 },
      { ten: 'chữ thông báo (toast)', chu: b.chu, nen: b.toastNen },
      { ten: 'chữ phụ thông báo', chu: b.mo, nen: b.toastNen },
    ];
    return caps;
  }

  const api = { parseMau, chongLen, doSang, tyLeTuongPhan, kiemTraCap, nguongChu, capChoChe, BANG_CHU, NGUONG_THUONG, NGUONG_LON };
  root.TUONG_PHAN = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
