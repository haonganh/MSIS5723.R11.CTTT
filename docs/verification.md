# Rally Court — Hồ sơ kiểm chứng (M0–M6, UI 26 màn hình, T01–T24)

- **Ngày kiểm chứng**: 2026-12-19 (múi giờ `Asia/Ho_Chi_Minh`, +07:00)
- **Môi trường thực tế**: Windows, Node.js `v24.15.0`, npm `11.12.1`, Microsoft SQL Server local (`TUNASS` / `MSSQLSERVER`, cổng `1433`, Mixed Mode)
- **Database**: `RallyCourt_Preview` (5 bảng, 38 cột, 4 khóa ngoại — giữ nguyên lược đồ gốc), ứng dụng kết nối bằng login quyền tối thiểu `rally_app` (`db_datareader` + `db_datawriter` chỉ trên `RallyCourt_Preview`, `IS_SRVROLEMEMBER('sysadmin') = 0`, `IS_MEMBER('db_owner') = 0`).

---

## 1. Tiến độ theo mốc M0–M6

| Mốc | Nội dung đã triển khai | Lệnh thực chạy & kết quả | Lỗi / lưu ý còn lại |
|---|---|---|---|
| **M0** | Cài đặt root/backend/frontend packages, `tsconfig` strict, `vite.config.ts` proxy `/api` (5173 → 3000), `env.ts`, `db.ts` (`SELECT 1`, `useUTC: true`), nạp `database/RallyCourt_Preview.sql`, cấu hình login `rally_app` & `backend/.env`. | `sqlcmd -S localhost -E -b -i database\RallyCourt_Preview.sql` → `0`; kiểm tra 5 bảng / 38 cột / 4 FK / 5 sân đọc được bởi `rally_app`. | Không. |
| **M1** | Layout (`CustomerLayout`, `OperationsLayout`), theme V2 (`#F4F6F2`, `#142E29`, `#00694E`, `#064739`, `#073F34`, `#CEFC64`), SVG cầu + CSS sân, `UI-01`–`03`, `AuthProvider`, `RequireRole`, `authenticate` (nạp lại role/status mỗi request), `authorize`, kiểm tra `Origin`. | Kiểm thử Chrome headless + HTTP qua proxy: login 3 vai trò chuyển đúng `/customer`, `/staff`, `/manager`; F5 giữ phiên (`GET /api/auth/me`); Sign out xóa cookie; Customer mở `/manager` bị chặn (`403` API & redirect `/customer`). | Không. |
| **M2** | `UI-04`, `05`, `06`, `07`, `15`, `16`, `17`; `courts.service`, `pricing.service`, `bookings.service`, `profile.service`; khóa `COURT WITH (UPDLOCK, HOLDLOCK)` khi đặt sân; lưu nháp khách vãng lai bằng `sessionStorage`. | Unit test `time.test.ts`, `ids.test.ts`, `pricing.service.test.ts` (PASS); chạy thật đặt `BKMXU67PGGK4MDMY` (Weekday 16–18h = `170,000 ₫`) & race hai phiên cùng đặt `C02` 19–20h (`[201, 409 SLOT_UNAVAILABLE]`). | Không. |
| **M3** | `UI-08`, `09`, `11`, `24`; luồng Confirm, Reject, Check in (`arrivedAt`), Record payment (không điền sẵn số thực nhận), Update payment status (UC25 đối soát thủ công), Complete (AD18). | Chạy thật trên `BKDEMO_B`, `BKDEMO_C`, `BKDEMO_D` (`PDEMO_D`): chặn Complete sớm (`409`), thu tiền một lần (`201`), chặn thu trùng (`409`), đối soát `PDEMO_D` giữ nguyên `recordedBy = U02`, chặn đảo `Paid → Unpaid`. | Không. |
| **M4** | `UI-07A`, `UI-10`, `cancellations.service` (UC15, UC16 dùng chung, UC22); phân loại chuẩn 4 giờ theo giờ server cắt tròn giây. | Unit test `cancellations.service.test.ts` (PASS); chạy thật trên `BKDEMO_FREE` (`14:00` → `Free`), `BKDEMO_LATE` (`14:01` → `Late`, kiểm chứng gửi lại sau `Rejected` thay thế kết quả cũ), duyệt `Free` trả sân `C01 18:00`, từ chối `Late` giữ sân, race 2 phiên Staff cùng duyệt (`[200, 409 ALREADY_PROCESSED]`), và kiểm chứng live trên SQL + Chrome nhánh yêu cầu quá giờ chơi (`BKT15EXP` ẩn `Approve`, API `Approve` chặn `409 CANNOT_APPROVE`, đóng bằng `Decline` kèm lý do giữ `Confirmed`). | Không. |
| **M5** | `UI-12`, `13`, `14`, `18`–`23`, `25`; `reports.service`, `courts.service` (quản trị), `pricing.service` (quản trị), `accounts.service`, `POST /api/manager/review` (so sánh Before/After + dấu phiên bản SHA-256). | Chạy thật báo cáo `days=1/3/7` khớp `03_verify.sql` (`250,000 ₫`); chặn bảo trì/thu hẹp giờ trên `C01` có đơn mở (`409`); chặn `VERSION_CONFLICT` (`409`); thêm giá tương lai `2027-01-01` không đổi `quotedPrice` đơn cũ; Disable tài khoản chặn ngay phiên JWT đang mở (`401`). | Không. |
| **M6** | Viết `database/02_demo_bookings.sql`, `database/03_verify.sql`, `README.md`, `docs/demo.md`, `docs/verification.md`; kiểm tra 26 màn hình (1440px) + mobile (390px) cả 3 vai trò; kiểm thử click trực tiếp các hộp thoại xác nhận/review/đối soát trong Chrome; kiểm thử khởi động lại Express (`T09`); chạy `npm run build`, `npm run lint`, `npm test`. | `npm run build` (0 lỗi, không còn cảnh báo chunk >500 kB), `npm run lint` (0 lỗi, 0 cảnh báo), `npm test` (18/18 PASS), `03_verify.sql` (0 trùng lịch, 0 bất thường dữ liệu), T09 khởi động lại Express giữ đủ dữ liệu. | Không. |

