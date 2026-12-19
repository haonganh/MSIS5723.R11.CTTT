# Rally Court — Chỉ thị cho AI coding agent · v2

## 1. Nhiệm vụ

Bạn là một AI coding agent full-stack. Triển khai web đặt sân trên một laptop Windows. Sau kế hoạch ngắn, trực tiếp tạo và sửa file, cài thư viện, chạy lệnh, kiểm tra và sửa lỗi. Hoàn thành các mốc ở mục 7, bao phủ UC01–UC33 và AD01–AD27. Một người triển khai xuyên suốt. Ba phiên trình duyệt phải cùng đọc ghi SQL Server và giữ dữ liệu sau khi Express khởi động lại.

### Việc đầu tiên khi mở repo

1. Xác định thư mục chứa file này là root. Kiểm tra cây file, Git status nếu có Git, package scripts, lockfile, cấu hình và mã nguồn hiện hữu. Bảo toàn phần người dùng đã làm. Không tạo thêm một thư mục RallyCourt lồng bên trong.
2. Đọc [ma trận nghiệp vụ](docs/TRACEABILITY.md), [quy cách từng màn](docs/SCREENS.md), [PDF v2](docs/design/RallyCourt_UI_v2.pdf) và [ảnh v2](docs/design/v2/). Ưu tiên nghiệp vụ trong chỉ thị này và Chương III khi ảnh chỉ minh họa một trạng thái. Chỉ dùng thiết kế V2. Dựng lại giao diện bằng component, không dùng ảnh thay cho giao diện hoặc mô phỏng đăng nhập.
3. Đọc toàn bộ [RallyCourt_Preview.sql](database/RallyCourt_Preview.sql) trước khi viết truy vấn. Tên cột, khóa và giá trị trạng thái trong SQL là chuẩn lưu trữ. Giữ nguyên các tài liệu tham chiếu. Nếu chỉ nhận AGENTS.md, tìm tài liệu theo tên trong workspace. Nếu thiếu tài liệu, ghi rõ phần không thể đối chiếu và tiếp tục phần độc lập.
4. Dùng tiếng Anh cho UI, tên file và định danh trong mã. Dùng tiếng Việt trong README và khi báo tiến độ cho chủ đồ án. Không tự đổi nghiệp vụ, stack, thương hiệu hoặc phạm vi. Chỉ hỏi khi gặp mâu thuẫn ảnh hưởng nghiệp vụ chưa được giải quyết trong tài liệu này, thiếu quyền cần thiết hoặc cần thao tác phá hủy dữ liệu.
5. Chạy local. Không deploy, không push Git, không ghi đè thay đổi chưa commit, không DROP/TRUNCATE, không tạo tài khoản quản trị SQL. Không in mật khẩu, chuỗi kết nối hay JWT trong log. Nếu cần cấu hình riêng, chỉ dẫn người dùng điền vào backend/.env trên máy của họ.

## 2. Stack và cách khởi động

| Phần | Cấu hình phải dùng |
|---|---|
| Frontend | React + TypeScript strict + Vite, React Router, Axios, Tailwind CSS, shadcn/ui, Lucide React, Recharts |
| Backend | Node.js + Express + TypeScript strict, REST JSON, mssql, bcrypt, JWT trong cookie HttpOnly |
| Database | Microsoft SQL Server local, database RallyCourt_Preview, SSMS để đối chiếu |
| Kết nối | Trình duyệt → localhost:5173 → Vite proxy /api → localhost:3000 → SQL Server |
| Công cụ | npm, Git. Một repo, hai package ứng dụng và package root chạy lệnh chung. |

- Kiểm tra phiên bản Node và npm. Chọn bản LTS tương thích với bộ thư viện cài thực tế và ghi vào README. Nếu frontend đã có thư mục con, tạo Vite template ở thư mục tạm rồi ghép các file cần thiết. Không chọn thao tác xóa thư mục có sẵn.
- Tạo package.json ở root với lệnh `npm run dev` chạy đồng thời hai package bằng concurrently, `npm run build` build cả hai và `npm run lint` kiểm tra cả hai. Dùng `npm --prefix frontend run dev` và `npm --prefix backend run dev` làm lệnh con. Backend dev chạy tsx watch, build bằng tsc, start bằng node dist/server.js. Frontend build kiểm tra TypeScript trước vite build.
- Cấu hình Vite port 5173, strictPort, proxy /api giữ nguyên tiền tố. Axios gọi URL tương đối /api, bật withCredentials. Cấu hình alias @ trỏ tới frontend/src trong cả Vite và TypeScript. Chỉ cài các component shadcn/ui cần dùng. Không để theme mặc định thay đổi PDF.
- [backend/.env.example](backend/.env.example) là cấu hình mẫu. Giữ .env ngoài Git. Chỉ dùng trustServerCertificate cho máy phát triển với chứng chỉ tự ký. Đọc và kiểm tra biến môi trường lúc khởi động. JWT_SECRET và DB_PASSWORD không được xuất hiện trong frontend. Giữ SQL Server trong máy.
- Không tự thay SQL Server bằng SQLite, PostgreSQL, localStorage hay mảng dữ liệu. Nếu môi trường thiếu SQL Server, hoàn thành code, build, lint và các kiểm tra khả thi. Nêu rõ phần chưa chạy được và cung cấp lệnh tái hiện. Không báo đã nghiệm thu luồng thật khi chưa có bằng chứng.

