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

## Thư mục Drive đã tạo

- Snapshot: `11T4EeAt6WDLmxrTHrLr_zDUmu2PW5CMF`
- Ảnh: `1sXQ9ZrzZvc57O2AJ9RZZCgXBBf9mLZ--`

Snapshot đầu tiên đã được tạo từ Sheet thật, gồm 45 sản phẩm và 7 outfit. Đã lưu file phiên bản và `approved.json` trong thư mục snapshot. Cần cấp quyền Viewer cho Google service account trên hai thư mục, rồi cấu hình JSON credentials trong Cloudflare Pages.

## Build Cloudflare tạm thời không dùng service account

`npm run build` đọc `content/snapshot.json` và kiểm tra `content/approved.json` khi chưa cấu hình `GOOGLE_SERVICE_ACCOUNT_JSON`. Hai file này là bản xuất dữ liệu đã duyệt từ Sheet chính thức, chứa thông tin catalog công khai. Sau khi sửa Sheet cần xuất lại hai file, commit và push để Cloudflare build bản mới. Khi cấu hình service account, build chuyển sang đọc snapshot Drive riêng tư. Ảnh Drive riêng tư yêu cầu service account.

## Cloudflare Workers Builds

Dự án có thể chạy trên Worker `vayhoaaoto` hiện tại bằng Workers Static Assets. Kết nối GitHub, đặt build command `npm run build` và deploy command `npx wrangler deploy`. File `wrangler.jsonc` trỏ Wrangler tới thư mục `dist` của Astro. Không cần cài Astro Cloudflare adapter. Giữ custom domain trên Worker này.
