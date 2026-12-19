# Rally Court — Kịch bản Demo 3 phiên trình duyệt (Mục 8)

> **Cảnh báo phạm vi dữ liệu**: Script [database/02_demo_bookings.sql](../database/02_demo_bookings.sql) chỉ dùng trên database demo local `RallyCourt_Preview`. Không chạy trên dữ liệu vận hành thật. Script tránh chèn trùng khi chạy lại và không xóa/sửa đơn người dùng đã tạo hay `BK01`–`BK04`, `P01`.

## 1. Chuẩn bị 3 profile trình duyệt độc lập

Vì phiên đăng nhập dùng cookie `HttpOnly` gắn theo origin `http://localhost:5173`, cần mở **3 cửa sổ với 3 profile (hoặc trình duyệt/ẩn danh) tách biệt** để không ghi đè cookie của nhau:

1. **Cửa sổ 1 (Customer)**: Mở `http://localhost:5173/login`, đăng nhập `customer01` / `Demo@123` → vào `/customer`.
2. **Cửa sổ 2 (Reception Staff)**: Mở `http://localhost:5173/login`, đăng nhập `staff01` / `Demo@123` → vào `/staff`.
3. **Cửa sổ 3 (Manager)**: Mở `http://localhost:5173/login`, đăng nhập `manager01` / `Demo@123` → vào `/manager`.

Trước khi bắt đầu luồng B, C, D và ranh giới 4 giờ, chạy script demo trên `RallyCourt_Preview`:

```powershell
sqlcmd -S localhost -E -b -i database\02_demo_bookings.sql
```

> Lưu ý: Nên chạy buổi demo trong khung giờ mở cửa sân (`06:00`–`20:59` giờ Việt Nam) để các khung giờ tương đối của `B`, `C`, `D`, `BKDEMO_FREE` và `BKDEMO_LATE` đều nằm đúng cửa sổ vận hành mà không cần chỉnh đồng hồ máy.

## 2. Luồng vận hành 3 đơn riêng biệt A, B, C (T24)

Ba thao tác dưới đây thực hiện trên **ba đơn đặt sân hoàn toàn khác nhau** (tuyệt đối không thu tiền lại cho `BK03` vì `BK03` đã `Paid` và `Completed`):

### Đơn A — Khách đặt mới, Lễ tân xác nhận (`UC03`, `UC04`, `UC20`)
1. Tại **Cửa sổ 1 (Customer)**: Vào **Browse courts** (`/courts`), chọn ngày mai hoặc khung giờ tương lai còn trống trên một sân Active (ví dụ ngày thường `16:00–18:00` để thấy báo giá hai khung `70,000 ₫ + 100,000 ₫ = 170,000 ₫`), bấm **Review booking →** rồi **Confirm booking**.
2. Ghi nhận mã đơn **A** mới tạo ở trạng thái `Pending` trên `/my-bookings`.
3. Tại **Cửa sổ 2 (Reception Staff)**: Vào **Bookings** (`/staff/bookings`), lọc tab `Pending`, tìm đơn **A**, bấm **Confirm**, kiểm tra thông tin khách/sân/giờ trong hộp thoại xác nhận rồi bấm **Confirm booking**. Đơn **A** chuyển sang `Confirmed` và tiếp tục giữ sân.

### Đơn B (`BKDEMO_B`) — Khách tới giờ chơi, Lễ tân Check in (`UC08`)
1. `BKDEMO_B` được `02_demo_bookings.sql` tạo sẵn ở trạng thái `Confirmed`, khung giờ hiện tại đã tới giờ bắt đầu nhưng chưa hết ca và chưa ghi nhận đến sân (`arrivedAt = NULL`).
2. Tại **Cửa sổ 2 (Reception Staff)**: Tìm `BKDEMO_B` tại **Overview** (`/staff`) hoặc **Bookings** (`/staff/bookings`), bấm **Check in**.
3. Đối chiếu tên khách (`Hoàng Anh`) và mã đơn `BKDEMO_B` trong hộp thoại rồi bấm **Confirm check in**. Cột Arrival đổi sang `Checked in`, trạng thái đơn vẫn là `Confirmed`, và nút Check in không cho ghi đè lần hai.

