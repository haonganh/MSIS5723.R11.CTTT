# Rally Court · Quy cách giao diện v2


So sánh ở chiều rộng **1440 px**, zoom 100%. Trang 04 và 12 dài hơn 960 px, cho phép cuộn. Dòng tiêu đề và số UI ở lề trên PDF chỉ là nhãn tài liệu. Không đưa chúng lên web. Không dùng ảnh chụp làm nền thay cho component.

| Thành phần | Quy cách từ thiết kế |
|---|---|
| Bề mặt | Nền #F4F6F2, chữ #142E29, viền #DCE4DF, card trắng bo 17 px, padding khoảng 24 px |
| Nhận diện | Logo R và Rally Court BADMINTON, banner #064739, nút chính #00694E, nhấn #CEFC64. Dựng quả cầu bằng SVG và hình sân bằng CSS theo mẫu UI-01 của V2. |
| Chữ | Arial, sans-serif, thân bài 15 px, tiêu đề đậm. Dòng nhấn trong banner in nghiêng màu xanh chanh. |
| Public và Customer | Header trắng, logo bên trái, menu giữa, đăng nhập hoặc tên và Sign out bên phải. Nội dung rộng 90%, tối đa 1380 px. |
| Staff và Manager | Sidebar xanh đậm #073F34 rộng 225 px, tên vai trò, menu, tên người dùng và Sign out. Không thêm header Customer. |
| Bảng | Đầu bảng xám nhạt, nút ngay trên hàng, badge có chữ. Pending vàng, Confirmed xanh dương, Completed xanh lá, lỗi đỏ. |
| Dữ liệu | Hiển thị giờ 24h, tiền VND, tổng dạng 200,000 ₫. Các con số hiển thị theo DB, không gõ cứng theo ảnh. |

### Public · Trang 01–03

| Ảnh · file trong pages/ · route | Dựng trên giao diện | Hành vi cần có |
|---|---|---|
| [01 · Home](design/v2/UI-01.png) `public/HomePage.tsx` · `/` | Home, Browse courts, Sign in. Banner “Pick your court. Own the rally.” và nút Find a court. Bốn thẻ Courts open, Weekdays from, Weekends from, Payment. | Cho khách xem lịch và giá. Courts open đếm sân hoạt động. Hai thẻ giá lấy giá thấp nhất đang áp dụng cho từng loại ngày. |
| [02 · Sign in](design/v2/UI-02.png) `public/LoginPage.tsx` · `/login` | Khối hai cột, hình sân “See you on court.” bên trái. Bên phải có Welcome back, Username, Password, Sign in, Create a customer account. | Kiểm tra tài khoản Active và bcrypt. Đăng nhập thông thường chuyển Customer đến 04, Reception Staff đến 08, Manager đến 12. Sai thông tin hiện lỗi trong form. |
| [03 · Create account](design/v2/UI-03.png) `public/RegisterPage.tsx` · `/register` | Giữ bố cục 02. Full name, Username, Email, Phone number, Password, Create account và đường dẫn về Sign in. | Kiểm tra trùng username. Server đặt role Customer, băm mật khẩu. Thông báo thành công rồi mở Sign in. Giữ lựa chọn sân nếu có. |


### Customer · Trang 04–07

| Ảnh · file trong pages/ · route | Dựng trên giao diện | Hành vi cần có |
|---|---|---|
| [04 · Dashboard](design/v2/UI-04.png) `customer/CustomerDashboardPage.tsx` · `/customer` | Banner “Welcome back. Ready to play?”, bốn thẻ và My reservations, View all. | Hiện tối đa hai đơn đang hoạt động của chính khách. View all mở 07. |
| [05 · Browse courts](design/v2/UI-05.png) `customer/BrowseCourtsPage.tsx` · `/courts` | Find a court. Trái là ngày và lưới sân × giờ. Phải là Your selection, giá từng giờ, tổng và Review booking. | Khách chưa đăng nhập cũng vào được. Đổi ngày xóa lựa chọn cũ. Cho chọn giờ liền nhau trên cùng sân. Khi cần đăng nhập, giữ ngày, sân và giờ để quay lại 06 nếu còn trống. |
| [06 · Review booking](design/v2/UI-06.png) `customer/ReviewBookingPage.tsx` · `/booking/review` | Card căn giữa. Court, Date, Time, Duration, giá chi tiết, Total, Confirm booking và Edit selection. | Edit quay lại 05 giữ lựa chọn. Confirm chỉ gọi một lần khi đang gửi. Nếu giá đổi, cho xem lại. Nếu mất chỗ, tải lại lịch. Thành công chuyển 07, hiện mã đơn. |
| [07 · My bookings](design/v2/UI-07.png) `customer/MyBookingsPage.tsx` · `/my-bookings` | Book a court và bảng Booking, Date, Court & time, Status, Payment, Cancellation, Action. | Mỗi dòng có View details. Request Cancellation cho xem chính sách trước khi xác nhận. Khi gửi thành công hiện Awaiting review. Không cho gửi trùng. |