## 3. Thiết kế thư mục và file đích

Cây đích cần triển khai. Gói chỉ có tài liệu, SQL, cấu hình mẫu và thư mục. Ghép vào repo hiện có. Không tạo file rỗng.

```text
RallyCourt/
+-- AGENTS.md
+-- .gitignore
+-- README.md
+-- package.json
+-- package-lock.json
+-- database/
|   +-- RallyCourt_Preview.sql
|   +-- 02_demo_bookings.sql
|   \-- 03_verify.sql
+-- docs/
|   +-- TRACEABILITY.md
|   +-- SCREENS.md
|   +-- design/
|   |   +-- RallyCourt_UI_v2.pdf
|   |   \-- v2/                     # UI-01…25 và UI-07A
|   +-- demo.md
|   \-- verification.md
+-- frontend/
|   +-- package.json
|   +-- package-lock.json
|   +-- index.html
|   +-- vite.config.ts
|   +-- tsconfig.json
|   +-- tsconfig.app.json
|   +-- components.json
|   \-- src/
|       +-- main.tsx
|       +-- App.tsx
|       +-- index.css
|       +-- assets/
|       |   \-- shuttlecock.svg
|       +-- routes/
|       |   +-- router.tsx
|       |   \-- RequireRole.tsx
|       +-- auth/
|       |   +-- AuthProvider.tsx
|       |   \-- useAuth.ts
|       +-- layouts/
|       |   +-- CustomerLayout.tsx
|       |   \-- OperationsLayout.tsx
|       +-- components/
|       |   +-- ui/                  # Component shadcn thực sự sử dụng
|       |   +-- Brand.tsx
|       |   +-- Hero.tsx
|       |   +-- Header.tsx
|       |   +-- Sidebar.tsx
|       |   +-- StatCards.tsx
|       |   +-- StatusBadge.tsx
|       |   +-- AsyncState.tsx
|       |   +-- CourtGrid.tsx
|       |   +-- BookingSummary.tsx
|       |   +-- BookingTable.tsx
|       |   +-- CancellationDialog.tsx
|       |   +-- ReviewChangesDialog.tsx
|       |   +-- ConfirmActionDialog.tsx
|       |   +-- AccountStatusDialog.tsx
|       |   +-- PaymentStatusDialog.tsx
|       |   +-- PaymentDialog.tsx
|       |   \-- RevenueChart.tsx
|       +-- pages/
|       |   +-- public/
|       |   |   +-- HomePage.tsx
|       |   |   +-- LoginPage.tsx
|       |   |   \-- RegisterPage.tsx
|       |   +-- customer/
|       |   |   +-- CustomerDashboardPage.tsx
|       |   |   +-- BrowseCourtsPage.tsx
|       |   |   +-- ReviewBookingPage.tsx
|       |   |   +-- BookingDetailsPage.tsx
|       |   |   +-- MyProfilePage.tsx
|       |   |   +-- EditProfilePage.tsx
|       |   |   \-- MyBookingsPage.tsx
|       |   +-- staff/
|       |   |   +-- StaffOverviewPage.tsx
|       |   |   +-- StaffBookingsPage.tsx
|       |   |   +-- CancellationsPage.tsx
|       |   |   +-- PaymentDetailsPage.tsx
|       |   |   \-- PaymentPage.tsx
|       |   \-- manager/
|       |       +-- ReportsPage.tsx
|       |       +-- CourtsPage.tsx
|       |       +-- CourtFormPage.tsx
|       |       +-- PriceRulePage.tsx
|       |       +-- AccountsPage.tsx
|       |       +-- CreateStaffPage.tsx
|       |       +-- EditAccountPage.tsx
|       |       \-- RentalPricesPage.tsx
|       +-- api/
|       |   +-- http.ts
|       |   +-- auth.api.ts
|       |   +-- profile.api.ts
|       |   +-- courts.api.ts
|       |   +-- bookings.api.ts
|       |   +-- staff.api.ts
|       |   \-- manager.api.ts
|       +-- types/
|       |   \-- contracts.ts
|       \-- lib/
|           +-- utils.ts
|           +-- format.ts
|           \-- bookingDraft.ts
\-- backend/
    +-- package.json
    +-- package-lock.json
    +-- tsconfig.json
    +-- .env.example
    \-- src/
        +-- server.ts
        +-- app.ts
        +-- config/
        |   +-- env.ts
        |   \-- db.ts
        +-- middleware/
        |   +-- authenticate.ts
        |   +-- authorize.ts
        |   \-- errorHandler.ts
        +-- routes/
        |   +-- index.ts
        |   +-- auth.routes.ts
        |   +-- profile.routes.ts
        |   +-- courts.routes.ts
        |   +-- bookings.routes.ts
        |   +-- staff.routes.ts
        |   \-- manager.routes.ts
        +-- controllers/
        |   +-- auth.controller.ts
        |   +-- profile.controller.ts
        |   +-- courts.controller.ts
        |   +-- bookings.controller.ts
        |   +-- staff.controller.ts
        |   \-- manager.controller.ts
        +-- services/
        |   +-- auth.service.ts
        |   +-- profile.service.ts
        |   +-- accounts.service.ts
        |   +-- courts.service.ts
        |   +-- pricing.service.ts
        |   +-- bookings.service.ts
        |   +-- cancellations.service.ts
        |   +-- payments.service.ts
        |   \-- reports.service.ts
        +-- repositories/
        |   +-- accounts.repository.ts
        |   +-- courts.repository.ts
        |   +-- prices.repository.ts
        |   +-- bookings.repository.ts
        |   \-- payments.repository.ts
        +-- types/
        |   +-- domain.ts
        |   \-- express.d.ts
        \-- lib/
            +-- time.ts
            +-- ids.ts
            \-- AppError.ts
```

