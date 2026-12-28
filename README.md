# Công cụ Tính Lương Theo Giờ Công (GitHub Pages + Firebase)

Ứng dụng web tĩnh (`HTML` + `CSS` + `JavaScript` ES Module) giúp tính lương theo giờ công chuẩn của từng tháng (21 ngày, 22 ngày...), tăng ca, BHXH 10.5%, Thuế TNCN và lưu trữ bảng lương trên Firebase Cloud Firestore.

## Tính năng chính
- Tự động đếm số ngày làm việc (Thứ 2 – Thứ 6) theo Tháng/Năm và tính `Giờ công chuẩn = Ngày công × 8`, đồng thời cho phép nhập tay nếu công ty có quy ước riêng.
- Tính `Lương giờ = (Lương đóng BH + Lương/thưởng khác) / Giờ công chuẩn`.
- Tính đầy đủ: Giờ thực tế (100%), Phép năm & Nghỉ lễ (100%), Tăng ca (150%, 200%, 300%), Các khoản cộng, BHXH/BHYT/BHTN (10.5%), Công đoàn, Tạm ứng, Thuế TNCN lũy tiến.
- Lưu, xem lại, nạp lại và xóa bảng lương trực tiếp trên **Firebase Firestore** (collection `payrolls`).

## Lưu ý cấu hình Firestore Rules
Nếu gặp lỗi `permission-denied` khi lưu hoặc tải danh sách, hãy mở **Firebase Console → Firestore Database → Rules** (project `checkbills-smphuc`) và đảm bảo cho phép đọc/ghi collection `payrolls`:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /payrolls/{document=**} {
      allow read, write: if true;
    }
  }
}
```
