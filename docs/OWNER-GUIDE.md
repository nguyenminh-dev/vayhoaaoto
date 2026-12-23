# Hướng dẫn quản lý nội dung

Mở Google Sheets trên điện thoại. Trong Products, nhập Code, Name, CategoryId, CoverImage và ít nhất một link affiliate hợp lệ. Ảnh phải thuộc quyền sử dụng của shop. Upload ảnh lên thư mục Drive đã được cấp quyền cho hệ thống rồi dán ID hoặc link Drive. Chọn Active và Ready khi nội dung đã hoàn chỉnh.

- Đặt Pinned để ghim lên đầu danh sách.
- Bỏ Active hoặc chọn Archived để ẩn sản phẩm ở lần xuất bản kế tiếp.
- Cập nhật ReferencePrice và PriceUpdatedAt cùng lúc. Giá hết hạn tự ẩn.
- Nhập thêm ảnh trong ProductImages theo ProductId.
- Tạo set đồ trong Looks và đặt các sản phẩm thành phần trong LookItems.
- Chọn featured_type và featured_code trong Settings.
- Chọn PublishRequested trong PublishControl để yêu cầu xuất bản. Kiểm tra LastDeploymentStatus và LastError. Approved nghĩa là đã tạo snapshot hợp lệ. Sau đó chạy deploy trên Cloudflare Pages để cập nhật website.

Nếu chưa có sản phẩm thật, catalog sẽ trống. Không nhập link affiliate giả.
