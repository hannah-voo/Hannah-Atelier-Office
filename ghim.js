// Ghim tin nhắn trong chat (dùng trong index.html). Chỉ là logic thuần, không đụng DOM và không gọi mạng.
// Một tin được nhớ bằng vị trí i (chỉ số trong lịch sử chat) và khoá k (nội dung đã bỏ tiền tố).
// Khi lịch sử thay đổi, tin được tìm lại theo nội dung: lấy vị trí gần i nhất có cùng khoá; không còn thì bỏ ghim.
// Chạy kiểm thử: node --test tests/*.mjs
(function (root) {
  const TOI_DA_HIEN_THI = 120;
  // Worker cắt khoá ở 300 ký tự (capNhatGhim trong worker/live/worker.js), nên khoá phía trình duyệt cũng cắt cùng độ dài để hai bên khớp nhau
  const DO_DAI_KHOA = 300;

  // Khoá nội dung tin: bỏ tiền tố trả lời "[[tra_loi|...]]" và "[đính kèm: ...]" (giống cách chat hiển thị), gộp khoảng trắng.
  // Tin chỉ có file thì khoá là chính chuỗi "[đính kèm: ...]" để không bị rỗng.
  function khoaTin(text) {
    const goc = String(text == null ? '' : text);
    const bo = goc
      .replace(/^\[\[tra_loi\|[^\]]*\]\]\n?/, '')
      .replace(/^\[đính kèm: [^\]]+\]\s*/, '')
      .replace(/\s+/g, ' ').trim();
    return (bo || goc.replace(/\s+/g, ' ').trim()).slice(0, DO_DAI_KHOA);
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

  // Ghim từ máy chủ ({k, t, who}, mới nhất đứng đầu) đổi sang dạng của trình duyệt {i, k, ts}.
  // Vị trí i lấy từ ghim đã có trên máy (cu) nếu cùng khoá, không có thì để -1 để giaiQuyet tìm tin đầu tiên khớp.
  function tuServer(pins, lich, cu) {
    const L = Array.isArray(pins) ? pins : [];
    const truoc = Array.isArray(cu) ? cu : [];
    const ds = [];
    L.forEach((p, thuTu) => {
      if (!p || typeof p.k !== 'string' || !p.k) return;
      const cuCu = truoc.find((e) => e && e.k === p.k);
      ds.push({ i: cuCu ? cuCu.i : -1, k: p.k, ts: cuCu ? (cuCu.ts || 0) : Date.now() - thuTu });
    });
    return giaiQuyet(ds, lich);
  }

  // Gửi lần lượt các thao tác ghim/bỏ ghim còn chờ tới POST /pin_set.
  // Lỗi mạng hoặc máy chủ (5xx, 401, 429) thì dừng và giữ lại phần còn chờ; lỗi 400 (lệnh sai) thì bỏ để không kẹt.
  // Trả về { hang: phần còn chờ, pins: danh sách ghim máy chủ trả về sau thao tác cuối (null nếu chưa gửi được gì) }.
  async function dongBoGhim(fetchFn, base, pass, agent, hang) {
    return guiHangGhim(fetchFn, base + '/pin_set', 'agent', pass, agent, hang);
  }

  // Như dongBoGhim nhưng cho ghim tin nhóm: POST /nhom_pin_set, khoá là mã nhóm (ma).
  async function dongBoGhimNhom(fetchFn, base, pass, ma, hang) {
    return guiHangGhim(fetchFn, base + '/nhom_pin_set', 'ma', pass, ma, hang);
  }

  async function guiHangGhim(fetchFn, duongDan, tenKhoa, pass, khoaId, hang) {
    const con = Array.isArray(hang) ? hang.slice() : [];
    let pins = null;
    while (con.length) {
      const op = con[0];
      let r;
      try {
        r = await fetchFn(duongDan, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pass, [tenKhoa]: khoaId, k: op.k, t: op.t, who: op.who, on: op.on }),
        });
      } catch (_) {
        return { hang: con, pins };
      }
      if (r.status === 400) { con.shift(); continue; }
      if (!r.ok) return { hang: con, pins };
      let d = {};
      try { d = await r.json(); } catch (_) { d = {}; }
      pins = Array.isArray(d && d.pins) ? d.pins : pins;
      con.shift();
    }
    return { hang: con, pins };
  }

  // Danh sách ghim để hiển thị: sắp theo thời gian ghim, mới nhất đứng đầu. Trả về bản sao, không sửa ds.
  function sapXepGhim(ds) {
    const L = Array.isArray(ds) ? ds.slice() : [];
    return L.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  // Tách cho thanh ghim: "hien" là ghim mới nhất (hiện trên thanh), "an" là các ghim còn lại (đếm trên nút +N ghim)
  function tachGhim(ds) {
    const L = sapXepGhim(ds);
    return { hien: L.length ? L[0] : null, an: L.slice(1) };
  }

  // Nhãn nút "+N ghim" (N = số ghim không hiện trên thanh). Chỉ có khi từ 2 ghim trở lên, còn lại trả chuỗi rỗng.
  function nhanNutNhieu(ds) {
    const n = Array.isArray(ds) ? ds.length - 1 : 0;
    return n >= 1 ? '+' + n + ' ghim' : '';
  }

  // Tiêu đề thanh ghim: "Tin nhắn ghim", từ 2 ghim trở lên thêm số lượng: "Tin nhắn ghim · 2"
  function nhanThanhGhim(ds) {
    const n = Array.isArray(ds) ? ds.length : 0;
    return n >= 2 ? 'Tin nhắn ghim · ' + n : 'Tin nhắn ghim';
  }

  // Tiêu đề khung danh sách: "Danh sách ghim (K)" với K là tổng số ghim
  function nhanDanhSach(ds) {
    return 'Danh sách ghim (' + (Array.isArray(ds) ? ds.length : 0) + ')';
  }

  // Biểu tượng của tin trong danh sách: 📎 nếu có file đính kèm, còn lại 💬
  function bieuTuong(text) {
    return /^\[đính kèm: /.test(String(text == null ? '' : text)) ? '📎' : '💬';
  }

  const api = { khoaTin, nhanDe, giaiQuyet, themGhim, laGhim, boGhim, ghimGanNhat, docTuBo, tuServer, dongBoGhim, dongBoGhimNhom, sapXepGhim, tachGhim, nhanNutNhieu, nhanThanhGhim, nhanDanhSach, bieuTuong };
  root.GHIM = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