**Cách dựng UI-05.** Mặc định hiển thị giờ bắt đầu 15–21. Earlier hours mở 06–14, Afternoon hours quay lại. Một ô bằng một giờ. Ô trống hiển thị giá như 70k, ô đã chọn có dấu ✓, ô bận hiển thị Busy, sân bảo trì có gạch chéo và dấu —. Disable ô đã qua, bận hoặc bảo trì. Giữ lựa chọn khi đổi nửa ngày. Tách component CourtGrid, DatePicker và BookingSummary. Dùng chung BookingSummary cho 05 và 06.

### Reception Staff · Trang 08–11

| Ảnh · file trong pages/ · route | Dựng trên giao diện | Hành vi cần có |
|---|---|---|
| [08 · Overview](design/v2/UI-08.png) `staff/StaffOverviewPage.tsx` · `/staff` | Today at reception, ngày hiện tại, View bookings. Bốn thẻ Bookings today, Pending, Checked in, Awaiting review. Bảng Reception queue và Cancellation requests. | Đếm đơn hôm nay theo giờ Việt Nam, yêu cầu hủy đang chờ phải truy cập được kể cả cho ngày sau. |
| [09 · Bookings](design/v2/UI-09.png) `staff/StaffBookingsPage.tsx` · `/staff/bookings` | Lọc ngày, sân, tìm mã đơn hoặc khách. Tab All, Pending, Confirmed, Completed, Cancelled, Rejected. Bảng Booking, Customer, Court & time, Status, Arrival, Payment, Action. | Pending có Confirm và Reject. Có yêu cầu chờ thì Review mở 10. Details mở UI-24 cho từng đơn có thể xem thanh toán, kể cả đơn Paid. Đơn Confirmed lần lượt hiện Check in, Record payment, Complete theo điều kiện. Tải lại hàng và chỉ số sau mỗi thao tác. |
| [10 · Cancellations](design/v2/UI-10.png) `staff/CancellationsPage.tsx` · `/staff/cancellations` | Awaiting review và bảng Booking, Customer, Start, Submitted, Category, Decision. Badge Free hoặc Late. | Free còn hợp lệ có Approve. Late có Approve hoặc Decline. Yêu cầu lý do khi từ chối. Kiểm tra lại trước khi ghi. |
| [11 · Payment](design/v2/UI-11.png) `staff/PaymentPage.tsx` · `/staff/bookings/:id/payment` | Record payment, mã đơn, khách, Court, Session, Arrival, Amount due, Payment method, Amount received, Confirm full payment, Back to bookings. | Cash hoặc Bank transfer. Xác nhận khi đã nhận đủ. Quay lại 09, hiển thị Paid. Booking vẫn là Confirmed. |


### Manager · Trang 12–14

| Ảnh · file trong pages/ · route | Dựng trên giao diện | Hành vi cần có |
|---|---|---|
| [12 · Reports](design/v2/UI-12.png) `manager/ReportsPage.tsx` · `/manager` | Revenue & bookings. Chọn Today, Last 3 days hoặc Last 7 days. Bốn thẻ Paid revenue, Bookings, Completed, Cancelled. Daily revenue, Booking status và Recent receipts. | Mặc định 7 ngày. Doanh thu theo paidAt, số đơn theo startDateTime. Cột biểu đồ theo nghìn đồng, thẻ tổng theo đồng. Ngày không thu hiển thị 0. |
| [13 · Courts](design/v2/UI-13.png) `manager/CourtsPage.tsx` · `/manager/courts` | Court management. Bảng Court code, Court name, Opening hours, Status, Action. | Add court → 18, Edit court → 19. Set maintenance hoặc Reopen. Nếu có đơn giữ sân bị ảnh hưởng, chặn và giải thích. UI ghi Maintenance, SQL ghi Under Maintenance. |
| [14 · Rental prices](design/v2/UI-14.png) `manager/RentalPricesPage.tsx` · `/manager/prices` | Bảng Day type, Time range, Hourly rate (VND), Effective from, Action. Các dòng Weekday và Weekend. | Add rule hoặc Edit rule → 25. Review rule trước khi lưu. Cancel giữ nguyên. Tải lại giá trên lịch, không đổi đơn đã chốt. |


### Màn hình và trạng thái bổ sung

