// Nội dung và tùy chọn thông báo đẩy (dùng trong sw.js qua importScripts và trong tests).
// Tiêu đề dạng "<tên agent> - Claude finished", có nút "Đóng" và giữ trên màn hình tới khi bấm.
// Hàm thuần, không gọi mạng: lấy agent và tên từ dữ liệu truyền vào.
(function (root) {
  const TITLE_MAC_DINH = 'Hannah Atelier';
  const BODY = 'Có tin mới từ agent 💬';
  const HANH_DONG_DONG = 'dong';

  // Tiêu đề: "<tên> - Claude finished"; không có tên thì dùng mã agent; không có cả hai thì tên app.
  function tieuDe(id, ten) {
    const nhan = ten || id;
    return nhan ? nhan + ' - Claude finished' : TITLE_MAC_DINH;
  }

  // Tùy chọn showNotification: giữ thông báo tới khi bấm, có nút "Đóng".
  function tuyChonThongBao() {
    return {
      body: BODY,
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'atelier-msg',
      renotify: true,
      requireInteraction: true,
      actions: [{ action: HANH_DONG_DONG, title: 'Đóng' }]
    };
  }

  // Agent của tin có ms lớn nhất trong danh sách /inbox, hoặc null.
  function chonAgentMoiNhat(items) {
    const ds = Array.isArray(items) ? items : [];
    let best = null;
    ds.forEach((x) => {
      if (x && x.agent && (!best || (x.ms || 0) > (best.ms || 0))) best = x;
    });
    return best ? best.agent : null;
  }

  // Tên hiển thị của agent theo id trong danh sách agents.json, hoặc null.
  function timTenAgent(list, id) {
    if (!id) return null;
    const ds = Array.isArray(list) ? list : [];
    const a = ds.find((q) => q && q.id === id);
    return a && a.name ? a.name : null;
  }

  // Nút "Đóng" chỉ đóng thông báo, không mở hay focus cửa sổ.
  function laNutDong(action) {
    return action === HANH_DONG_DONG;
  }

  const api = { TITLE_MAC_DINH, BODY, HANH_DONG_DONG, tieuDe, tuyChonThongBao, chonAgentMoiNhat, timTenAgent, laNutDong };
  root.ThongBao = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