---

## 2. Kết quả kiểm tra Build, Lint & Unit Tests

| Hạng mục | Lệnh chạy | Kết quả | Trạng thái |
|---|---|---|---|
| Backend & Frontend Build | `npm run build` (`tsc` + `tsc -b && vite build`) | Exit code `0`, 0 lỗi TypeScript, tách chunk vendor gọn dưới 500 kB | **PASS** |
| Backend & Frontend Lint | `npm run lint` (`eslint src` + `eslint .`) | Exit code `0`, 0 lỗi, 0 cảnh báo | **PASS** |
| Unit Tests nghiệp vụ | `npm test` (`tsx --test src/**/*.test.ts`) | `18/18` tests PASS (`time`, `ids`, `pricing` gồm xung đột giá nửa giờ hiệu lực mới, `cancellations`) | **PASS** |
| SQL Script `02_demo_bookings.sql` | Chạy 2 lần liên tiếp qua `sqlcmd` | Exit code `0`, không chèn trùng | **PASS** |
| SQL Script `03_verify.sql` | Chạy qua `sqlcmd` sau toàn bộ luồng T01–T24 | `5` bảng, `38` cột, `4` FK, `0` trùng lịch, `0` bất thường, doanh thu khớp `250,000 ₫` | **PASS** |

---

## 3. Kiểm chứng 26 màn hình V2 (1440 px) & luồng di động (390 px)

Tất cả 26 màn hình được mở thật trên Google Chrome headless (1440×960) nối qua Vite (`localhost:5173`) → Express (`localhost:3000`) → SQL Server (`RallyCourt_Preview`), kiểm tra không có lỗi console, không có ngoại lệ trang, không có HTTP 5xx, và đối chiếu ảnh chụp thực tế với bộ ảnh `docs/design/v2/`.

