# Rally Court · Đối chiếu chức năng và nghiệm thu

Nguồn đối chiếu là [báo cáo của nhóm](https://docs.google.com/document/d/1pKz7UzOzxy8COEb6XthRLf3L1SK3byUEHHiGmlfrw6E/edit), các mục 3.1.2, 3.2–3.6 và SQL mẫu trong gói. Bảng này dùng được ngoại tuyến. Mã UI tham chiếu [PDF v2](design/RallyCourt_UI_v2.pdf), không phải số trang. Cột sơ đồ dùng chung số cho AD, SD và CD. Cột cuối dẫn đến mã T của checklist.

33 use case được mô tả bằng 27 nhóm sơ đồ. Một số use case gom các chức năng con. UC02 dùng chung ba vai trò. UC16 là xử lý chung cho UC15 và UC22. AD18 là bước hoàn tất trong UC07. Không tạo thêm UC34.


## Customer và chức năng dùng chung

| Mục | Use case | AD / SD / CD | UI | Kết quả bắt buộc | T |
|---|---|---|---|---|---|
| 3.2.1.1 | UC01 – Register Account | 01 | 03 | Đăng ký Customer với đủ thông tin liên hệ, xử lý trùng username | 10 |
| 3.2.1.2 | UC02 – Log In | 02 | 02 | Xác thực chung, nạp đúng giao diện dựa trên role đang hoạt động | 01, 02, 22 |
| 3.2.1.3 | UC03 – Browse Courts | 03 | 05 | Tra lịch, lọc ngày và khung giờ, xem giá trước đăng nhập | 02, 03, 08 |
| 3.2.1.4 | UC04 – Book Court | 04 | 05, 06 | Xem báo giá, quay lại chọn hoặc xác nhận giữ sân Pending | 02, 03, 04 |
| 3.2.1.5 | UC05 – Manage My Bookings | 05–07 | 07, 17, 07A | Quản lý đơn của mình qua lịch sử, chi tiết và yêu cầu hủy | 12, 13 |
| 3.2.1.6 | UC13 – View Booking History | 05 | 07 | Đọc cả năm trạng thái của chính Customer, kể cả khi chưa có đơn | 09, 12 |
| 3.2.1.7 | UC14 – View Booking Details | 06 | 17 | Chọn một đơn để xem giá đã chốt, thông tin và kết quả hủy | 12, 15 |
| 3.2.1.8 | UC15 – Cancel Booking | 07 | 07, 07A, 17 | Xem chính sách, xác nhận gửi và nhận kết quả phân loại thực tế | 05, 13, 14 |
| 3.2.1.9 | UC16 – Check Cancellation Eligibility | 07, 13 | 07A, 10 | Hàm chung kiểm tra quyền, thời điểm, trạng thái và yêu cầu hiện tại | 05, 14, 15 |
| 3.2.1.10 | UC06 – Manage Profile | 08–09 | 15, 16 | Quản lý hồ sơ của phiên đang đăng nhập | 11 |
| 3.2.1.11 | UC17 – View Profile | 08 | 15 | Đọc trường an toàn, không lộ thông tin xác thực | 11 |
| 3.2.1.12 | UC18 – Update Profile | 09 | 16 | Sửa thông tin, báo lỗi theo ô rồi hiển thị dữ liệu sau lưu | 11 |

## Reception Staff

| Mục | Use case | AD / SD / CD | UI | Kết quả bắt buộc | T |
|---|---|---|---|---|---|
| 3.2.2.1 | UC07 – Manage Bookings | 10–14, 18 | 08, 09, 10 | Quản lý đơn, riêng AD18 ghi Completed sau xác nhận kết thúc | 07, 16, 17, 24 |
| 3.2.2.2 | UC19 – View Bookings | 10 | 09 | Kiểm tra bộ lọc, liệt kê cả các đơn lịch sử và kết quả rỗng | 16 |
| 3.2.2.3 | UC20 – Confirm Booking | 11 | 09 | Xác nhận Pending, vẫn giữ sân | 16, 24 |
| 3.2.2.4 | UC21 – Reject Booking | 12 | 09 | Từ chối Pending, giải phóng giờ, giữ lịch sử | 16 |
| 3.2.2.5 | UC22 – Process Cancellation | 13 | 10 | Duyệt hoặc từ chối theo điều kiện và loại đã lưu, ghi lý do từ chối | 05, 06, 15 |
| 3.2.2.6 | UC08 – Record Customer Arrival | 14 | 09 | Đối chiếu khách, xác nhận đến sân một lần | 17 |
| 3.2.2.7 | UC09 – Manage Payments | 15–17 | 24, 11 | Đọc, thu hoặc đối soát ở quầy | 07, 18 |
| 3.2.2.8 | UC23 – View Payment Details | 15 | 24 | Hiện tiền phải thu, tình trạng, biên nhận nếu có | 18 |
| 3.2.2.9 | UC24 – Record Payment | 16 | 11 | Nhập số thực nhận và phương thức, thu đủ một lần | 07, 24 |
| 3.2.2.10 | UC25 – Update Payment Status | 17 | 24 | Đối soát chứng từ sẵn có, không sinh phiếu thứ hai | 18 |

## Manager

| Mục | Use case | AD / SD / CD | UI | Kết quả bắt buộc | T |
|---|---|---|---|---|---|
| 3.2.3.1 | UC10 – Manage Courts | 19–22 | 13, 14, 18, 19, 25 | Điều hướng quản lý sân và giá | 08, 19, 20 |
| 3.2.3.2 | UC26 – Add Court | 19 | 13, 18 | Tạo sân, kiểm tra mã trùng khi lưu | 19 |
| 3.2.3.3 | UC27 – Update Court Information | 20 | 13, 19 | Sửa thông tin và giờ, kiểm tra đơn bị ảnh hưởng, xem thay đổi | 19 |
| 3.2.3.4 | UC28 – Update Court Status | 21 | 13 | Kiểm tra xung đột và xác nhận đổi trạng thái hoạt động | 08, 19 |
| 3.2.3.5 | UC29 – Update Rental Prices | 22 | 14, 25 | Soát khoảng giờ và ngày áp dụng, xác nhận quy tắc mới hoặc đã sửa | 03, 08, 20 |
| 3.2.3.6 | UC11 – Manage User Accounts | 23–26 | 20–23 | Quản lý hai nhóm Customer và Reception Staff | 21, 22 |
| 3.2.3.7 | UC31 – View User Accounts | 23 | 20 | Danh sách tài khoản được phép xem, không có hash | 21 |
| 3.2.3.8 | UC30 – Create Staff Account | 24 | 21 | Tạo tài khoản nhân viên lễ tân, không chọn role | 21 |
| 3.2.3.9 | UC32 – Update Account Information | 25 | 22 | Kiểm tra quyền, thông tin trùng và tóm tắt trước khi lưu | 21 |
| 3.2.3.10 | UC33 – Disable / Enable Account | 26 | 20, 23 | Kiểm tra chuyển trạng thái rồi mới yêu cầu xác nhận | 22 |
| 3.2.3.11 | UC12 – View Reports | 27 | 12 | Thống kê theo kỳ, lấy doanh thu từ phiếu hợp lệ, không có thì trả 0 | 09, 23, 24 |

## Dữ liệu demo và giới hạn

- SQL gốc chỉ tạo bảng và dữ liệu thử. Khi vừa nạp, BK01 cho thấy Request Cancellation nếu vẫn ở tương lai. BK02 đã gửi nên chỉ hiện Awaiting review. BK03 đã thanh toán và hoàn tất. BK04 đã hủy. Nếu dữ liệu đã cũ, tạo đơn mới bằng UI thay vì giả lập thời gian trên máy.
- Tạo thêm dữ liệu riêng theo mục 8 của AGENTS.md. Để kiểm tra ranh giới thời gian, chọn hai ca tương lai và lưu thời điểm gửi hợp lệ trong quá khứ. Ví dụ chạy lúc 15:00, hai sân bắt đầu 18:00 cùng ngày, yêu cầu gửi lúc 14:00 và 14:01. Nếu đã hết giờ mở cửa, dùng lịch sử để kiểm tra phân loại, còn duyệt yêu cầu hợp lệ thực hiện với ca mới. Không gán submittedAt ở tương lai.
- Tạo D là đơn đã đến sân còn Confirmed, chỉ có một PAYMENT Unpaid với paidAt NULL. Ghi rõ trong docs/demo.md mã phiếu demo, số tiền, phương thức và giờ thu đối chiếu giả lập tại quầy. Đây là dữ liệu cho buổi demo, không phải kết nối ngân hàng. Dùng D cho UC25, dùng C cho UC24. Với phiếu còn nghi vấn thì chờ xác minh, không thu lần hai.
- Phân biệt việc nhập dữ liệu thử trên máy local với quy trình thực tế. Chỉ tạo dữ liệu khi SQL Server khả dụng và đúng database demo. Kiểm tra giới hạn giờ, điều kiện hiện tại, không trùng lịch và không đổi dữ liệu cũ. Nếu không đủ ca phù hợp thì ghi rõ trường hợp chưa chạy.
- UI v2 bổ sung các đường vào còn thiếu. Tên và số liệu trong ảnh là minh họa. Nghiệm thu bằng dữ liệu thực trên ứng dụng kết nối SQL Server.

## Checklist qua trình duyệt và SSMS

Trước khi chạy, tạo docs/verification.md với cột mã, dữ liệu, bước thực hiện, mong đợi, thực tế, bằng chứng và PASS / FAIL / NOT RUN. Các dòng dưới đây chỉ là tiêu chí. Ghi rõ trạng thái từng trường hợp nếu một dòng có nhiều nhánh.

| Mã | Thao tác | Kết quả mong đợi |
|---|---|---|
| T01 | Đăng nhập ba tài khoản và thử dùng Customer mở /manager | Mỗi tài khoản đến đúng trang. Customer không đọc được báo cáo. |
| T02 | Chọn giờ khi chưa đăng nhập rồi đăng nhập | Giữ đúng lựa chọn nếu còn chỗ. Không đặt trước khi xác nhận. |
| T03 | Đặt ca ngày thường 16:00–18:00 trước khi sửa giá | Hiện hai dòng 70.000 và 100.000. Lưu 170.000. |
| T04 | Hai phiên khách chọn cùng sân, cùng giờ rồi cùng xác nhận | Chỉ một đơn giữ sân. Phiên còn lại nhận thông báo lịch đã đổi. |
| T05 | Xem hai yêu cầu gửi trước 4 giờ và trước 3 giờ 59 phút bằng dữ liệu mẫu | Hiện Free và Late, không đổi loại do thời gian duyệt. |
| T06 | Decline yêu cầu hủy, sau đó thử Approve trên một đơn khác | Đơn đầu giữ sân, đơn sau trả sân. |
| T07 | Thử hoàn tất khi chưa thanh toán, sau đó thu đủ và thử thu lần hai | Chặn hoàn tất sớm và chặn thu trùng. Chỉ có một phiếu. |
| T08 | Đổi giá hoặc bảo trì sân trống, tải lại lịch | Giá mới áp dụng cho lượt mới, giá đơn cũ không đổi. Sân bảo trì không chọn được. |
| T09 | Dừng rồi mở lại Express, tải lại lịch sử và Reports | Dữ liệu còn trong SQL Server. Doanh thu khớp phần 4.3 của script với cùng phạm vi ngày. |
| T10 | Đăng ký thiếu liên hệ, trùng username, sau đó đăng ký hợp lệ | Báo lỗi đúng ô. Tạo duy nhất một Customer Active, mở Sign in và đăng nhập được. |
| T11 | Mở My profile, thử email sai, Cancel, sau đó sửa tên và số điện thoại rồi F5 | Khi lỗi hoặc hủy dữ liệu cũ còn nguyên. Sau lưu header và hồ sơ cùng cập nhật. Không sửa được role. |
| T12 | So sánh lịch sử hai khách và thử mở đường dẫn chi tiết của khách khác | Chỉ chủ đơn xem được. Giá đúng lúc đặt, có trạng thái và lý do nếu bị từ chối hủy. |
| T13 | Trên đơn đủ điều kiện, mở Request Cancellation từ danh sách, Keep booking, sau đó gửi từ chi tiết | Lần đầu không ghi. Lần hai lưu đúng một yêu cầu. Đơn vẫn giữ sân, cả hai nơi cùng hiện Awaiting review. |
| T14 | Xem trước Free, gửi sau mốc 4 giờ nhưng trước giờ chơi. Thử gửi lặp, gửi sau khi đến sân hoặc đã bắt đầu | Lần hợp lệ ghi Late theo giờ server khi nhận. Lần bị chặn không làm mất yêu cầu đã lưu. |
| T15 | Mở đồng thời một yêu cầu ở hai phiên Staff. Thử từ chối Late thiếu lý do, kiểm tra thêm yêu cầu đã quá giờ | Cần lý do. Chỉ quyết định đầu hợp lệ được lưu. Hết điều kiện phải đóng yêu cầu bằng lý do mà không hủy đơn. |
| T16 | Lọc ngày, sân, trạng thái, thử bộ lọc rỗng. Confirm một đơn Pending, Reject đơn khác, thử thao tác lại | Danh sách không lẫn dữ liệu. Đơn xác nhận giữ giờ, đơn bị từ chối trả giờ. Lịch sử còn nguyên. |
| T17 | Kiểm tra danh tính khách, thử Check in khi Pending, sau đó khi Confirmed đúng giờ và lặp lại | Chỉ lần hợp lệ ghi arrivedAt, không đổi trạng thái đơn, không ghi đè giờ đã lưu. |
| T18 | Xem chi tiết đơn chưa có phiếu. Thử đối soát khi thiếu chứng từ, sai số tiền, sau đó dùng D và thử đảo Paid | Không có phiếu là Unpaid. Không đủ bằng chứng thì không ghi. Chỉ đúng một phiếu cũ được cập nhật, không đảo Paid. |
| T19 | Thêm mã sân trùng, thêm sân mới rồi sửa giờ hoặc bảo trì sân còn lịch bị ảnh hưởng | Chặn mã trùng và xung đột. Sửa hợp lệ phải qua tóm tắt và xác nhận, lịch phản ánh đúng sau lưu. |
| T20 | Thử giá âm, giờ chồng lấn cùng ngày hiệu lực, sau đó tạo phiên bản tương lai | Chặn quy tắc sai. Ngày trước và sau hiệu lực nhận giá tương ứng. Đơn đã chốt giữ giá cũ. |
| T21 | Xem danh sách, tạo staff, thử username trùng, hủy bản sửa và xác nhận một bản sửa hợp lệ | Chỉ thấy hai nhóm được quản lý, không lộ hash. Tài khoản mới là Reception Staff. Hủy tại tóm tắt không ghi. |
| T22 | Disable tài khoản thử khi đang đăng nhập, tải lại trang, thử đăng nhập, rồi Enable | Kiểm tra trước khi xác nhận, chặn phiên cũ và đăng nhập mới khi Inactive. Kích hoạt lại cho đăng nhập, lịch sử không mất. |
| T23 | Đổi kỳ báo cáo, kiểm tra kỳ không dữ liệu và phiếu ở hai phía ranh giới ngày | Thống kê rỗng bằng 0. Đơn tính theo giờ chơi, doanh thu theo paidAt tại Việt Nam, không cộng báo giá chưa thu. |
| T24 | Đi trọn luồng ba phiên với A, B, C theo mục 8. Thử Complete sớm, hủy xác nhận, rồi hoàn tất hợp lệ | Chỉ C đủ điều kiện mới Completed. Sau thu, doanh thu tăng một lần. Hoàn tất không tạo thêm phiếu. |

Ngoài checklist, kiểm tra ở 390 px và 1440 px. Chụp tối thiểu lịch sân, đơn có nút hủy, đơn đang chờ, cập nhật hồ sơ, thao tác lễ tân, bảng giá và quản lý tài khoản. Ẩn dữ liệu nhạy cảm trước khi lưu bằng chứng.