### Ranh giới trách nhiệm

- main.tsx gắn React. App.tsx lắp AuthProvider và router. RequireRole chờ khôi phục phiên. Page điều phối tương tác, component nhận props, api/ chứa HTTP. Không chốt giá hoặc cấp quyền ở client.
- server.ts mở pool, SELECT 1, khởi động và đóng tài nguyên. app.ts gắn middleware và routes/index.ts dưới /api đúng một lần. Route khai báo quyền. Controller kiểm tra input. Service quản lý nghiệp vụ và transaction. Repository chạy SQL tham số hóa, nhận cùng transaction từ service. ids.ts tạo mã duy nhất tối đa 20 ký tự, không dùng COUNT(*) + 1.
## 4. Điều hướng và phạm vi giao diện

Dùng UI tiếng Anh. Không có bộ chọn actor. Sign in dùng chung UC02, server quyết định trang đích. Mọi nút dưới đây cần thao tác được bằng chuột và bàn phím. Ở 1440 px bám bố cục PDF, ở 390 px giữ đường vào từng chức năng. Không ghép ảnh thành UI. Nền #F4F6F2, chữ #142E29, nút #00694E, nhấn #CEFC64, card trắng bo 17 px, Arial 15 px, tiền VND, giờ 24h.

| Vai trò | Trang và thao tác bắt buộc |
|---|---|
| Public | UI-01 / → Browse courts, Sign in → Create a customer account. UI-03 /register nhập full name, username, email, phone, password. Tạo thành công → UI-02 /login. |
| Customer | UI-04 /customer → Browse courts, My bookings, My profile, Sign out. UI-05 /courts cho cả khách vãng lai chọn ngày và khung giờ, xem giá. UI-06 /booking/review cho sửa lựa chọn, thoát hoặc xác nhận. |
| Customer | UI-07 /my-bookings có lịch sử mọi trạng thái, View details → UI-17 /my-bookings/:id. Cả hai nơi có Request Cancellation → UI-07A. UI-15 /my-profile → UI-16 /my-profile/edit. |
| Reception Staff | UI-08 /staff → UI-09 /staff/bookings lọc ngày, sân, trạng thái và tìm đơn. Confirm, Reject, Review, Check in, Details, Record payment, Complete theo điều kiện. UI-10 /staff/cancellations phải liệt kê cả yêu cầu cho ngày khác. |
| Reception Staff | UI-24 /staff/bookings/:id/payment/details cho xem trạng thái, biên nhận và Update payment status. UI-11 /staff/bookings/:id/payment để thu mới. |
| Manager | UI-12 /manager xem Reports, Today hoặc 3/7 ngày. UI-13 /manager/courts → 18 Add court, 19 Edit court, Set maintenance hoặc Reopen. UI-14 /manager/prices → 25 Add rule hoặc Edit rule. |
| Manager | UI-20 /manager/accounts → 21 Create staff account, 22 Edit account, 23 Disable hoặc Enable. Hai form thêm và sửa mỗi loại dùng đuôi /new và /:id/edit, riêng sân dùng /:code/edit. |

