# Đặc tả Váy Hoa Áo Tơ Studio

Website catalog affiliate mobile-first. Khách tìm outfit theo mã, tên hoặc danh mục; xem chi tiết và mở liên kết mua hàng chính thức. Chủ shop quản lý nội dung từ Google Sheets. Không có tài khoản khách, đơn hàng, giỏ hàng hoặc thanh toán.

## Nguồn dữ liệu

Google Sheets là nguồn chính thức. Local đọc dữ liệu thật đã đồng bộ. Khi chưa có sản phẩm hợp lệ, hiển thị danh mục trống. Fixture chỉ dành cho kiểm thử tự động.

Products, ProductImages, AffiliateLinks, Categories, Looks, LookItems quản lý catalog. Settings quản lý thương hiệu và featured. PublishControl và PublishLogs quản lý yêu cầu xuất bản. Chỉ nội dung Active và Ready/Published được đưa vào snapshot sau validation. ID ổn định, mã duy nhất, liên kết marketplace HTTPS hợp lệ, tham chiếu tồn tại. Giá hết hạn được ẩn.

## Trải nghiệm

Header, search, featured, category chips, sort, grid, xem thêm và footer. Grid 2/3/4 cột theo breakpoint 640px và 900px. Search bỏ dấu, kết hợp category/sort. 12 mục mỗi lượt. Chi tiết sản phẩm và look mở dialog, hỗ trợ đóng bằng Escape. Deep link bằng product hoặc look code.

## Xuất bản

```mermaid
sequenceDiagram
    actor Owner as Chủ shop
    participant Sheet as Google Sheets
    participant Script as Apps Script
    participant Drive as Private Google Drive
    participant Build as Astro Build
    Owner->>Sheet: Sửa nội dung, chọn PublishRequested
    Script->>Sheet: Đọc và kiểm tra nội dung
    alt Dữ liệu hợp lệ
        Script->>Drive: Lưu snapshot có version
        Build->>Drive: Đọc snapshot đã duyệt
        Drive-->>Build: Nội dung và ảnh
        Build->>Build: Kiểm tra và tạo HTML tĩnh
    else Dữ liệu sai
        Script->>Sheet: Ghi lỗi validation
    end
```

Chi tiết kích thước, tokens và tiêu chí nghiệm thu xem [kế hoạch triển khai](IMPLEMENTATION-PLAN.md).
