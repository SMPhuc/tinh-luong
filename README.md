# Công cụ Tính Lương Theo Giờ Công (GitHub Pages)

Ứng dụng web tĩnh (`HTML` + `CSS` + `JavaScript`) giúp tính lương theo giờ công chuẩn của từng tháng (21 ngày, 22 ngày...), tăng ca, BHXH 10.5% và Thuế TNCN.

## Tính năng chính
- Tự động đếm số ngày làm việc (Thứ 2 – Thứ 6) theo Tháng/Năm và tính `Giờ công chuẩn = Ngày công × 8`, đồng thời cho phép nhập tay nếu công ty có quy ước riêng (ví dụ 178h).
- Tính `Lương giờ = (Lương đóng BH + Lương/thưởng khác) / Giờ công chuẩn`.
- Tính đầy đủ: Giờ thực tế (100%), Phép năm & Nghỉ lễ (100%), Tăng ca (150%, 200%, 300%), Các khoản cộng, BHXH/BHYT/BHTN (10.5%), Công đoàn, Tạm ứng, Thuế TNCN lũy tiến.
- Bảng so sánh nhanh đơn giá/giờ và thực lãnh giữa các tháng 20, 21, 22, 23 ngày công.
- Lưu tự động vào `localStorage` của trình duyệt.

## Cách đưa lên GitHub Pages
1. Tạo repository mới trên GitHub (ví dụ `tinh-luong`).
2. Đẩy toàn bộ các file (`index.html`, `styles.css`, `app.js`, `README.md`) lên nhánh `main`.
3. Vào **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main** / **(root)** → nhấn **Save**.
4. Đợi khoảng 1 phút và mở đường dẫn `https://<username>.github.io/<repo-name>/`.
