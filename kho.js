// Kho lưu trữ (ảnh, file, link đã gửi trong chat riêng và nhóm; dùng trong index.html). Chỉ là logic thuần, không đụng DOM và không gọi mạng.
// Ngày hiển thị theo giờ Việt Nam (UTC+7), giống gioTinChuoi trong index.html.
// Chạy kiểm thử: node --test tests/*.mjs
(function (root) {
  const GIO_VN = 7 * 3600000;
  const LAANH_RE = /\.(jpe?g|png|webp|gif|heic|heif)$/i;
  // Dòng chỉ có một đường dẫn ảnh (cùng quy tắc IMG_RE của index.html): hiện như ảnh, không đi vào mục Links
  const DONG_ANH_RE = /^\s*(https?:\/\/\S+?\.(?:png|jpe?g|webp|gif)(?:\?\S*)?|https?:\/\/\S+\/img\/[\w-]+)\s*$/i;

  function laAnh(ten) {
    return LAANH_RE.test(String(ten == null ? '' : ten));
  }

  // Mốc thời gian (ms) của tin: at có thể là số ms hoặc chuỗi ngày; không đọc được thì trả null
  function mocMs(at) {
    if (at == null || at === '') return null;
    const ms = typeof at === 'number' ? at : Date.parse(at);
    return isNaN(ms) ? null : ms;
  }

  // Nhãn ngày kiểu "Ngày 21 Tháng 12"; khác năm hiện tại thì thêm năm. Không có ngày thì trả null.
  function nhanNgay(at, now) {
    const ms = mocMs(at);
    if (ms == null) return null;
    const v = new Date(ms + GIO_VN);
    const hn = new Date((now == null ? Date.now() : now) + GIO_VN);
    const ngay = v.getUTCDate();
    const thang = v.getUTCMonth() + 1;
    const nam = v.getUTCFullYear();
    return {
      key: nam + '-' + thang + '-' + ngay,
      nhan: 'Ngày ' + ngay + ' Tháng ' + thang + (nam !== hn.getUTCFullYear() ? ' ' + nam : '')
    };
  }

  // Tách một tin thành: tên file đính kèm (mục "[đính kèm: ...]"), ảnh (đường dẫn ảnh đứng một dòng), và link khác.
  // Phần trích dẫn trả lời "[[tra_loi|...]]" được bỏ, nên link trong câu đã trích không bị tính lại.
  function tachNoiDung(text) {
    let s = String(text == null ? '' : text).replace(/^\[\[tra_loi\|[^\]]*\]\]\n?/, '');
    const ten = [];
    const dk = s.match(/^\[đính kèm: ([^\]]+)\]/);
    if (dk) dk[1].split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => ten.push(x));
    s = s.replace(/^\[đính kèm: [^\]]+\]\s*/, '');
    const anh = [];
    const link = [];
    s.split('\n').forEach((ln) => {
      const im = ln.match(DONG_ANH_RE);
      if (im) {
        if (!anh.includes(im[1])) anh.push(im[1]);
        return;
      }
      const re = /https?:\/\/[^\s<"]+/g;
      let m;
      while ((m = re.exec(ln))) {
        const mm = m[0].match(/^(.*?)([.,;:!?)]*)$/);
        if (mm[1] && !link.includes(mm[1])) link.push(mm[1]);
      }
    });
    return { ten, anh, link };
  }

  // Xếp mục theo thời gian, mới nhất trước, rồi gom theo ngày gửi. Mục không có ngày vào nhóm cuối có key rỗng.
  function gomTheoNgay(items, now) {
    const xep = [...(items || [])].sort((a, b) => (mocMs(b.at) || 0) - (mocMs(a.at) || 0));
    const out = [];
    xep.forEach((it) => {
      const n = nhanNgay(it.at, now);
      const key = n ? n.key : '';
      let g = out[out.length - 1];
      if (!g || g.key !== key) {
        g = { key, nhan: n ? n.nhan : '', items: [] };
        out.push(g);
      }
      g.items.push(it);
    });
    return out;
  }

  // Chữ ngắn hiện cho link: bỏ http(s):// và dấu / cuối
  function tenLink(url) {
    return String(url == null ? '' : url).replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  const api = { laAnh, nhanNgay, tachNoiDung, gomTheoNgay, tenLink };
  root.KHO = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