| Mã UI | Route | Nội dung kiểm tra trực quan ở 1440 px | Trạng thái |
|---|---|---|---|
| **UI-01** | `/` | Header Public, banner `#064739` + CSS sân + SVG cầu, 4 thẻ KPI (`4`, `70,000 ₫`, `90,000 ₫`, `At reception`). | **PASS** |
| **UI-02** | `/login` | Card hai cột, bảng sân `"See you on court."`, form Username/Password, `Sign in →`, `Create a customer account`. | **PASS** |
| **UI-03** | `/register` | Card hai cột, 5 trường nhập + `Create account` + `Already registered? Sign in`. | **PASS** |
| **UI-04** | `/customer` | Banner `"Welcome back. Ready to play?"`, 4 thẻ KPI, `My reservations` hiển thị tối đa 2 đơn hoạt động + `View all`. | **PASS** |
| **UI-05** | `/courts` | Banner `"Find a court"`, lưới 1 giờ, ô chọn màu xanh có dấu ✓, Court 05 gạch chéo `—`, `Earlier hours`, `Your selection` (`170,000 ₫`). | **PASS** |
| **UI-06** | `/booking/review` | Card căn giữa `Booking details`, tách giá từng giờ, `Total`, `Confirm booking`, `Edit selection`. | **PASS** |
| **UI-07** | `/my-bookings` | Bảng đủ 7 cột, badge trạng thái, `View details` và `Request Cancellation` trên dòng đủ điều kiện, `Book a court`. | **PASS** |
| **UI-07A** | Dialog từ 07/17 | Dialog `Request Cancellation` hiển thị `Session`, `Current estimate`, `Free cancellation deadline`, `Keep booking`, `Submit request`. | **PASS** |
| **UI-08** | `/staff` | Sidebar `#073F34`, 4 thẻ KPI (`Bookings today`, `Pending`, `Checked in`, `Awaiting review`), `Reception queue`, `Cancellation requests`. | **PASS** |
| **UI-09** | `/staff/bookings` | Bộ lọc Date/Court/Search + tab trạng thái + nút Confirm/Reject/Review/Check in/Details/Record payment/Complete. | **PASS** |
| **UI-10** | `/staff/cancellations` | Bảng `Awaiting review`, liệt kê cả đơn hôm nay (`BKDEMO_FREE`, `BKDEMO_LATE`) và ngày mai (`BK02`), badge `Free`/`Late`. | **PASS** |
| **UI-11** | `/staff/bookings/:id/payment` | Hiển thị `Amount due`, chọn `Cash`/`Bank Transfer`, ô `Amount received` rỗng ban đầu (không điền giả định), `Confirm full payment`. | **PASS** |
| **UI-12** | `/manager` | `Revenue & bookings`, chọn Today/3/7 ngày, 4 thẻ KPI, biểu đồ cột Recharts (nhãn nghìn đồng trên từng cột, ngày 0 hiện `0`), `Booking status`, `Recent receipts`. | **PASS** |
| **UI-13** | `/manager/courts` | Bảng sân, badge `Active`/`Maintenance`, `Add court`, `Edit court`, `Set maintenance`/`Reopen`. | **PASS** |
| **UI-14** | `/manager/prices` | Bảng giá `Weekday`/`Weekend`, giờ 24h, `Hourly rate (VND)`, `Effective from`, `Add rule`, `Edit rule`. | **PASS** |
| **UI-15** | `/my-profile` | Hiển thị `Full name`, `Username`, `Email`, `Phone number`, `Back to dashboard`, `Edit profile`. | **PASS** |
| **UI-16** | `/my-profile/edit` | `Username` chỉ đọc, sửa 3 trường liên hệ, `Cancel`, `Save changes`. | **PASS** |
| **UI-17** | `/my-bookings/:id` | Chi tiết `Booking status`, `Court`, `Session`, `Quoted price`, `Arrival`, `Payment`, `Cancellation`, `Request Cancellation`. | **PASS** |
| **UI-18** | `/manager/courts/new` | Form thêm sân (`Court code`, `Court name`, `Opening time`, `Closing time`, `Status: Active`). | **PASS** |
| **UI-19** | `/manager/courts/:code/edit` | `Court code` chỉ đọc, sửa tên/giờ, `Review changes`. | **PASS** |
| **UI-20** | `/manager/accounts` | Hiển thị `Customer` và `Reception Staff`, ẩn `Manager`, `Create staff account`, `Edit account`, `Disable`/`Enable`. | **PASS** |
| **UI-21** | `/manager/accounts/new` | `Role: Reception Staff` cố định, mật khẩu che ký tự, `Create account`. | **PASS** |
| **UI-22** | `/manager/accounts/:id/edit` | `Role` cố định, sửa 4 trường + `Review changes`. | **PASS** |
| **UI-23** | Dialog từ 20 | Dialog `Disable account?` / `Enable account?` hiển thị Account, Role, Current status, New status, hậu quả, `Confirm disable`. | **PASS** |
| **UI-24** | `/staff/bookings/:id/payment/details` | Chi tiết thanh toán, hiển thị `PDEMO_D · Bank Transfer`, ghi chú đối soát tại quầy và nút `Update payment status`. | **PASS** |
| **UI-25** | `/manager/prices/new` & `/:id/edit` | Form quy tắc giá (`Day type`, `Start time`, `End time`, `Hourly rate`, `Effective from`, `Review rule`). | **PASS** |
| **Mobile 390 px** | `/`, `/courts`, `/my-bookings`, `/staff/*`, `/manager/*` | Menu thu gọn bằng nút hamburger; lưới sân và bảng cuộn ngang trong vùng riêng (`scrollWidth = 390`); đơn đặt sân chuyển dạng thẻ với `View details` và `Request Cancellation` hiển thị trực tiếp. | **PASS** |