Dùng chung header và sidebar của đúng vai trò. Các số dưới đây là mã UI trên đầu trang, trang 07A nằm ngay sau 07.

| Mẫu | Đường dẫn hoặc vị trí | Hành vi |
|---|---|---|
| [07A · Request Cancellation](design/v2/UI-07A.png) | Dialog từ 07 hoặc 17 | Hiện ngày giờ, mã sân, hạn miễn phí, kết quả dự kiến và lời nhắc sân còn được giữ. Keep booking đóng, Submit request ghi, đợi kết quả rồi thông báo loại cuối cùng. |
| [15 · My profile](design/v2/UI-15.png) | /my-profile | Đọc hồ sơ cá nhân từ server. Edit profile mở 16. |
| [16 · Edit profile](design/v2/UI-16.png) | /my-profile/edit | Username chỉ đọc. Sửa tên, email, điện thoại. Save changes quay về 15 và cập nhật tên trên header. Cancel bỏ bản nháp. |
| [17 · Booking details](design/v2/UI-17.png) | /my-bookings/:id | Sân, ngày giờ, giá đã chốt, trạng thái, đến sân, thanh toán. Nếu đã có yêu cầu, thêm thời điểm, loại, quyết định và lý do. Khi không thể hủy, giải thích ở đây. |
| [18 · Add court](design/v2/UI-18.png) | /manager/courts/new | Nhập code, tên, giờ mở và đóng. Hiện lỗi mã trùng ngay tại ô. |
| [19 · Edit court](design/v2/UI-19.png) | /manager/courts/:code/edit | Hiện giá trị cũ, kiểm tra xung đột rồi cho xem khác biệt và xác nhận. Đổi trạng thái riêng tại 13. |
| [20 · User accounts](design/v2/UI-20.png) | /manager/accounts | Sidebar Manager thêm User accounts. Hiển thị Customer và Reception Staff, kể cả Inactive. |
| [21 · Create staff account](design/v2/UI-21.png) | /manager/accounts/new | Mật khẩu che ký tự. Server cố định Reception Staff. Thành công về 20. |
| [22 · Edit account](design/v2/UI-22.png) | /manager/accounts/:id/edit | Tải từ server, sửa trường cho phép, Review changes → bảng Before / After → Confirm changes. |
| [23 · Account status](design/v2/UI-23.png) | Từ 20 | Chỉ mở khi server đã kiểm tra chuyển đổi. Hiện đúng tài khoản, trạng thái cũ và mới, hậu quả của thao tác. Confirm disable hoặc Confirm enable. |
| [24 · Payment details](design/v2/UI-24.png) | /staff/bookings/:id/payment/details | Chưa có phiếu thì có thể Record payment nếu đủ điều kiện. Phiếu đủ tiền cần đối soát mở Update payment status. Phiếu Paid hiển thị biên nhận, người ghi và thời gian, chỉ đọc. |
| [25 · Price rule](design/v2/UI-25.png) | /manager/prices/new hoặc /manager/prices/:id/edit | Chọn Weekday hoặc Weekend, khoảng giờ, giá và ngày hiệu lực. Review rule → tóm tắt → Confirm. |

### Quy tắc dùng chung

- Xem [bộ giao diện](design/RallyCourt_UI_v2.pdf) ở 1440 px. Kiểm tra thêm trên điện thoại 390 px. Thu gọn menu, bảng cuộn trong vùng riêng hoặc chuyển thành thẻ. Đặt thao tác hủy ngay trên thẻ đơn đủ điều kiện. Không ẩn trong menu ba chấm.
- Tách trạng thái đang tải, chưa có dữ liệu, không có kết quả lọc, không có quyền và lỗi dịch vụ có Retry. Không tải được quy tắc giá thì khóa xác nhận. Chống bấm gửi hai lần. Trả focus sau khi đóng dialog, hỗ trợ bàn phím và nhãn lỗi theo ô.
- Phải truy cập được mọi hành động từ điều hướng trên web. Các dialog xác nhận lặp lại dùng chung một component. Sau khi ghi thành công, làm mới danh sách, chi tiết, lịch và thống kê liên quan. Các màn hình minh họa có thể ở thời điểm khác nhau.
- UI-09 phải có trạng thái Check in cho đơn đến giờ chưa ghi nhận đến. Các hàng mẫu trong PDF không bao phủ mọi trường hợp. Hiện xác nhận với mã đơn, khách, sân và giờ trước mỗi quyết định. Trong UI-10, khi từ chối bắt buộc nhập lý do. Với yêu cầu đã quá giờ, chỉ cho đóng bằng lý do hợp lệ.
