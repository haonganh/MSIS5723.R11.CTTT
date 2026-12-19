# Rally Court — Ứng dụng web đặt sân cầu lông

Ứng dụng full-stack phục vụ đặt sân cầu lông, lễ tân tiếp nhận/thu tiền tại quầy và quản trị báo cáo/sân/giá/tài khoản, triển khai đầy đủ 33 use case (`UC01`–`UC33`), 27 luồng nghiệp vụ (`AD01`–`AD27`) và 26 màn hình thiết kế V2 (`UI-01`–`UI-25`, `UI-07A`).

## 1. Công nghệ & phiên bản kiểm chứng

- **Node.js**: `v24.15.0` (tương thích Node.js LTS `>= 20.x`)
- **npm**: `11.12.1`
- **Frontend**: React 19 + TypeScript strict + Vite 6, React Router 7, Axios, Tailwind CSS 4, shadcn/ui (Radix Dialog/Slot), Lucide React, Recharts, GSAP (tôn trọng `prefers-reduced-motion`)
- **Backend**: Node.js + Express + TypeScript strict, REST JSON, `mssql`, `bcrypt` (cost 12), `jsonwebtoken` (cookie `HttpOnly`, `SameSite=Lax`)
- **Database**: Microsoft SQL Server local, database `RallyCourt_Preview` (giữ nguyên 5 bảng, 38 cột, 4 khóa ngoại)
- **Kết nối**: Trình duyệt → `http://localhost:5173` → Vite proxy `/api` → `http://localhost:3000` → SQL Server (`localhost:1433`)

## 2. Chuẩn bị SQL Server & dữ liệu

1. Mở SSMS hoặc dùng `sqlcmd` kết nối tới SQL Server local (Mixed Mode đã bật).
2. Chạy file gốc [database/RallyCourt_Preview.sql](database/RallyCourt_Preview.sql) đúng một lần để tạo database `RallyCourt_Preview`, 5 bảng và dữ liệu mẫu (`3` tài khoản, `5` sân, `4` quy tắc giá, `4` đơn đặt sân, `1` phiếu thu):

```powershell
sqlcmd -S localhost -E -b -i database\RallyCourt_Preview.sql
```

3. Tạo login SQL quyền tối thiểu cho ứng dụng (chỉ cấp `db_datareader` và `db_datawriter` trên `RallyCourt_Preview`, **không** cấp `sysadmin` hay `db_owner`):

```sql
CREATE LOGIN [rally_app] WITH PASSWORD = N'<MậtKhẩuMạnhCủaBạn>', DEFAULT_DATABASE = [RallyCourt_Preview];
GO
USE [RallyCourt_Preview];
GO
CREATE USER [rally_app] FOR LOGIN [rally_app];
ALTER ROLE [db_datareader] ADD MEMBER [rally_app];
ALTER ROLE [db_datawriter] ADD MEMBER [rally_app];
GO
```

4. *(Tùy chọn cho buổi demo)* Nạp thêm dữ liệu demo riêng cho đơn `B`, `C`, `D` và cặp đơn ranh giới hủy 4 giờ (chỉ chạy trên database demo, script tránh chèn trùng và không sửa dữ liệu cũ):

```powershell
sqlcmd -S localhost -E -b -i database\02_demo_bookings.sql
```

5. *(Chỉ đọc)* Đối chiếu quan hệ đơn, thanh toán, doanh thu và phát hiện trùng lịch bất kỳ lúc nào:

```powershell
sqlcmd -S localhost -E -i database\03_verify.sql
```

## 3. Cấu hình biến môi trường

Sao chép [backend/.env.example](backend/.env.example) thành `backend/.env` và điền `DB_PASSWORD` (khớp mật khẩu của `rally_app`) cùng `JWT_SECRET` (chuỗi ngẫu nhiên tối thiểu 16 ký tự):

```env
NODE_ENV=development
PORT=3000
APP_ORIGIN=http://localhost:5173
DB_SERVER=localhost
DB_PORT=1433
DB_DATABASE=RallyCourt_Preview
DB_USER=rally_app
DB_PASSWORD=<điền mật khẩu SQL của bạn>
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true
JWT_SECRET=<điền chuỗi bí mật tối thiểu 32 ký tự>
```

> Lưu ý: `DB_TRUST_SERVER_CERTIFICATE=true` chỉ dùng trên máy phát triển local có chứng chỉ tự ký. Không commit `backend/.env` lên Git (`.gitignore` đã chặn sẵn).

## 4. Cài đặt thư viện & chạy ứng dụng

Cài đặt từ lockfile cho cả root, `backend` và `frontend`:

```powershell
npm ci
npm --prefix backend ci
npm --prefix frontend ci
```

Các lệnh chuẩn từ thư mục root `RallyCourt/`:

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy đồng thời Backend (`tsx watch`, cổng `3000`) và Frontend (`vite`, cổng `5173`) |
| `npm run build` | Biên dịch TypeScript strict cho Backend (`tsc`) và kiểm tra TypeScript + build Vite cho Frontend (`tsc -b && vite build`) |
| `npm run lint` | Chạy ESLint cho cả `backend` và `frontend` |
| `npm test` | Chạy kiểm thử đơn vị cho các quy tắc nghiệp vụ cốt lõi (`time`, `ids`, `pricing`, `cancellations`) |

Chạy bản build sản xuất của backend:

```powershell
npm --prefix backend run start
```

## 5. URL & tài khoản demo local

- **Ứng dụng web**: `http://localhost:5173`
- **API Backend**: `http://localhost:3000/api` (truy cập qua Vite proxy từ trình duyệt)

Tài khoản mẫu có sẵn trong `RallyCourt_Preview.sql` (chỉ dùng trên môi trường local):

| Vai trò | Username | Mật khẩu mẫu | Trang mặc định sau đăng nhập |
|---|---|---|---|
| Customer | `customer01` | `Demo@123` | `/customer` |
| Reception Staff | `staff01` | `Demo@123` | `/staff` |
| Manager | `manager01` | `Demo@123` | `/manager` |

Chi tiết kịch bản demo 3 trình duyệt độc lập xem tại [docs/demo.md](docs/demo.md), kết quả kiểm chứng thực tế xem tại [docs/verification.md](docs/verification.md).

## 6. Giới hạn thiết kế theo lược đồ SQL (Mục 5.6)

- **Đối soát thanh toán tại quầy (`UC25`)**: Bảng `PAYMENT` chỉ lưu tối đa một bản ghi cho mỗi booking và không tách bảng chứng từ ngân hàng. Chức năng *Update payment status* chỉ cho phép đối soát thủ công tại quầy từ `Unpaid` → `Paid` trên bản ghi sẵn có khi nhân viên nhập khớp mã phiếu (`paymentId`), phương thức, số tiền và thời điểm thu đã đối chiếu chứng từ gốc (không phải xác thực ngân hàng tự động); hệ thống giữ nguyên `recordedBy` gốc và không tạo phiếu thứ hai.
- **Lưu yêu cầu hủy (`UC15`/`UC22`)**: Bảng `BOOKING` chỉ lưu một bộ trường yêu cầu hủy (`requestStatus`, `submittedAt`, `category`, `reason`). Không cho gửi yêu cầu trùng khi đang `Awaiting Review`; nếu khách đủ điều kiện gửi lại sau khi lần trước bị `Rejected`, kết quả mới sẽ thay thế kết quả cũ khi xác nhận gửi thành công (không tạo thêm bảng nhật ký).