### 3.1. Ảnh chụp bằng chứng đã lưu (`docs/evidence/`) & kiểm tra Accessibility (ARIA / Bàn phím)

- **Ảnh chụp màn hình đã lưu (ẩn dữ liệu nhạy cảm, đối chiếu ở `1440 px` và `390 px`)**:
  - Lịch sân: [01-courts-1440.png](evidence/01-courts-1440.png), [02-courts-390.png](evidence/02-courts-390.png)
  - Đơn có nút hủy & đơn đang chờ: [03-my-bookings-1440.png](evidence/03-my-bookings-1440.png), [04-my-bookings-390.png](evidence/04-my-bookings-390.png), [05-cancel-dialog-1440.png](evidence/05-cancel-dialog-1440.png)
  - Cập nhật hồ sơ: [06-edit-profile-1440.png](evidence/06-edit-profile-1440.png), [07-edit-profile-390.png](evidence/07-edit-profile-390.png)
  - Thao tác lễ tân & duyệt hủy: [08-staff-bookings-1440.png](evidence/08-staff-bookings-1440.png), [09-staff-cancellations-1440.png](evidence/09-staff-cancellations-1440.png)
  - Bảng giá & quản lý tài khoản: [10-manager-prices-1440.png](evidence/10-manager-prices-1440.png), [11-manager-accounts-1440.png](evidence/11-manager-accounts-1440.png)
- **Kiểm tra cây Accessibility (Chrome CDP `Accessibility.getFullAXTree`) & bàn phím**:
  - Kiểm tra 13 ngữ cảnh gồm `/courts` (`1440`/`390`), `/my-bookings` (`1440`/`390`), `/my-profile/edit` (`1440`/`390`), `/staff/bookings`, `/staff/cancellations`, `/manager/prices`, `/manager/accounts` và 3 hộp thoại chính (`CancellationDialog`, `ConfirmActionDialog`, `AccountStatusDialog`).
  - Kết quả: **`0` điều khiển thiếu nhãn** (`unnamedControlsTotal = 0`), **`0` lỗi tràn ngang**, **`0` ngoại lệ trang**; các hộp thoại khai báo đúng `role="dialog"` kèm tiêu đề (`Request Cancellation`, `Confirm booking?`, `Disable account?`) và đóng sạch bằng phím `Escape`.
