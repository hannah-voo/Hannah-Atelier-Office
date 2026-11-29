// Danh sách lệnh gợi ý theo agent (một file cấu hình duy nhất cho menu "/" trong chat).
// Thêm hoặc sửa lệnh chỉ cần sửa file này. Lệnh không có trong danh sách thì agent đó không hiện menu.
// Tên lệnh phải khớp với lệnh mà Worker xử lý (worker/live/worker.js, bộ xử lý lệnh mã A).
(function (root) {
  const LENH_THEO_AGENT = {
    'cmd-03': [
      { ten: '/nhac', mo_ta: 'Đặt nhắc việc. Ví dụ: /nhac 15:00 gọi khách Lan' }
    ],
    'cmd-04': [
      { ten: '/bao-cao-ads', mo_ta: 'Báo cáo ads theo brand và tháng. Ví dụ: /bao-cao-ads asia-new-vision 11/2026' }
    ]
  };
  // /doi đổi model tạm thời 24 giờ, áp dụng cho mọi agent (Worker xử lý). Menu liệt kê từng model.
  const LENH_DOI = [
    { ten: '/doi gemini', mo_ta: 'Đổi tạm thời sang Gemini trong 24 giờ' },
    { ten: '/doi haiku', mo_ta: 'Đổi tạm thời sang Claude Haiku 5.5 trong 24 giờ' },
    { ten: '/doi sonnet', mo_ta: 'Đổi tạm thời sang Claude Sonnet 5.5 trong 24 giờ' },
    { ten: '/doi deepseek', mo_ta: 'Đổi tạm thời sang DeepSeek trong 24 giờ' },
    { ten: '/doi VertexAI', mo_ta: 'Đổi tạm thời sang Gemini qua Vertex (credit Google Cloud) trong 24 giờ, đến 18/02/2027' }
  ];
  // Mã model theo agent (bảng org/agent-models.md của repo Hannah-Atelier, giữ bản cũ: B, C dự phòng Anthropic).
  // Tên model là mặc định trong code; giá trị thật trên Cloudflare có thể khác.
  const MA_THEO_AGENT = {
    'cmd-01': 'C', 'cmd-02': 'E', 'cmd-03': 'E', 'cmd-04': 'E', 'cmd-05': 'B', 'cmd-06': 'E', 'cmd-07': 'E',
    'bq-08': 'E', 'bq-09': 'B', 'bq-10': 'F', 'bq-11': 'E', 'bq-12': 'F', 'bq-13': 'B', 'bq-14': 'B', 'bq-15': 'F', 'bq-32': 'C',
    'mka-16': 'E', 'mka-17': 'B', 'mka-18': 'F', 'mka-19': 'E', 'mka-20': 'F', 'mka-21': 'B', 'mka-22': 'B', 'mka-23': 'F', 'mka-33': 'C',
    'el-24': 'E', 'el-25': 'B', 'el-26': 'F', 'el-27': 'E', 'el-28': 'F', 'el-29': 'B', 'el-30': 'B', 'el-31': 'F', 'el-34': 'C'
  };
  const MO_TA_MA = {
    B: 'Gemini gemini-3.6-flash (mã B)',
    C: 'Gemini gemini-3.6-flash (mã C)',
    E: 'DeepSeek deepseek-v4-flash (mã E)',
    F: 'DeepSeek deepseek-v4-flash (mã F)'
  };
  // Lệnh riêng của agent, rồi "/doi" kèm model mặc định, rồi các lệnh /doi dùng chung. Không có agent thì không có menu.
  function danhSachCua(agentId) {
    if (!agentId) return [];
    const ma = MA_THEO_AGENT[agentId];
    const macDinh = ma ? [{ ten: '/doi', mo_ta: 'Model mặc định: ' + MO_TA_MA[ma] }] : [];
    return [...(LENH_THEO_AGENT[agentId] || []), ...macDinh, ...LENH_DOI];
  }
  function khopRoi(ten, q) {
    let i = 0;
    for (const c of ten) { if (i < q.length && c === q[i]) i++; }
    return i === q.length;
  }
  // Trả danh sách lệnh khớp với ô nhập. Menu chỉ hiện khi ô bắt đầu bằng "/" và chưa có khoảng trắng sau tên lệnh.
  function locLenh(agentId, text) {
    const v = String(text == null ? '' : text);
    if (!v.startsWith('/')) return [];
    const q = v.slice(1);
    if (/\s/.test(q)) return [];
    const ds = danhSachCua(agentId);
    const qs = q.toLowerCase();
    // Khớp đầu từ trước, sau đó khớp rời (các chữ gõ nằm đúng thứ tự trong tên): "/na" khớp "/nhac"
    const ten = (l) => l.ten.slice(1).toLowerCase();
    const dau = ds.filter((l) => ten(l).startsWith(qs));
    const roi = ds.filter((l) => !dau.includes(l) && khopRoi(ten(l), qs));
    return [...dau, ...roi];
  }
  const api = { LENH_THEO_AGENT, LENH_DOI, MA_THEO_AGENT, MO_TA_MA, locLenh };
  root.LENH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