Hiện loading, empty, error và Retry riêng biệt. Kiểm tra dữ liệu, giữ bản nháp khi lỗi, khóa nút trong lúc gửi. Cancel đóng mà không ghi. Chỉ báo thành công sau commit và tải lại dữ liệu liên quan. Không thêm thanh toán online, hoàn tiền, xóa lịch sử hay đặt sân thay khách.

## 5. SQL Server và nghiệp vụ bắt buộc

### Chuẩn bị dữ liệu

- SQL mẫu tạo database và dữ liệu tương đối theo ngày chạy. Xác nhận đúng instance local và đúng database trước khi chạy. Khi database đã có dữ liệu, kiểm tra schema và tái sử dụng. Không chạy lại script tạo bảng trên database đã có, không sửa bản SQL gốc và không tự thay đổi schema. Không gửi cả script có GO qua một lệnh mssql.
- Giữ đúng 5 bảng, 38 cột, 4 khóa ngoại. BOOKING.customerId → USER_ACCOUNT.accountId, BOOKING.courtCode → COURT.courtCode, PAYMENT.bookingId → BOOKING.bookingId với UNIQUE, PAYMENT.recordedBy → USER_ACCOUNT.accountId. RENTAL_PRICE dùng chung cho các sân theo ngày và giờ.
- Trên database mới đã nạp dữ liệu, kiểm tra 3 tài khoản, 5 sân, 4 dòng giá, 4 booking và 1 payment. Giá theo SQL và giá trị thống kê do server trả về. Không yêu cầu số liệu giống ảnh chụp.
- Viết 02_demo_bookings.sql chỉ cho database demo. Tránh nạp trùng khi chạy lại, không xóa và không sửa booking do người dùng tạo. Viết 03_verify.sql chỉ đọc để đối chiếu quan hệ đơn, nhân viên, phiếu thu, tổng doanh thu và phát hiện trùng lịch.
- Không gán cứng ngày giờ minh họa hay mật khẩu trong ứng dụng. Lưu dữ liệu nghiệp vụ trong SQL Server.

### 5.1. Phiên và quyền

- Chỉ cho đăng nhập tài khoản Active, so khớp bcrypt, xác minh JWT trong cookie HttpOnly, SameSite=Lax, có hạn dùng và cấu hình thích hợp với HTTP local. Kiểm tra nguồn yêu cầu ghi. Khi F5 gọi /auth/me. Sign out xóa cookie và dữ liệu riêng của phiên.
- Server kiểm tra quyền cả khi gọi URL trực tiếp. Lấy customerId và recordedBy từ phiên, kiểm tra chủ sở hữu trên mọi truy vấn riêng. Không tin role, giá chốt, thời điểm gửi hủy hoặc mã nhân viên từ client.
- Khách chọn giờ trước đăng nhập chỉ lưu tạm ngày, courtCode, giờ vào sessionStorage. Đăng nhập Customer thì lấy lại báo giá. Nếu đăng nhập Staff hoặc Manager, bỏ lựa chọn và mở dashboard tương ứng.

- Tải lại role và status từ DB trên mỗi request được bảo vệ. Inactive bị chặn cả khi JWT còn hạn. Mỗi lần ghi xác minh lại quyền trên đối tượng đích. Chỉ nhận các trường được cho phép. Không trả hash, kể cả khi lỗi.
- UC06, UC17, UC18. My profile đọc theo accountId của phiên. Edit profile sửa name, email, phone. Kiểm tra độ dài theo SQL, email hợp lệ, giữ số 0 đầu điện thoại. Sau khi lưu, cập nhật header và trang đọc. Giữ username chỉ đọc cho Customer theo lựa chọn triển khai. SQL chỉ ràng buộc duy nhất username và ID, không tự thêm UNIQUE cho liên hệ.

### 5.2. Lịch và giá

