# Thiết lập và triển khai

## Google Sheets

CMS sử dụng 10 tab, cấu trúc theo template trong integrations/google-sheets/templates. Mở Extensions > Apps Script, thêm các file trong integrations/google-sheets/apps-script và lưu. Chạy initializeSpreadsheet, cấp các quyền được yêu cầu, sau đó chạy installTrigger. Tạo hai thư mục Drive riêng tư cho snapshot và ảnh. Thiết lập Script Properties theo tên biến trong `.env.example`. Chia sẻ hai thư mục cho tài khoản dịch vụ Google với quyền Viewer.

## Local và Cloudflare

Tạo tài khoản dịch vụ Google và bật Drive API; lưu JSON credentials trong môi trường local hoặc Cloudflare Pages. Bật Sheets API nếu dùng đồng bộ trực tiếp Google Sheets. Cấu hình các biến trong `.env.example`, giữ secrets ngoài Git.

Cloudflare Pages dùng build command `npm run build`, output `dist`; Node 24. Chọn domain và HTTPS từ giao diện quản lý Cloudflare. Kết nối repository GitHub trong Cloudflare Pages, chọn nhánh và chạy deploy từ giao diện Cloudflare. Chỉ trạng thái xác nhận deployment thành công mới được xem là đã xuất bản lên production.

Khi build lỗi, đọc log local hoặc Cloudflare, kiểm tra quyền Drive, định dạng ảnh, references và link marketplace. Bản production trước tiếp tục được phục vụ nếu build thất bại.

## Kết nối Sheet đã tạo

Google Sheets: https://docs.google.com/spreadsheets/d/1eNfAS2BmM7bKVwXOCLPFQhctXgLewSSCE9GXbHcMnCs/edit

Bản local hiện tại đã đọc dữ liệu từ Sheet qua Google Drive connector; dữ liệu được lưu tạm trong `.cache/live-sheet-export.json`. Đây là bản đọc tại một thời điểm. Sau khi sửa Sheet, cần đọc lại qua connector hoặc cấu hình `GOOGLE_SERVICE_ACCOUNT_JSON` và `GOOGLE_SPREADSHEET_ID` để `npm run sync:local` đọc trực tiếp Sheets API. Không đưa bản export hoặc credentials vào Git.

```bash
npm run build:local
npm run preview -- --host 127.0.0.1 --port 4321
```

Lệnh mặc định `npm run dev` đồng bộ trước khi mở Astro. `npm run build` dành cho snapshot đã duyệt ở Drive. Lệnh `build:fixture` chỉ phục vụ kiểm thử tự động.
