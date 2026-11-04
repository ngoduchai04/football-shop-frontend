Football Vintage Sportswear
Football Vintage Sportswear là dự án website thương mại điện tử thời trang lấy cảm hứng từ văn hóa bóng đá, được xây dựng với React, Spring Boot và Microsoft SQL Server.
Trạng thái: Dự án học tập / portfolio, đang chạy và kiểm thử trong môi trường phát triển nội bộ. Chưa công bố là hệ thống production.

Công nghệ sử dụng
Thành phần Công nghệ
Frontend React, Vite, Tailwind CSS
Backend Java 17, Spring Boot, Maven, Spring Security, JWT
Cơ sở dữ liệu Microsoft SQL Server
Kiểm thử API VS Code REST Client (.http)
Quản lý mã nguồn Git và GitHub

Chức năng chính
Khách hàng

- Xem danh sách sản phẩm, lọc theo danh mục và xem thông tin chi tiết.
- Xem thư viện nhiều ảnh sản phẩm với ảnh thu nhỏ, nút chuyển ảnh và chế độ phóng lớn.
- Đăng ký, đăng nhập tài khoản.
- Chọn kích cỡ, số lượng; thêm sản phẩm vào giỏ hàng khi đã đăng nhập.
- Đặt hàng với phương thức thanh toán khi nhận hàng (COD) và theo dõi đơn hàng.
  Quản trị viên
- Quản lý sản phẩm và danh mục; hỗ trợ ngừng bán bằng soft delete.
- Quản lý biến thể kích cỡ và số lượng tồn kho.
- Tải ảnh sản phẩm từ máy lên server, lưu đường dẫn trong SQL Server; hỗ trợ nhiều ảnh trên một sản phẩm.
- Quản lý đơn hàng và người dùng theo phân quyền.
  Giao diện
- Phong cách Football Vintage với bảng màu kem và đỏ burgundy.
- Banner, carousel sản phẩm, hiệu ứng hover và scroll reveal.
- Bố cục responsive và thư viện ảnh thao tác được trên điện thoại.
  Cấu trúc dự án
  Frontend và Backend được duy trì trong hai repository riêng:
  football-shop/
  ├── football-shop-backend/ # Spring Boot REST API
  ├── football-shop-frontend/ # React + Vite
  └── uploads/ # Ảnh được upload khi chạy local (không đưa lên Git)
  Thư mục uploads/ cần được sao lưu riêng. Đẩy mã nguồn lên GitHub không đồng nghĩa đã sao lưu ảnh hoặc cơ sở dữ liệu.

Hướng dẫn chạy tại máy cá nhân
Yêu cầu

- Java 17, Maven và Node.js/npm.
- Microsoft SQL Server, với database và schema FootballShop được chuẩn bị trước.
- Thông tin cấu hình database/JWT phù hợp trong cấu hình Backend (không commit thông tin bí mật).

1. Chạy Backend
   cd football-shop-backend
   mvn spring-boot:run
   Backend chạy tại http://localhost:8080 nếu sử dụng cổng mặc định của dự án.
2. Chạy Frontend
   Mở terminal khác:
   cd football-shop-frontend
   npm install
   npm run dev
   Truy cập http://localhost:5173.

Trong môi trường phát triển, Vite Proxy chuyển tiếp /api đến Spring Boot để có thể thử website trên điện thoại dùng chung Wi-Fi. 3. Cấu hình ảnh upload
Tạo thư mục uploads bên cạnh hai thư mục source và khai báo app.upload.dir trong cấu hình Backend. Đường dẫn ảnh được lưu trong database; tệp ảnh được lưu trên ổ đĩa của server.
Ảnh chụp giao diện
Bổ sung các ảnh chụp màn hình của chính dự án vào thư mục screenshots/, sau đó thay các dòng sau bằng hình tương ứng:

- Trang chủ và banner.
- Danh sách sản phẩm và bộ lọc.
- Chi tiết sản phẩm và gallery.
- Giỏ hàng, đặt hàng.
- Trang quản trị sản phẩm/đơn hàng.
  Ghi chú kiểm thử và giới hạn
- Các chức năng chính đã được xây dựng và thử nghiệm trong môi trường local.
- Trang chủ, danh sách sản phẩm và gallery ảnh upload đã được kiểm tra hiển thị trên iPhone qua mạng nội bộ.
- Đăng nhập trên iPhone chưa được xác nhận hoạt động thành công tại thời điểm ghi README.
- Chưa thực hiện triển khai production, cấu hình tên miền, HTTPS hay thanh toán trực tuyến.
  Bảo mật và dữ liệu
  Không commit JWT, mật khẩu, connection string bí mật, .env chứa dữ liệu nhạy cảm, file sao lưu SQL hoặc thư mục ảnh upload vào repository công khai. Chỉ cung cấp cấu hình mẫu với giá trị giả khi cần chia sẻ dự án.
  Mục đích
  Dự án được phát triển nhằm thực hành xây dựng ứng dụng thương mại điện tử full-stack: thiết kế database, REST API, phân quyền JWT, quản lý đơn hàng và trải nghiệm người dùng.