- Chuẩn hóa Asia/Ho_Chi_Minh trong time.ts. SQL DATETIME lưu giờ địa phương, HTTP gửi kèm +07:00. Kiểm tra khứ hồi không lệch 7 giờ. Dùng giờ server cho nghiệp vụ.
- Một đơn là một sân Active, các giờ liền kề trong cùng ngày, trong giờ mở cửa và còn ở tương lai. Chỉ Pending và Confirmed giữ sân. Dùng khoảng nửa mở, điều kiện trùng là cùng courtCode và `startDateTime < @end AND endDateTime > @start`. Đơn kết thúc 18:00 không cản lượt bắt đầu lúc 18:00.
- Tách từng giờ, lấy giá Weekday (thứ Hai–Sáu) hoặc Weekend đúng khung với effectiveDate gần nhất không vượt ngày chơi. Chặn thiếu hoặc chồng giá cùng hiệu lực. Ngày thường 16–18h là 70.000 + 100.000 = 170.000 ₫, cuối tuần là 210.000 ₫. Giữ quotedPrice cho các đơn đã lưu.
- Khi đặt, mở transaction và khóa dòng COURT của sân đích bằng UPDLOCK, HOLDLOCK. Kiểm tra lại trạng thái, giá, trùng giờ trong giao dịch trước INSERT Pending. Mọi đường ghi lịch hoặc đổi trạng thái sân tuân theo thứ tự khóa nhất quán. Trả 409 khi mất chỗ hoặc giá thay đổi, yêu cầu xác nhận lại. Rollback khi lỗi, chỉ báo thành công sau commit.

- UI-05 chia lưới một giờ, chuyển Earlier hours và Afternoon hours, giữ lựa chọn cùng sân. Bám giờ thực tế của từng sân. Đổi ngày thì bỏ chọn. Hiện giá từng ô, Busy và Maintenance không chọn được. Lịch thiếu giá hoặc giá mâu thuẫn không được tính 0.

### 5.3. Trạng thái đơn và hủy

- Lịch sử chỉ trả đơn của phiên. Chi tiết hiển thị ngày, giờ, sân, quotedPrice, trạng thái đơn, arrival, payment và kết quả hủy nếu có. Trả 404 cho đơn người khác. Server trả canRequestCancellation và lý do khi bị chặn.
- UI-07 đặt Request Cancellation cạnh View details trên từng dòng đủ điều kiện, cả đơn chưa được xác nhận. UI-17 dùng chung nút. Mở 07A để xem hạn miễn phí, thời điểm và loại dự kiến. Keep booking đóng, Submit request gọi server. Hiện loại thực lưu. Khi chờ, thay nút bằng Awaiting review, vẫn cho xem chi tiết. Không hiển thị Cancelled khi chỉ vừa gửi.
- Trước Confirm, Reject, Check in và Complete, hiển thị thông tin đơn để nhân viên xác minh và xác nhận hoặc quay lại. Chặn thao tác cạnh tranh khi còn yêu cầu hủy mở. Staff chỉ Confirm hoặc Reject đơn Pending. Confirmed giữ sân. Rejected trả sân. Phân biệt Reject booking ở 09 với Decline cancellation ở 10.
- Khách chỉ gửi hủy đơn của mình còn Pending hoặc Confirmed, chưa bắt đầu, chưa đến sân, chưa có yêu cầu chờ. Xem trước chính sách rồi xác nhận. Lưu submittedAt bằng giờ server, category và requestStatus = Awaiting Review cùng lúc. Chưa trả sân.
- Free khi submittedAt ≤ startDateTime trừ 4 giờ. Ca 18:00 gửi lúc 14:00 là Free, 14:01 là Late. Không làm tròn hoặc tính lại theo giờ duyệt.
- Khi có yêu cầu chờ, ưu tiên Review. Kiểm tra lại quyền, trạng thái và thời gian trước quyết định. Free còn hợp lệ được duyệt. Late cho nhân viên chọn. Hết điều kiện thì từ chối kèm lý do. Duyệt ghi Approved và Cancelled cùng giao dịch để trả sân. Từ chối ghi requestStatus = Rejected và reason, giữ nguyên booking. Chặn xử lý trùng.

### 5.4. Đến sân, thanh toán và doanh thu