- **Kiểm thử mô phỏng 24 giờ cho `database/02_demo_bookings.sql`**:
  - Chạy mô phỏng toàn bộ **48 kịch bản** (`24 khung giờ 00:00–23:59 VN × Ngày thường / Cuối tuần`) trực tiếp trong transaction `ROLLBACK` trên SQL Server (`RallyCourt_Preview`) với đầy đủ ràng buộc `CHECK`/`FK`: **`48/48` PASS**, **`0` trùng lịch**, **`48/48` chèn hợp lệ cặp ranh giới 4 giờ (`Free`/`Late`)**.
- **Kiểm thử cài mới sạch từ GitHub (`git clone` + `npm ci`)**:
  - Clone mới từ `https://github.com/haonganh/MSIS5723.R11.CTTT.git`, chạy `npm ci` (root, `backend`, `frontend`), `npm run build`, `npm run lint` và `npm test` (chạy sạch không cần `backend/.env` nhờ nạp lười cấu hình môi trường cho unit test trong khi vẫn kiểm tra chặt ngay khi khởi động server).

---

## 4. Checklist nghiệm thu T01–T24 (TRACEABILITY.md)

| Mã | Dữ liệu | Bước thực hiện | Mong đợi | Thực tế | Bằng chứng | Trạng thái |
|---|---|---|---|---|---|---|
| **T01** | `customer01`, `staff01`, `manager01` | Đăng nhập 3 tài khoản; Customer gọi `/api/manager/reports`, `/api/staff/overview` và mở `/manager`; gửi write với `Origin` lạ. | Mỗi vai trò đến đúng trang; Customer nhận `403` / bị redirect; Origin lạ nhận `403`. | Đạt đúng trên cả trình duyệt và API. | Chrome CDP (`T01-customer-block-manager`) + Live E2E `T01` PASS. | **PASS** |
| **T02** | `C01`, `2026-12-21 16:00–18:00` | Chưa đăng nhập chọn 2 giờ trên `/courts`, bấm `Review booking →`, đăng nhập `customer01`; kiểm tra guest gọi `POST /api/bookings`. | Giữ đúng lựa chọn sang `/booking/review` (`170,000 ₫`); không tự đặt trước khi xác nhận; guest gọi POST bị `401`. | Chuyển đúng `/login` → `/booking/review` giữ nguyên `170,000 ₫`; guest POST nhận `401`. | Chrome CDP (`T02-guest-redirect`, `UI-06`) + Live E2E `T02` PASS. | **PASS** |
| **T03** | `C01`, Thứ Hai `2026-12-21 16:00–18:00` & CN `2026-12-20` | Báo giá ngày thường và cuối tuần; đặt ca ngày thường `16:00–18:00` + ca liền kề `18:00–19:00`; thử sai `expectedPrice`. | Ngày thường `70k + 100k = 170k`, cuối tuần `90k + 120k = 210k`; sai giá `409 PRICE_CHANGED`; lưu `170,000`; ca `18:00–19:00` đặt được. | Tạo `BKMXU67PGGK4MDMY` (`170,000 ₫`, `Pending`) & `BKMXU67PI386H3FO` (`100,000 ₫`). | Live E2E `T03` + `03_verify.sql`. | **PASS** |
| **T04** | `C02`, `2026-12-21 19:00–20:00` | Hai phiên khách (`customer01`, `cust_v_851159`) gửi song song `Promise.all` đặt cùng sân & khung giờ. | Chỉ 1 đơn `201`, phiên kia `409 SLOT_UNAVAILABLE`. | Kết quả đúng `[201 (BKMXU67SII63IEGE), 409 SLOT_UNAVAILABLE]`, SQL 0 trùng lịch. | Live E2E `T04` + `03_verify.sql`. | **PASS** |
| **T05** | `BKDEMO_FREE` (`14:00`), `BKDEMO_LATE` (`14:01`) cho ca `18:00` | Mở `/staff/cancellations` và `GET /api/staff/cancellations`. | Hiển thị đúng `Free` (chỉ Approve) và `Late` (Approve/Decline), giữ nguyên theo `submittedAt`. | `BKDEMO_FREE` = `Free` (`canApprove=true, canDecline=false`), `BKDEMO_LATE` = `Late` (`canApprove=true, canDecline=true`). | Chrome UI-10 + Live E2E `T05` PASS. | **PASS** |
| **T06** | `BKDEMO_LATE`, `BKDEMO_FREE` | Thử Decline thiếu lý do, thử Decline `Free`, sau đó Decline `Late` kèm lý do và Approve `Free`. | Chặn thiếu lý do (`400`) và chặn Decline `Free` (`409`); Decline giữ `Confirmed`, Approve đổi `Cancelled` và mở lại `C01 18:00`. | `BKDEMO_LATE` giữ `Confirmed` + `Rejected`; `BKDEMO_FREE` chuyển `Cancelled` và `C01 18:00` trở về `available`. | Live E2E `T06` + `03_verify.sql`. | **PASS** |
| **T07** | `BKDEMO_C` (`90,000 ₫`) | Thử Complete khi chưa thu; thử thu sai số tiền; thu đủ `90,000 ₫`; thử thu lần hai; Complete. | Chặn Complete sớm (`409`), chặn sai tiền (`400`), thu lần 1 (`201`), chặn thu lần 2 (`409`), Complete (`200`). | Tạo đúng 1 phiếu `PMXU67TULX9QJRA` (`90,000 ₫`), `BKDEMO_C` → `Completed`. | Live E2E `T07_T24` + `03_verify.sql`. | **PASS** |
| **T08** | Sân `C5941`, quy tắc `RMXU67UIENH902D` (`2027-01-01`, `110k`) | Chuyển sân trống sang Maintenance; thêm giá mới tương lai; tải lại lịch & kiểm tra đơn cũ. | Sân bảo trì khóa mọi ô; giá mới áp dụng ngày hiệu lực; `BKMXU67PGGK4MDMY` giữ nguyên `170,000 ₫`. | Khớp 100% trên `/courts/availability`, `/bookings/quote` và `/bookings/:id`. | Live E2E `T19`, `T20_T08`. | **PASS** |
| **T09** | Toàn bộ dữ liệu `RallyCourt_Preview` | Dừng hẳn tiến trình Express (`task-284`), khởi động lại `node backend/dist/server.js`, đọc lịch sử & Reports, đối chiếu `03_verify.sql`. | Dữ liệu còn nguyên trong SQL Server; doanh thu 7 ngày khớp phần 4.3 (`250,000 ₫`). | `GET /api/manager/reports?days=7` trả `250,000 ₫` = `totalVerifiedRevenueVND` trong `03_verify.sql`. | Live `T09_RESTART_PERSISTENCE_PASS` + `03_verify.sql`. | **PASS** |
| **T10** | `cust_v_851159` | Đăng ký thiếu email/phone (`400`), trùng `customer01` (`409`), đăng ký hợp lệ và đăng nhập. | Báo lỗi đúng từng ô; tạo Customer `Active`; đăng nhập thành công. | Tạo thành công Customer `Active` và login `200`. | Live E2E `T10` PASS. | **PASS** |
| **T11** | `customer01` | Xem hồ sơ; thử email sai (`400`), thử gửi kèm `role: Manager` (`400`); sửa tên và số điện thoại `0987654321`, kiểm tra `/auth/me`, khôi phục về ban đầu. | Dữ liệu cũ giữ nguyên khi lỗi; lưu thành công giữ số `0` đầu và cập nhật phiên; chặn sửa `role`. | Hoạt động chính xác, đã khôi phục `Hoàng Anh` / `0900000001`. | Live E2E `T11` + Chrome UI-15/16. | **PASS** |
| **T12** | `customer01` vs `cust_v_851159` | So sánh `/bookings/mine`; `cust_v_851159` truy cập `GET /bookings/BK01` và preview hủy `BK01`. | Lịch sử tách biệt; đơn khách khác trả `404`. | Trả đúng `404 BOOKING_NOT_FOUND`. | Live E2E `T12` PASS. | **PASS** |
| **T13** | `BK01` (Chrome UI-07A), `BKMXU67PI386H3FO` (E2E) | Mở `Request Cancellation` → `Keep booking` (không ghi); preview API; gửi yêu cầu hủy 1 lần rồi thử gửi lặp. | `Keep booking` không ghi DB; gửi lần 1 lưu `Awaiting Review` và giữ sân; gửi lần 2 chặn `409`. | Lưu đúng 1 yêu cầu `Awaiting Review` trên `BKMXU67PI386H3FO`, lần 2 trả `409`. | Chrome UI-07A + Live E2E `T13_T14`. | **PASS** |
| **T14** | `BK03`, `BK04`, `BKDEMO_C` + unit tests `time`/`cancellations` | Thử gửi hủy đơn `Completed`, `Cancelled`, đã `arrivedAt`; kiểm tra mốc 14:00 vs 14:01. | Bị chặn `409`; ranh giới 4 giờ tính theo giờ server. | Tất cả nhánh không hợp lệ trả `409`; unit test ranh giới 14:00/14:00:01/14:01 PASS. | Live E2E `T13_T14` + `npm test`. | **PASS** |
| **T15** | `BKMXU67PI386H3FO` (2 phiên Staff) & `BKT15EXP` (quá giờ chơi, SQL thật) | Hai phiên Staff cùng lúc gửi duyệt `Promise.all` một yêu cầu; thử Decline thiếu lý do trên UI-10; tạo ca quá giờ `BKT15EXP` kiểm tra UI-10 + API `Approve` + đóng bằng `Decline` kèm lý do; kiểm tra pre-check khi yêu cầu vừa bị phiên khác xử lý. | Chỉ 1 quyết định lưu (`200`), phiên thứ hai `409 ALREADY_PROCESSED`; thiếu lý do bị chặn; ca quá giờ ẩn `Approve`, API `Approve` trả `409 CANNOT_APPROVE`, đóng bằng `Decline` giữ `Confirmed`. | Toàn bộ nhánh race, thiếu lý do, pre-check phiên cũ và ca quá giờ đều PASS thật trên SQL + Chrome. | Live E2E `T15` + Chrome CDP (`9a–9e`) + `cancellations.service.test.ts`. | **PASS** |
| **T16** | `BKMXU67PGGK4MDMY`, `BKMXU67SII63IEGE` | Lọc ngày/sân/trạng thái, lọc rỗng, lọc status sai (`400`); Confirm đơn Pending; Reject đơn Pending khác; lặp lại thao tác. | Bộ lọc chính xác; Confirm giữ sân, Reject trả sân; lặp thao tác chặn `409`. | Toàn bộ nhánh lọc và chuyển trạng thái đạt đúng. | Live E2E `T16` PASS. | **PASS** |
| **T17** | `BK01` (Pending), `BKMXU67PGGK4MDMY` (tương lai), `BKDEMO_B` (đúng giờ) | Thử Check in khi Pending (`409`), khi chưa tới giờ (`409`), Check in `BKDEMO_B` (`200`), lặp Check in (`409`). | Chỉ `BKDEMO_B` ghi `arrivedAt` đúng 1 lần, giữ `Confirmed`, không ghi đè. | `BKDEMO_B` ghi `2026-12-19 15:44:15`, lần 2 trả `409 ALREADY_CHECKED_IN`. | Live E2E `T17` + `03_verify.sql`. | **PASS** |
| **T18** | `BKMXU67PGGK4MDMY` (chưa có phiếu), `BKDEMO_D` (`PDEMO_D` Unpaid) | Xem chi tiết chưa có phiếu (`Unpaid`); thử UC25 thiếu mã phiếu (`400`), sai tiền (`400`), giờ tương lai (`400`); đối soát hợp lệ `PDEMO_D` (`200`); thử đảo `Paid → Unpaid` (`400`) và sửa lại (`409`). | Không sinh phiếu thứ 2; giữ `recordedBy = U02`; chặn bằng chứng thiếu/sai và chặn đảo trạng thái. | Cập nhật đúng `PDEMO_D` → `Paid`, `recordedBy = staff01` giữ nguyên, tổng 1 phiếu cho `BKDEMO_D`. | Live E2E `T18` + `03_verify.sql`. | **PASS** |
| **T19** | `C01` (có đơn mở), `C5941` (sân mới) | Thêm trùng `C01` (`409`); thử bảo trì/thu hẹp giờ `C01` (`409` kèm danh sách đơn ảnh hưởng); thêm `C5941`, review & sửa giờ (`200`), gửi `version` cũ (`409 VERSION_CONFLICT`), set maintenance `C5941`. | Chặn trùng và xung đột; kiểm tra lạc quan `version`; lịch công khai cập nhật ngay. | Tất cả nhánh chặn & cập nhật đạt đúng. | Live E2E `T19` PASS. | **PASS** |
| **T20** | `RMXU67UIENH902D` (`Weekday 17:00–22:00`, `110,000`, `2027-01-01`) | Thử giá âm (`400`), giờ chồng lấn `2026-01-01` (`409`), thêm quy tắc tương lai `2027-01-01`; so báo giá `2026-12-28` vs `2027-01-04`. | Chặn giá âm/chồng lấn; trước hiệu lực `170k`, sau hiệu lực `180k`; đơn cũ giữ nguyên `170k`. | Trước `170,000 ₫`, sau `180,000 ₫`, `BKMXU67PGGK4MDMY` giữ `170,000 ₫`. | Live E2E `T20_T08` PASS. | **PASS** |
| **T21** | `staff_v_56476` | Xem danh sách tài khoản (ẩn Manager, không có `passwordHash`), thử truy cập `U03` (`403`), tạo nhân viên, thử trùng username (`409`), review & sửa thông tin. | Chỉ quản lý Customer & Reception Staff; tạo mới cố định `Reception Staff`; không lộ hash. | Tất cả kiểm tra đạt đúng. | Live E2E `T21` + Chrome UI-20/21/22. | **PASS** |
| **T22** | `staff_v_56476` | Đăng nhập giữ cookie JWT; Manager Disable qua AD26 review + PATCH; gọi `/auth/me` bằng cookie cũ; thử đăng nhập mới; Enable rồi đăng nhập lại. | Phiên cũ bị chặn ngay (`401 ACCOUNT_INACTIVE`); login khi Inactive bị chặn (`403`); Enable mở lại đăng nhập (`200`). | Khớp 100% chuỗi `200 → 401 → 403 → 200`. | Live E2E `T22` + Chrome UI-23. | **PASS** |
| **T23** | `days=1`, `days=3`, `days=7`, `days=5` | Đổi kỳ báo cáo; kiểm tra ngày không thu trả `0`; đối chiếu tổng doanh thu với SQL §4.3. | Kỳ rỗng bằng `0`, `days=5` trả `400`, doanh thu `days=1` (`180k`) và `days=7` (`250k`) khớp SQL. | Khớp tuyệt đối cả `dailyRevenue` lẫn tổng `250,000 ₫`. | Live E2E `T23` + `03_verify.sql`. | **PASS** |
| **T24** | Đơn A (`BKMXU67PGGK4MDMY`), B (`BKDEMO_B`), C (`BKDEMO_C`) | Đi trọn luồng 3 vai trò: khách đặt A + Staff Confirm; Staff Check in B; Staff chặn Complete sớm C → thu tiền 1 lần → Complete C; Manager đối chiếu doanh thu tăng đúng 1 lần. | Chỉ C đủ điều kiện mới `Completed`; doanh thu tăng 1 lần; không sinh phiếu thứ 2. | Hoàn tất toàn bộ luồng A/B/C; doanh thu tăng đúng một lần, `03_verify.sql` xác nhận 0 bất thường. | Live E2E `T03/T16/T17/T07_T24/T23` + `03_verify.sql`. | **PASS** |

---

## 5. Lệnh tái hiện toàn bộ kiểm chứng

```powershell
# 1. Build, Lint & Unit tests từ thư mục root RallyCourt/
npm run build
npm run lint
npm test

# 2. Chạy ứng dụng local
npm run dev

# 3. Nạp dữ liệu demo bổ sung (tùy chọn trên DB demo) & kiểm tra SQL chỉ đọc
sqlcmd -S localhost -E -b -i database\02_demo_bookings.sql
sqlcmd -S localhost -E -W -i database\03_verify.sql
```
