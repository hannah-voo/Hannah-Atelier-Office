// Logic ghim tin nhắn (thuần, không đụng DOM): khoá tin, thêm/bỏ ghim, lấy tin ghim gần nhất, tìm phần tử để nhảy tới.
// Dùng chung cho index.html (trình duyệt) và tests/ghim.test.mjs (Node). Danh sách ghim lưu trên máy chủ theo từng agent.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Ghim = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const TOI_DA = 10;      // số tin ghim tối đa cho mỗi agent
  const DO_DAI_TRICH = 120;

  // Bỏ phần đính kèm và đoạn trích trả lời ở đầu tin, lấy phần chữ để hiện trong thanh ghim
  function trichChu(text) {
    return String(text || '')
      .replace(/^\[\[tra_loi\|[^|]*\|[\s\S]*?\]\]\n?/, '')
      .replace(/^\[đính kèm: [^\]]+\]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, DO_DAI_TRICH);
  }

  // Khoá ổn định của một tin trong lịch sử: thời điểm (nếu có) + vai trò + đầu nội dung.
  // Không dùng chỉ số trong mảng vì lịch sử bị cắt còn 40 tin nên chỉ số đổi.
  function khoaTin(m) {
    if (!m) return '';
    return String(m.at || '') + '|' + String(m.role || '') + '|' + String(m.content || '').slice(0, 80);
  }

  // Chuẩn hoá một mục ghim (từ máy chủ hoặc từ giao diện); bỏ mục hỏng
  function chuanHoa(p) {
    if (!p || typeof p.k !== 'string' || !p.k) return null;
    return { k: p.k.slice(0, 300), t: String(p.t || '').slice(0, DO_DAI_TRICH), who: String(p.who || '').slice(0, 60) };
  }

  function danhSach(list) {
    return (Array.isArray(list) ? list : []).map(chuanHoa).filter(Boolean);
  }

  // Ghim một tin: tin mới ghim nằm đầu danh sách, tin đã ghim rồi thì đưa lên đầu, giữ tối đa TOI_DA
  function themGhim(list, p) {
    const moi = chuanHoa(p);
    if (!moi) return danhSach(list);
    return [moi, ...danhSach(list).filter((x) => x.k !== moi.k)].slice(0, TOI_DA);
  }

  // Bỏ ghim một tin theo khoá
  function boGhim(list, k) {
    return danhSach(list).filter((x) => x.k !== k);
  }

  function laGhim(list, k) {
    return danhSach(list).some((x) => x.k === k);
  }

  // Tin ghim hiện ở thanh đầu chat: tin ghim gần nhất
  function ghimGanNhat(list) {
    const ds = danhSach(list);
    return ds.length ? ds[0] : null;
  }

  // Tìm phần tử cần nhảy tới trong danh sách nút (có dataset.k); trả về null nếu tin đã bị cắt khỏi lịch sử
  function chonPhanTu(nodes, k) {
    return Array.from(nodes || []).find((el) => el && el.dataset && el.dataset.k === k) || null;
  }

  return { TOI_DA, trichChu, khoaTin, chuanHoa, themGhim, boGhim, laGhim, ghimGanNhat, chonPhanTu };
});