- Check in chỉ cho Confirmed tới giờ, sau khi nhân viên xác nhận khách đã đến. Đối chiếu tên khách và mã đơn trước khi ghi arrivedAt một lần. Booking vẫn Confirmed.
- Khóa đơn, chỉ thu khi Confirmed và có arrivedAt. Chưa có PAYMENT hiển thị Unpaid. Thu đúng quotedPrice. Phân biệt phiếu cần đối soát để không thu hai lần. Với thu mới, tạo đúng một phiếu. Ghi Paid, paidAt và recordedBy. Chặn thu lại, giữ booking Confirmed.
- UC23, UC24, UC25. UI-11 nhập Amount received và chọn Cash hoặc Bank Transfer, không điền giả số thực nhận. UI-24 cho xem kể cả chưa có phiếu. Update payment status chỉ chuyển Unpaid → Paid trên phiếu đã có sau khi xác minh biên nhận đủ tiền, không INSERT, không sửa giá hay thu lại. Xác nhận mục tiêu Paid, đối chiếu paymentId, bookingId, số tiền, phương thức, quyền và điều kiện trả tiền. Chặn thiếu bằng chứng, đổi ngược hoặc không đổi. Xem giới hạn dữ liệu ở mục 5.6.
- Complete cần Confirmed, đã nhận sân, đã hết giờ chơi, nhân viên xác nhận kết thúc và có phiếu Paid đủ tiền. Kiểm tra lại trong transaction trước khi ghi Completed. Kiểm tra số dòng cập nhật để phát hiện xung đột.
- Doanh thu chỉ cộng phiếu hợp lệ Paid đúng giá theo paidAt. Số booking theo startDateTime. Lọc từ đầu ngày đến trước đầu ngày sau. Làm mới khi đổi trang hoặc lấy lại focus. Không cần WebSocket.

### 5.5. Quản lý sân, giá và tài khoản

- UC26–28. Danh sách trống vẫn có Add court. Kiểm tra mã duy nhất, tên và giờ mở < giờ đóng. Mặc định Active. Edit court giữ nguyên mã khóa chính, sửa tên và giờ. Kiểm tra các đặt sân Pending hoặc Confirmed bị ảnh hưởng trước khi cho xem thay đổi. Chặn thu hẹp giờ xung đột hoặc bảo trì khi còn đơn chưa giải quyết bị ảnh hưởng. Chặn trạng thái trùng. Sau xác nhận, khóa và kiểm tra lại rồi lưu. Cập nhật lịch công khai.
- UC29. Dùng dayType, startTime, endTime, hourlyRate > 0, effectiveDate. Cho thêm phiên bản mới hoặc sửa quy tắc. Kiểm tra khoảng giờ hợp lệ, không giao nhau cùng dayType và effectiveDate, loại chính ruleId khi sửa. Xem tóm tắt trước khi xác nhận. Kiểm tra lại khi lưu. Quy tắc hiệu lực tương lai không ghi đè đơn cũ.
- UC11, UC30–33. Manager chỉ quản lý Customer và Reception Staff, kể cả Inactive. Không cấp quyền sửa Manager hoặc đổi role. Create staff account yêu cầu name, username, email, phone, password. Kiểm tra trùng, băm mật khẩu, gán Reception Staff và Active ở server. Edit account cho sửa name, username, email, phone có kiểm tra và tóm tắt trước khi xác nhận (AD25). Disable/Enable chỉ chuyển Active ↔ Inactive. Kiểm tra quyền và chuyển đổi TRƯỚC khi mở xác nhận (AD26), rồi kiểm tra lại khi ghi. Giữ nguyên lịch sử.
- Các thao tác review tách đọc và ghi. Server trả bản so sánh trước/sau cùng dấu phiên bản tính từ dữ liệu hiện tại. Không giữ transaction khi chờ người dùng. Gửi lại bản dự kiến và phiên bản khi xác nhận. Nếu bản gốc đã thay đổi trả 409 và yêu cầu xem lại. Không tin cờ validated từ frontend.

### 5.6. Quyết định khi tài liệu khác nhau

- Áp dụng thiết kế hệ thống Chương III. Reception Staff xử lý Late. Phần khảo sát về cách vận hành thủ công không cấp thêm quyền cho Manager. AD18 là luồng con UC07. UC16 là kiểm tra dùng chung, không tạo menu riêng.
- SQL mẫu chỉ có một PAYMENT cho một booking, không lưu chứng từ độc lập. Cho demo UC25, dùng phiếu Unpaid có sẵn và nhân viên đối chiếu chứng từ gốc tại quầy, nhập mã phiếu cùng số thực thu và thời điểm thu. Server so khớp phiếu, số tiền và giờ thu hợp lệ, lưu paidAt theo giờ thực thu đã xác minh và giữ người ghi phiếu gốc. Không xem mỗi cờ xác nhận hay dòng Unpaid là bằng chứng. Nếu chưa xác minh được thì giữ Unpaid và hướng dẫn đối chiếu. Ghi rõ đây là kiểm tra thủ công, không xác thực ngân hàng.
- BOOKING chỉ lưu một bộ trường yêu cầu hủy. Không mở yêu cầu trùng khi đang chờ. Nếu cho gửi lại sau lần bị từ chối theo điều kiện UC16, thông báo sẽ thay kết quả cũ và chỉ thay ở lần xác nhận thành công. Không hứa có nhật ký nhiều lần. Không tự thêm bảng.

