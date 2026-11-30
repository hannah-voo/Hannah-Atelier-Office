// Ghim tin nhắn trong chat (dùng trong index.html). Chỉ là logic thuần, không đụng DOM và không gọi mạng.
// Một tin được nhớ bằng vị trí i (chỉ số trong lịch sử chat) và khoá k (nội dung đã bỏ tiền tố).
// Khi lịch sử thay đổi, tin được tìm lại theo nội dung: lấy vị trí gần i nhất có cùng khoá; không còn thì bỏ ghim.
// Chạy kiểm thử: node --test tests/*.mjs
(function (root) {
  const TOI_DA_HIEN_THI = 120;

  // Khoá nội dung tin: bỏ tiền tố trả lời "[[tra_loi|...]]" và "[đính kèm: ...]" (giống cách chat hiển thị), gộp khoảng trắng.
  // Tin chỉ có file thì khoá là chính chuỗi "[đính kèm: ...]" để không bị rỗng.
  function khoaTin(text) {
    const goc = String(text == null ? '' : text);
    const bo = goc
      .replace(/^\[\[tra_loi\|[^\]]*\]\]\n?/, '')
      .replace(/^\[đính kèm: [^\]]+\]\s*/, '')
      .replace(/\s+/g, ' ').trim();
    return bo || goc.replace(/\s+/g, ' ').trim();
  }

  // Nội dung ngắn hiện trên thanh "Tin nhắn ghim"
  function nhanDe(text) {
    const k = khoaTin(text);
    const dk = k.match(/^\[đính kèm: (.+)\]$/);
    const t = dk ? '📎 ' + dk[1] : k;
    return t.length > TOI_DA_HIEN_THI ? t.slice(0, TOI_DA_HIEN_THI - 1) + '…' : t;
  }

  // Đối chiếu danh sách ghim đã lưu với lịch sử hiện tại. Trả về danh sách {i, k, ts} với i là vị trí đúng trong lịch sử.
  // Ghim không còn tìm thấy trong lịch sử (ví dụ đã xoá lịch sử) bị bỏ đi.
  function giaiQuyet(ds, lich) {
    const L = Array.isArray(lich) ? lich : [];
    const khoaCua = L.map((m) => khoaTin(m && m.content));
    const ra = [];
    (Array.isArray(ds) ? ds : []).forEach((e) => {
      if (!e || typeof e.k !== 'string' || typeof e.i !== 'number') return;
      let viTri = -1;
      if (khoaCua[e.i] === e.k) {
        viTri = e.i;
      } else {
        let gan = Infinity;
        khoaCua.forEach((k, j) => {
          if (k === e.k && Math.abs(j - e.i) < gan) { gan = Math.abs(j - e.i); viTri = j; }
        });
      }
      if (viTri >= 0 && !ra.some((o) => o.i === viTri)) ra.push({ i: viTri, k: e.k, ts: e.ts || 0 });
    });
    return ra;
  }

  // Thêm ghim (ds đã đối chiếu). Trả về danh sách mới, không sửa ds.
  function themGhim(ds, idx, text) {
    const L = Array.isArray(ds) ? ds.slice() : [];
    if (L.some((e) => e.i === idx)) return L;
    L.push({ i: idx, k: khoaTin(text), ts: Date.now() });
    return L;
  }

  function laGhim(ds, idx) {
    return (Array.isArray(ds) ? ds : []).some((e) => e.i === idx);
  }

  function boGhim(ds, idx) {
    return (Array.isArray(ds) ? ds : []).filter((e) => e.i !== idx);
  }

  // Ghim gần nhất (ghim sau cùng theo thời gian ghim), hoặc null nếu chưa có ghim
  function ghimGanNhat(ds) {
    const L = Array.isArray(ds) ? ds : [];
    if (!L.length) return null;
    return L.reduce((a, b) => ((b.ts || 0) >= (a.ts || 0) ? b : a));
  }

  // Đọc chuỗi JSON đã lưu; hỏng hoặc không phải object thì coi như rỗng
  function docTuBo(raw) {
    try {
      const o = JSON.parse(raw || '{}');
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    } catch (_) {
      return {};
    }
  }

  const api = { khoaTin, nhanDe, giaiQuyet, themGhim, laGhim, boGhim, ghimGanNhat, docTuBo };
  root.GHIM = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
