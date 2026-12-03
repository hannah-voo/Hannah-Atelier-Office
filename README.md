Hannah Atelier Office

Trang tĩnh hiển thị trạng thái các agent: xem dạng văn phòng 3D hoặc dạng danh sách.

Danh sách agent không nằm trong repo: trang lấy từ Worker (POST /agents_danh_sach, gửi kèm mật khẩu chat) sau khi nhập mật khẩu. Trạng thái: ready, waiting, idle, off, planned. Trường sub là phòng ban (dùng cho Bách Quang).

Chạy thử trên máy:

python3 -m http.server 8000

rồi mở http://localhost:8000

Thư viện Three.js (MIT, xem LICENSE) đã đi kèm trong repo, nên không cần cài thêm.

Không đưa token, file .env, số liệu quảng cáo hay thông tin khách hàng vào repo này.