## 6. Hợp đồng giữa React và Express

Mọi đường dẫn đều có tiền tố /api. Staff trong bảng là Reception Staff trong SQL. Dùng các đường dẫn này làm mặc định trong cả hai package. Nếu tích hợp repo có sẵn, giữ hợp đồng tương đương và ghi rõ mọi đổi tên. Không tạo bộ kiểm thử API riêng.

| Quyền | Phương thức và đường dẫn | Dữ liệu và kết quả chính |
|---|---|---|
| Công khai | POST /auth/register, POST /auth/login | Đăng ký có thông tin liên hệ. Đăng nhập nhận username và password. Chỉ login đặt cookie. |
| Đã đăng nhập | GET /auth/me, POST /auth/logout | Khôi phục hoặc kết thúc phiên |
| Công khai | GET /home, GET /courts/availability?date=YYYY-MM-DD | Thống kê trang chủ, sân, khung giờ, trạng thái và giá từng ô. Không trả danh tính khách. |
| Công khai | POST /bookings/quote | Nhận courtCode, startDateTime, endDateTime. Trả các dòng giá và tổng. Chưa giữ sân. |
| Customer | POST /bookings, GET /bookings/mine | Tạo đơn sau khi kiểm tra lại báo giá, lấy danh sách của phiên |
| Customer | GET /profile, PATCH /profile | Xem và sửa hồ sơ chính mình |
| Customer | GET /bookings/:id, GET /bookings/:id/cancellation/preview | Chi tiết thuộc phiên, xem điều kiện hủy. Đăng ký route /mine trước /:id. |
| Customer | POST /bookings/:id/cancellation | Ghi thời điểm, loại và trạng thái yêu cầu |
| Staff | GET /staff/overview, GET /staff/bookings?status=Pending&date=YYYY-MM-DD&courtCode=C01&q=... | Thống kê hôm nay và hàng đợi. Các bộ lọc tùy chọn, kiểm tra từng giá trị. |
| Staff | POST /staff/bookings/:id/confirm, /reject, /arrival, /complete | Bốn thao tác POST cùng tiền tố /staff/bookings/:id. Mỗi thao tác kiểm tra trạng thái hiện tại. |
| Staff | GET /staff/cancellations, POST /staff/cancellations/:id/decision | Dùng bookingId. Nhận quyết định và lý do khi cần. |
| Staff | GET /staff/bookings/:id/payment, POST /staff/bookings/:id/payment | Xem số cần thu, sau đó xác nhận đã nhận đủ bằng phương thức đã chọn |
| Staff | GET /staff/bookings/:id, GET /staff/cancellations/:id | Kiểm tra đơn và dữ liệu yêu cầu trước quyết định |
| Staff | PATCH /staff/bookings/:id/payment/status | paymentId, amount, method, paidAt, status. Đối soát trên phiếu hiện có |
| Manager | GET /manager/reports?days=7 | Tổng, thống kê theo ngày, theo trạng thái và các phiếu gần nhất |
| Manager | GET /manager/courts, PATCH /manager/courts/:code/status | Đọc danh sách và thay đổi trạng thái sân |
| Manager | POST /manager/courts, GET hoặc PATCH /manager/courts/:code | Tạo sân, tải và sửa chi tiết |
| Manager | GET hoặc POST /manager/prices, GET hoặc PATCH /manager/prices/:id | Danh sách, thêm, xem, sửa quy tắc |
| Manager | GET /manager/accounts, POST /manager/accounts/staff | Danh sách được phép, tạo nhân viên |
| Manager | GET hoặc PATCH /manager/accounts/:id, PATCH /manager/accounts/:id/status | Xem, sửa hoặc đổi trạng thái |
| Manager | POST /manager/review | Kiểm tra không ghi cho courtEdit, courtStatus, priceRule, accountEdit, accountStatus. Trả summary và version. |

Quote trả items theo giờ, quotedPrice và currency VND. Tạo đơn trả 201 và bookingId. Lỗi 400 dữ liệu, 401 phiên, 403 quyền, 404 ngoài phạm vi, 409 xung đột. Trả mã và thông báo tiếng Anh. Không tự gửi lại lệnh ghi.

Khi đăng ký nhận name, username, password, email, phone. Server luôn gán Customer. Login trả accountId, name và role, không trả hash/token trong JSON. Khi đặt gửi các trường quote cùng expectedPrice. Khi duyệt gửi decision và reason nếu cần. Khi thu gửi method, amount. Manager gửi đúng trường ở 5.5. Không cho gán tùy ý thuộc tính ngoài hợp đồng.

