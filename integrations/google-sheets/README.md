# Google Sheets CMS

Bảng quản lý đã tạo và kiểm tra dữ liệu tại [Váy Hoa Áo Tơ Studio — CMS](https://docs.google.com/spreadsheets/d/1eNfAS2BmM7bKVwXOCLPFQhctXgLewSSCE9GXbHcMnCs/edit). Bảng có 10 tab, danh mục và cấu hình thương hiệu. Danh sách sản phẩm và outfit đang để trống để chủ shop nhập nội dung thật.

## Thiết lập tự động xuất bản

1. Trong Google Sheets, mở Extensions → Apps Script. Dán nội dung `apps-script/Code.gs` vào project liên kết với bảng. Nếu bật hiển thị manifest trong Project Settings, dùng cấu hình `apps-script/appsscript.json`.
2. Chạy `initializeSpreadsheet` một lần và cấp quyền theo yêu cầu của Google. Hàm thiết lập tab, lưu ID bảng và bổ sung kiểm tra dữ liệu. Không chạy trên bảng khác.
3. Tạo hai thư mục Drive riêng dành cho snapshot và ảnh. Chia sẻ quyền Viewer cho service account dùng để build website. Không công khai thư mục.
4. Thêm Script Properties `GOOGLE_SNAPSHOT_FOLDER_ID` với ID thư mục snapshot. Khi có Cloudflare Pages, thêm `PUBLIC_SITE_URL` để kiểm tra phiên bản đã triển khai.
5. Chạy `installTrigger` một lần, chấp thuận quyền truy cập và kiểm tra trigger `processPublishRequests` chạy mỗi 5 phút trong mục Triggers.
6. Nhập sản phẩm thực tế, chọn Active và Ready, bật PublishRequested. Trạng thái Approved cho biết snapshot riêng tư đã được ghi thành công.

Tự động xuất bản mặc định tắt. Để bật, đặt `auto_publish_enabled` trong Settings thành TRUE và chọn `AutoPublish` trong PublishControl. Trigger chỉ xử lý khi có sản phẩm hoặc outfit Ready, bảng có thay đổi và đã qua 5 phút kể từ lần chỉnh sửa cuối.

## Trạng thái xuất bản

- `Approved` — snapshot hợp lệ, đã ghi vào Drive. Có thể chạy lệnh build dùng service account.
- `Published` — endpoint đã trả về đúng phiên bản. Chỉ đổi các dòng Ready sang Published khi nội dung hiện tại vẫn khớp phiên bản vừa xuất bản.
- `Failed` — kiểm tra hoặc gửi yêu cầu gặp lỗi. Xem LastError và PublishLogs, sửa dữ liệu rồi yêu cầu lại.

Khi trạng thái là Approved, chủ shop chạy deploy từ Cloudflare Pages đã kết nối GitHub. Nếu build lỗi, xem log trên Cloudflare và chạy lại sau khi xử lý. Nếu website đã xuất bản nhưng trigger chưa xác minh được, kiểm tra `PUBLIC_SITE_URL` và endpoint phiên bản. Không tự nhập `Published`.

## Dữ liệu và bảo mật

ID do Apps Script tạo khi chỉnh sửa hoặc trước khi xuất bản. Cột hệ thống có cảnh báo khi sửa trực tiếp. Không sửa ID đang được tham chiếu. Mỗi phiên bản nội dung có file JSON riêng, và `approved.json` trỏ tới phiên bản đã duyệt kèm SHA-256 để build kiểm tra.

Giữ credentials trong Script Properties hoặc biến môi trường riêng tư. Không commit lên GitHub và không chia sẻ bằng link công khai.

Phiên bản local đã đọc dữ liệu từ Google Sheets thật qua connector. Thiết lập Apps Script và trigger trên tài khoản Google, quyền Drive service account, và Cloudflare Pages cần thực hiện khi chuẩn bị môi trường production; các bước này chưa được chạy live.
