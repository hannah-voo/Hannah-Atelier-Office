# Hannah Atelier Office — prototype

Prototype một file (`index.html`, CSS và JS nội tuyến). Không thay `index.html` ở gốc repo.

## Mở

Mở qua HTTP cục bộ (module three.js không chạy từ `file://` trong Chrome):

```sh
cd prototype/hannah-atelier-office
python3 -m http.server 8080
# rồi mở http://localhost:8080/
```

Tham số mở nhanh (phục vụ kiểm thử và chụp ảnh): `?theme=light`, `?view=3d`, `?chat=1`, `?org=asia`, `?agent=iris`, `?settings=1`.

## Thành phần

- `three.module.js`, `three.core.js`: three.js r187.0 (npm, phát hành 2026-10-30), copy nguyên văn. Tải qua importmap `./three.module.js`.
- Nếu không tải được three.js, cảnh 3D ẩn và hiện thông báo; dashboard và danh sách vẫn chạy.
- Font: Google Fonts (Bricolage Grotesque, Hanken Grotesk, Orbitron, Audiowide). Không tải được thì dùng font hệ thống. Không có CDN JS nào khác.
- Dữ liệu mẫu hoàn toàn giả: 4 tổ chức, 8 phòng ban, 18 agent.
- Chat chỉ là mô phỏng: trả lời mẫu, không gọi API, không gửi dữ liệu ra ngoài. Passcode xóa lịch sử là `1234` (chỉ dùng cho prototype).

## Kiểm thử

```sh
node --test prototype/hannah-atelier-office/test.mjs
```

Test kiểm logic lọc, đếm, đồng bộ chọn (tổ chức, phòng ban, agent), tỷ lệ tương phản của token, và việc không có script CDN ngoài.

Ảnh chụp ở `screenshots/` (sáng và tối, 390px và 1280px).