## 7. Thứ tự thực thi cho agent

Hoàn thành từng lát chức năng từ dữ liệu tới thao tác trên trình duyệt. Sau mỗi mốc, cập nhật docs/verification.md với mã mốc, file đã làm, lệnh thực chạy, kết quả và lỗi còn lại. Tiếp tục mốc kế tiếp trong cùng nhiệm vụ nếu không có trở ngại thực tế.

| Mốc | Thực hiện | Điều kiện kiểm tra |
|---|---|---|
| M0 | Đọc tài liệu, tạo hoặc ghép scaffold, thiết lập npm, env, Vite proxy, app và pool | TypeScript build được. Nếu có SQL local, đọc được 5 sân sau khi nạp mẫu. |
| M1 | Layout, theme, UI-01–03, AuthProvider và phân quyền | Login ba vai trò chuyển đúng route, F5 giữ phiên, Sign out xóa phiên. |
| M2 | UI-05, 06, 07, 04, 15–17 và các service lịch, giá, đặt sân | Đặt một đơn thật, xem dòng Pending trong SQL. Hai phiên không giữ trùng một khung giờ. |
| M3 | UI-09, 08, 11, 24 và luồng xác nhận, từ chối, nhận sân, trả tiền, hoàn tất | Chỉ một phiếu cho mỗi đơn. Không hoàn tất khi thiếu điều kiện. |
| M4 | Nối UI-07, 07A, 17 với UI-10 và service hủy | Đúng mốc 4 giờ, đúng trạng thái trả sân khi duyệt và giữ sân khi từ chối. |
| M5 | UI-12–14, 18–23, 25 và service báo cáo, sân, giá, tài khoản | Đối chiếu doanh thu bằng SQL. Thay giá mới không làm đổi quotedPrice đã lưu. |
| M6 | So sánh 26 khung hình, chạy thử luồng chính, hoàn thiện tài liệu | npm run build và npm run lint từ root. Ghi trạng thái thực của từng kiểm tra và hướng dẫn chạy lại. |

## 8. Kiểm chứng và bàn giao

**Dữ liệu đăng nhập demo.** Dùng customer01, staff01 và manager01 với mật khẩu mẫu Demo@123, chỉ trong môi trường local. Không hard-code thông tin này trong mã frontend hoặc dùng nó để suy ra role. Mở ba profile trình duyệt độc lập.

Viết docs/demo.md hướng dẫn mở ba profile độc lập. Đơn A do khách đặt mới, Staff xác nhận. Script 02 chuẩn bị B đã tới giờ bắt đầu, Confirmed chưa ghi nhận đến, và C vừa hết ca, Confirmed đã đến nhưng chưa trả tiền. Chọn giờ phù hợp, không chỉnh đồng hồ. Check in cho B, thu tiền và hoàn thành C. Manager kiểm tra doanh thu tăng đúng một lần. Nói rõ đây là ba đơn khác nhau. Không thu lại BK03 đã Paid.

Thêm đơn D đủ điều kiện kèm phiếu Unpaid để demo đối soát, cùng hai yêu cầu còn chờ gửi cách giờ chơi đúng 4 giờ và 3 giờ 59 phút. Dùng dữ liệu demo riêng. Không chạy script ghi trên dữ liệu thật.

Thực hiện checklist tại [TRACEABILITY.md](docs/TRACEABILITY.md). Khi thiếu file, kiểm tra đủ các luồng ở mục 4–5 và quyền của ba vai trò. Không cần bộ test API riêng.

### Điều kiện hoàn thành

- So sánh UI-01–25 và 07A ở 1440 px với mẫu, kiểm tra thêm luồng khách ở 390 px. Ghi PASS, FAIL hoặc NOT RUN cho từng trang, T01–24, build và lint trong docs/verification.md. Chỉ ghi PASS nếu có bằng chứng. Không có SQL Server thì đánh dấu các luồng phụ thuộc là chưa chạy.
- README ghi phiên bản Node, nạp SQL, .env, npm ci cho root và hai package, lệnh dev/build/lint, URL và tài khoản demo. Kiểm tra diff, loại .env, node_modules, dist và dữ liệu nhạy cảm khỏi gói bàn giao.

- Báo lại bằng tiếng Việt gồm phần đã triển khai, cách chạy chính xác, kiểm tra thực tế, phần chưa chạy và sai khác so với PDF. Nêu giới hạn đối soát tại quầy và lưu yêu cầu hủy ở mục 5.6. Nếu chưa có kết nối SQL thật, ghi rõ tình trạng đó ở đầu báo cáo.