### Đơn C (`BKDEMO_C`) — Đã chơi xong, thu tiền một lần và hoàn tất (`UC24`, `AD18`)
1. `BKDEMO_C` được tạo sẵn ở trạng thái `Confirmed`, đã `Checked in`, đã kết thúc giờ chơi và chưa có bản ghi `PAYMENT`.
2. Tại **Cửa sổ 3 (Manager)**: Ghi nhận tổng **Paid revenue** hiện tại trên **Reports** (`/manager`).
3. Tại **Cửa sổ 2 (Reception Staff)**:
   - Kiểm tra rằng `BKDEMO_C` chưa cho bấm **Complete** khi chưa thanh toán.
   - Bấm **Record payment** (UI-11 `/staff/bookings/BKDEMO_C/payment`).
   - Ô **Amount received (VND)** luôn để trống (không điền sẵn giả định). Thử nhập sai số tiền → hệ thống chặn. Sau đó chọn phương thức (`Cash` hoặc `Bank Transfer`), nhập đúng số tiền bằng **Amount due**, bấm **Confirm full payment** → xác nhận trong hộp thoại.
   - Quay lại **Bookings**: `BKDEMO_C` hiện `Paid`, vẫn ở trạng thái `Confirmed`, và không cho thu lần hai (mở lại `/payment` hoặc `/payment/details` sẽ chỉ đọc biên nhận).
   - Bấm **Complete**, kiểm tra hộp thoại xác nhận rồi bấm **Complete booking** → `BKDEMO_C` chuyển sang `Completed`.
4. Tại **Cửa sổ 3 (Manager)**: Chuyển lại tab **Reports** (`/manager`) — doanh thu **Paid revenue** tăng đúng một lần bằng đúng `quotedPrice` của `BKDEMO_C` và xuất hiện đúng 1 biên nhận mới trong **Recent receipts**.

## 3. Luồng đối soát thủ công tại quầy cho đơn D (`UC25` — T18)

`02_demo_bookings.sql` tạo sẵn đơn `BKDEMO_D` (`Confirmed`, đã check-in) kèm đúng **một** bản ghi thanh toán `Unpaid`:
- **Mã phiếu demo**: `PDEMO_D`
- **Phương thức đã ghi**: `Bank Transfer`
- **Số tiền khớp đơn**: đúng bằng `quotedPrice` của `BKDEMO_D` (ví dụ `70,000 ₫` hoặc `90,000 ₫` / `100,000 ₫` / `120,000 ₫` tùy khung giờ thực tế khi chạy script)
- **Thời điểm thu đối chiếu giả lập tại quầy**: nhập thời điểm trong quá khứ gần hiện tại (ví dụ sau giờ check-in của `BKDEMO_D` và trước thời điểm hiện tại theo giờ Việt Nam `+07:00`).

Các bước demo tại **Cửa sổ 2 (Reception Staff)**:
1. Mở **Details** của `BKDEMO_D` (`/staff/bookings/BKDEMO_D/payment/details`, UI-24).
2. Bấm **Update payment status**:
   - Thử bỏ trống mã phiếu hoặc nhập sai số tiền → hệ thống chặn, giữ `Unpaid`.
   - Nhập đúng mã phiếu `PDEMO_D`, chọn `Bank Transfer`, nhập đúng số tiền và giờ thu hợp lệ đã đối chiếu biên nhận tại quầy → bấm **Confirm Paid status**.
3. Trang cập nhật thành `Paid` (chỉ đọc), giữ nguyên `recordedBy` gốc (`staff01`) và không sinh thêm dòng `PAYMENT` thứ hai.
4. *Lưu ý*: Đây là thao tác đối soát chứng từ thủ công tại quầy cho phạm vi đồ án, không phải kết nối xác thực ngân hàng tự động.

## 4. Luồng ranh giới hủy 4 giờ (`UC15`, `UC16`, `UC22` — T05 & T06)

`02_demo_bookings.sql` tạo sẵn hai yêu cầu hủy đang `Awaiting Review`:
- **`BKDEMO_FREE`**: `submittedAt` đúng bằng `startDateTime - 4 giờ` → hệ thống phân loại **`Free`** (chỉ có nút **Approve** khi còn trước giờ chơi).
- **`BKDEMO_LATE`**: `submittedAt` bằng `startDateTime - 3 giờ 59 phút` → hệ thống phân loại **`Late`** (có cả **Approve** và **Decline**).

Tại **Cửa sổ 2 (Reception Staff)** mở **Cancellations** (`/staff/cancellations`, UI-10):
1. Xác nhận `BKDEMO_FREE` hiện badge `Free` và `BKDEMO_LATE` hiện badge `Late` (không đổi loại theo thời điểm duyệt).
2. Thử **Decline** trên `BKDEMO_LATE` khi chưa nhập lý do → bị chặn. Nhập lý do hợp lệ rồi xác nhận → `BKDEMO_LATE` giữ nguyên trạng thái `Confirmed` (vẫn giữ sân), phía Customer thấy lý do từ chối trong Booking details (`/my-bookings/BKDEMO_LATE`).
3. Bấm **Approve** trên `BKDEMO_FREE` → `BKDEMO_FREE` chuyển sang `Cancelled` và trả khung giờ về trạng thái trống trên lịch `/courts`.

## 5. Đối chiếu cuối buổi bằng SQL (`database/03_verify.sql`)

Chạy truy vấn chỉ đọc để chứng minh dữ liệu lưu thật trên SQL Server, không trùng lịch và khớp doanh thu:

```powershell
sqlcmd -S localhost -E -i database\03_verify.sql
```
