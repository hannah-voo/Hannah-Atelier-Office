// Nội dung và tùy chọn thông báo đẩy (dùng trong sw.js qua importScripts và trong tests),
// và nội dung toast trong app. Tiêu đề dạng "<agent> - Claude finished", có dòng việc (chu_de),
// đoạn đầu câu trả lời (tra_loi), icon. Có requireInteraction để thông báo ở lại tới khi người dùng bấm X/vuốt
// hoặc sw.js tự đóng sau một khoảng ngắn. Không có nút hành động.
// Hàm thuần, không gọi mạng.
(function (root) {
  const TITLE_MAC_DINH = 'Hannah Atelier';
  const BODY = 'Có tin mới từ agent 💬';
  const MAX_CHU_DE = 80;
  const MAX_TRA_LOI = 160;

  // Rút gọn khoảng trắng, cắt theo số ký tự và thêm "…" nếu bị cắt.
  function tomTat(s, max) {
    const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max - 1) + '…' : t;
  }

  // Tiêu đề: "<tên> - Claude finished"; không có tên thì dùng mã agent; không có cả hai thì tên app.
  function tieuDe(id, ten) {
    const nhan = ten || id;
    return nhan ? nhan + ' - Claude finished' : TITLE_MAC_DINH;
  }

  // Làm sạch nội dung tin để xem trước: bỏ khối trích dẫn [[tra_loi|tên|...]] (kèm nội dung lồng trong đó)
  // và mọi mã [[...]] còn lại; phần chữ sau khối trích dẫn được giữ nguyên.
  // Ví dụ: "[[tra_loi|Lyra|[Từ Pulsar [Từ Pulsar - BQ-38...]]\nDuyệt giúp em" -> "Duyệt giúp em".
  function lamSachNoiDung(s) {
    const t = String(s == null ? '' : s);
    return t
      .replace(/\[\[tra_loi\|[\s\S]*?\]\]/g, ' ')
      .replace(/\[\[[\s\S]*?\]\]/g, ' ')
      .replace(/\[\[|\]\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Nội dung thông báo: dòng 1 là việc (chu_de), dòng 2 là đoạn đầu câu trả lời.
  // Web Notification không có trường phụ đề (subtitle), nên dòng việc nằm đầu phần body.
  // Cả hai dòng đều được làm sạch trước khi cắt.
  function noiDungThongBao(chu_de, tra_loi) {
    const dong = [tomTat(lamSachNoiDung(chu_de), MAX_CHU_DE), tomTat(lamSachNoiDung(tra_loi), MAX_TRA_LOI)].filter(Boolean);
    return dong.length ? dong.join('\n') : BODY;
  }

  // Tùy chọn showNotification: giữ thông báo trên màn hình tới khi người dùng bấm X/vuốt hoặc sw.js tự đóng sau vài giây.
  function tuyChonThongBao(noi) {
    const n = noi || {};
    return {
      body: noiDungThongBao(n.chu_de, n.tra_loi),
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'atelier-msg',
      renotify: true,
      requireInteraction: true
    };
  }

  // Nội dung toast trong app: tiêu đề "<tên> vừa trả lời", thân gồm việc và đoạn đầu câu trả lời.
  function noiDungToast(ten, chu_de, tra_loi) {
    const nhan = ten || 'Agent';
    return { title: nhan + ' vừa trả lời', body: noiDungThongBao(chu_de, tra_loi) };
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

  // Thời điểm (ms) của một tin trong /history; không đọc được thì -Infinity.
  function gioTin(at) {
    if (at == null || at === '') return -Infinity;
    const t = typeof at === 'number' ? at : Date.parse(at);
    return isNaN(t) ? -Infinity : t;
  }

  // Tin trả lời mới nhất của agent trong /history (bỏ qua tin của owner và tin cũ), hoặc null.
  // Có giờ thì lấy tin có giờ lớn nhất; không có giờ thì lấy tin đứng sau cùng.
  function tinAgentMoiNhat(history) {
    const ds = Array.isArray(history) ? history : [];
    let best = null, bestT = -Infinity;
    ds.forEach((m) => {
      if (!m || m.role !== 'assistant') return;
      const t = gioTin(m.at);
      if (!best || t >= bestT) { best = m; bestT = t; }
    });
    return best;
  }

  // Tên hiển thị của agent theo id trong danh sách truyền vào, hoặc null.
  function timTenAgent(list, id) {
    if (!id) return null;
    const ds = Array.isArray(list) ? list : [];
    const a = ds.find((q) => q && q.id === id);
    return a && a.name ? a.name : null;
  }

  // Dữ liệu push do Worker gửi (JSON): {agent, ten, chu_de, tra_loi}; ten là tên hiển thị của agent (không bắt buộc). Trả về null nếu không đúng dạng.
  function docDuLieuPush(data) {
    if (!data || typeof data !== 'object' || !data.agent) return null;
    return { agent: String(data.agent), ten: data.ten ? String(data.ten) : '', chu_de: data.chu_de || '', tra_loi: data.tra_loi || '' };
  }

  const api = {
    TITLE_MAC_DINH, BODY,
    tomTat, lamSachNoiDung, tieuDe, noiDungThongBao, tuyChonThongBao, noiDungToast,
    chonAgentMoiNhat, timTenAgent, docDuLieuPush, tinAgentMoiNhat
  };
  root.ThongBao = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
