# Hannah Atelier Office — prototype

Prototype một file (`index.html`, CSS và JS nội tuyến). Không thay `index.html` ở gốc repo.

## Mở

```sh
cd prototype/hannah-atelier-office
python3 -m http.server 8080
# rồi mở http://localhost:8080/
```

Tham số mở nhanh (phục vụ kiểm thử và chụp ảnh): `?theme=light`, `?org=asia`, `?status=waiting`, `?agent=iris`, `?settings=1`.

## Thành phần

- Dashboard: hero với địa cầu `planet.png` (lấy từ repo), bộ lọc tổ chức, 4 thẻ KPI, thẻ tổ chức, biểu đồ donut và cột theo phòng ban, bảng agent có tìm kiếm và lọc, chi tiết agent.
- Sáng / Tối và khu Cài đặt (màu nhấn, cỡ chữ, sao nền, giảm chuyển động).
- Không dùng three.js, không có cảnh 3D, không có trợ lý chat.
- Font: Google Fonts (Bricolage Grotesque, Hanken Grotesk, Orbitron, Audiowide). Không tải được thì dùng font hệ thống. Không có script CDN nào.
- Dữ liệu mẫu hoàn toàn giả: 4 tổ chức, 8 phòng ban, 18 agent.

## Kiểm thử

```sh
node --test prototype/hannah-atelier-office/test.mjs
```

Test kiểm logic lọc, đếm, đồng bộ chọn, tỷ lệ tương phản của token, không có script CDN ngoài, không còn 3D/chat, và `planet.png` tồn tại.
