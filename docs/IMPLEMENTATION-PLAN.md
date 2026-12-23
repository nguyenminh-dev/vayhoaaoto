# Kế hoạch triển khai Váy Hoa Áo Tơ Studio

## Bàn giao cho agent tiếp theo

Tiếp tục trực tiếp tại repository `/home/minhnv/workspace/agents/vayhoaaoto`. Đọc AGENTS.md có hiệu lực, tài liệu này và IMPLEMENTATION-STATUS.md. Master Prompt của owner là đặc tả ưu tiên nếu có khác biệt. Tài liệu này chứa các yêu cầu cần thiết để tiếp tục khi agent mới không có lịch sử chat. Cập nhật tracker sau từng milestone bằng kết quả lệnh thực tế. Không dừng giữa các bước còn thực hiện được. Không push, deploy công khai, mua domain, thay đổi tài khoản hay yêu cầu credentials trước khi hoàn tất phần local.

## Mục tiêu và ràng buộc

Website tiếng Việt mobile-first phục vụ khách từ TikTok Bio của Váy Hoa Áo Tơ Studio (https://www.tiktok.com/@vayhoaaoto.studio?lang=vi-VN). Chủ quản lý qua Google Sheets trên điện thoại. Google Sheets là nguồn nội dung chính thức; demo chỉ dùng local/CI, ghi rõ minh họa, không giả affiliate URL. Static Astro SSG, TypeScript strict, Tailwind, Astro components, vanilla JS, Lucide, Zod, Apps Script, Drive, Cloudflare Pages, GitHub Actions, Playwright. R2 và GA4 tùy chọn. Không backend, database, tài khoản khách, giỏ hàng, checkout, payment, đơn hàng, tồn kho, custom admin, marketing popup, fake claims, fake review/rating/discount/countdown.

## M01 — Khôi phục runtime và kiểm tra source hiện tại

- Dependencies đã tải, package-lock.json và node_modules tồn tại. Node v24.21.0, npm v11.19.0 đã kiểm tra trước đó. Không cài lại vô ích; kiểm tra npm ci khi cần.
- Typecheck lần trước lỗi `ENOENT: no such file or directory, mkdir '/home/minhnv/.config/astro'`. Thử `ASTRO_TELEMETRY_DISABLED=1 XDG_CONFIG_HOME=/tmp/vayhoaaoto-config npm run typecheck`; xử lý theo output. Nếu cần network, sử dụng quyền sandbox được cấp theo quy định.
- Các component, CSS, schema và dataset đã được tạo nhưng chưa qua build/test. Giữ source hiện tại, sửa lỗi thực tế. package.json có scripts nhưng thiếu eslint config, prepare-build, test suites và Playwright config.
- Tạo docs/SPECIFICATION.md làm đặc tả chính thức từ yêu cầu bên dưới, README chỉ hướng dẫn bắt đầu và links.

## M02 — Hoàn thiện UI, data layer

Giữ fixed wireframe: header ngang → search → featured outfit → category chips → section title/sort → catalog → xem thêm → footer. Không thêm section, hero/banner, sidebar, desktop nav hoặc browser/phone chrome. Phong cách romantic editorial, Korean fashion, soft luxury, minimal boutique; ảnh người mẫu là trọng tâm.

| Thành phần | Yêu cầu |
|---|---|
| Container | 390px: padding 16px, content 358px; desktop max 960px, padding 24px; min-height 100dvh, safe area |
| Header | avatar 52px tròn, gap 12px; brand Playfair Display italic 500 24/30px; tagline 12/18px; TikTok 20px trong touch target 44px |
| Search | margin top 16px; height 44px; radius 8px; padding ngang 12px; icon 18px; text 13px; placeholder “Tìm món đồ nàng vừa xem...” |
| Featured | title “Outfit mới lên sóng” 15px/600, margin top 16px bottom 10px; ảnh 4:3 radius 12px; badge MỚI LÊN VIDEO chỉ khi có video và setting bật; overlay cách mép 10px, padding 10px, radius 8px; CTA 44px Mua ngay hoặc Xem set đồ |
| Chips | margin top 16px, gap 8px, scroll ngang ẩn scrollbar, height 36px, padding 14px, rounded full, 12px/500; Mới nhất, Tất cả, Váy hoa, Váy trắng, Áo kiểu, Chân váy, Set đồ, Phụ kiện; categories từ Sheet |
| Section | “Nàng thích gì hôm nay?” 15px/600, margin 20px/12px; filter icon target 44px; sort newest/price asc/desc |
| Grid | 320–639: 2 cols; 640–899: 3; ≥900: 4; mobile gap 12px ngang, 20px dọc; desktop 20/24px; 390px card 173px, ảnh 173×231px |
| Card | ảnh 3:4 radius 8px, mã overlay top/left 8px; tên 13px/500 line 18 tối đa 2 dòng; note 11/16 tối đa 1 dòng; giá 16px/600; CTA 44px full width radius 8px, icon 14px; CTA thẳng đến marketplace |
| Sheet | click ảnh/tên mở modal bottom sheet, max 480px, max 85dvh, radius top 20px, padding 20px, backdrop 35%, scroll lock, focus return, Escape, backdrop click, safe area; gallery, mã, tên, note, giá, description, video, links, related products nếu cấu hình |
| Look | cùng card, mã LOOK001, CTA Xem set đồ; cover, title, styling description, danh sách từng sản phẩm, thumbnail, giá, affiliate CTA riêng |
| Feed | pinned trước, publishedAt giảm dần; active + published snapshot; featured_in_feed; 12 items/lần, button Xem thêm 44px border primary; không infinite scroll |
| Footer | margin 32px, padding 20/24px, border top, text center 11px; lời nhắn, affiliate disclosure, copyright, social links, privacy nếu analytics bật |

Tokens bắt buộc: background #FCFAF7, surface #FFFFFF, primary #987564, hover #856352, soft #F0EAE3, heading #49392F, text #59463C, muted #88766C, border #E9E1DA. Playfair Display + Be Vietnam Pro, self-host WOFF2 hỗ trợ tiếng Việt, display swap. Radius 4/8/12/full, spacing 4/8/12/16/20/24/32. Không gradient, shadow đậm. Source đang dùng #856352 cho CTA để tăng contrast; đo và ghi thay đổi chính xác.

Search realtime code/name/tags/look code/name, bỏ dấu tiếng Việt (đ/Đ), clear, empty, ẩn featured nếu không match. Sort/filters kết hợp chính xác. Deep links /?product=V001 và /?look=LOOK001 phải đưa item vào vùng thấy kể cả bị loại khỏi feed do setting; không redirect sang sàn. Giá tham khảo dạng 189.000đ, chỉ khi giá hợp lệ và chưa hết hạn; xử lý thiếu giá. Giữ tracking URL nguyên vẹn, native anchor rel sponsored noopener, không delay navigation. Chỉ CTA hợp lệ; demo có thể disabled. Sửa các vấn đề hiện tại: ảnh demo chưa tồn tại, avatar chưa tồn tại, responsive srcset chưa có, deep link featured ngoài feed chưa xử lý, related products chưa có, video/social URL chưa được validate, initial SSR đang hiển thị toàn bộ feed trước JS, module client đang import chung Zod schema (tách helper để giảm bundle). Kiểm tra gallery không tải tất cả ảnh dialog ngay.

Demo 12 products V001 Váy hoa nàng thơ, V002 Váy hoa dáng dài, V003 Váy trắng tiểu thư, V004 Váy hoa cổ vuông, V005 Váy đi hẹn hò, V006 Váy dài thanh lịch, A001 Áo voan tay bồng, A002 Áo blouse cổ nơ, A003 Áo kiểu pastel, S001 Set đồ đi cà phê, S002 Set áo và chân váy, S003 Set đồ công sở; 3 looks, featured V001. Dùng ảnh minh họa có quyền sử dụng hoặc ảnh tạo mới, không lấy ảnh giả làm sản phẩm thật. Demo noindex.

## M03 — Google Sheets CMS và template

Tạo XLSX trong integrations/google-sheets/templates và Apps Script initializeSpreadsheet để thiết lập native Sheets checkboxes, dropdown, frozen header, conditional formatting, protected system columns, filter phù hợp, cột số/ngày, hướng dẫn tiếng Việt, sample rows ở Draft hoặc inactive. Không nhập JSON trong cell. Các tab/cột theo thứ tự:

- Products: ProductId, Code, Name, StylingNote, Description, CategoryId, CoverImage, ReferencePrice, PriceUpdatedAt, ShopeeAffiliateUrl, TikTokAffiliateUrl, PrimaryMarketplace, TikTokVideoUrl, Tags, Pinned, Active, Status, PublishedAt, SortOrder, UpdatedAt, ValidationMessage.
- ProductImages: ProductId, ImageSource, AltText, SortOrder, Active.
- AffiliateLinks: LinkId, ProductId, Platform, Url, Label, IsPrimary, Active.
- Categories: CategoryId, Name, SortOrder, Active.
- Looks: LookId, Code, Title, StylingNote, Description, CoverImage, TikTokVideoUrl, Pinned, Active, Status, PublishedAt, SortOrder.
- LookItems: LookId, ProductId, SortOrder, Active.
- Settings: Key, Value, Description. Keys brand_name, brand_display_name, tagline, avatar_image, tiktok_url, instagram_url, facebook_url, featured_type, featured_code, featured_badge_enabled, featured_in_feed, initial_page_size (12), price_max_age_days, auto_publish_enabled (false), site_url, affiliate_disclosure, footer_message.
- PublishControl: PublishRequested, AutoPublish, LastRequestedAt, LastValidatedAt, LastPublishedAt, LastDeploymentStatus, LastError, PublishedVersion, PendingChanges. Hai checkbox đầu dễ thao tác mobile.
- PublishLogs: PublishId, RequestedAt, CompletedAt, ContentVersion, ProductCount, LookCount, ValidationStatus, BuildStatus, DeploymentStatus, ErrorMessage.
- Guide: hướng dẫn thêm sản phẩm, upload Drive, link affiliate, ghim, featured, ẩn, giá, publish, sửa lỗi.

ProductId/LookId/LinkId immutable generated; Status Draft/Ready/Published/Archived; PrimaryMarketplace dropdown; CategoryId dropdown; Active/Pinned checkbox. Basic product chỉ cần Code, Name, CoverImage, affiliate URL, Category, Active, Ready. Hai URL trực tiếp trong Products, AffiliateLinks bổ sung.

## M04 — Validation, snapshot, publish

Viết Apps Script thực tế (manifest + source) trong integrations/google-sheets/apps-script; phần logic thuần có fixture tests. Hàm initializeSpreadsheet, validateContent, normalizeContent, createPublishedSnapshot, requestDeployment, checkDeploymentStatus, processPublishRequests, processAutoPublish, writePublishLog, restorePublishedVersion nếu khả thi.

Validate ID/code unique (kể cả look), required, category/product refs, active, status, image refs, giá, URL HTTPS marketplace allowlist, primary conflicts, featured ref; không publish thiếu ảnh/link. Ghi ValidationMessage và logs tiếng Việt. Không tạo snapshot hoặc hook nếu invalid. Draft/Archived/inactive excluded. Published sửa URL/giá hoặc bỏ Active + request publish phải phản ánh được; tránh đánh dấu Published lên row đã đổi sau lúc snapshot tạo.

Luồng: trigger định kỳ kiểm tra checkbox, khóa xử lý, validate/normalize, ghi snapshot bất biến vào Drive riêng tư và cập nhật pointer đã duyệt. Chủ shop chạy deploy trên Cloudflare Pages đã kết nối GitHub. Apps Script xác minh phiên bản website production trước khi chuyển trạng thái Published. Snapshot chứa schemaVersion, contentVersion, publishedAt, settings public, categories, products, looks. Content hash canonical không phụ thuộc timestamp biến động. Giữ production cũ khi build lỗi. Auto-publish mặc định tắt; nếu bật, chỉ tự động duyệt snapshot. Script Properties chứa secrets, không ghi token/error nhạy cảm vào logs.

## M05 — Build-time sync, ảnh, deployment

Viết scripts/sync-content.ts, validate-content.ts, optimize-images.ts, prepare-build.ts. Production npm run build phải tải approved snapshot private bằng Google service account read-only được share đúng folder, xác minh schema/digest/version, fail closed với missing credential, sync lỗi hoặc demo; không im lặng fallback demo ngay cả gọi Astro trực tiếp ở production mode. Local fixture build test riêng, dễ phân biệt noindex. Không request Sheets/Drive runtime.

Ảnh input: Drive file ID hoặc link, HTTPS host allowlist, local demo, R2 tùy chọn. Build download authenticated, validate MIME bytes/file size/dimensions, reject unsafe URLs/traversal/redirect/SSRF, sharp optimize WebP/AVIF, preserve aspect ratio, responsive widths, cache theo hash nếu khả thi, local static src/srcset explicit dimensions; fail build nếu ảnh không hợp lệ. Eager featured, lazy below fold, không TikTok embed. Không public folder.

.env.example và guide: GOOGLE_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_JSON, GOOGLE_SNAPSHOT_FOLDER_ID, GOOGLE_IMAGE_FOLDER_ID, PUBLIC_SITE_URL, PUBLIC_GA4_MEASUREMENT_ID nếu dùng. Secrets ở Script Properties hoặc Pages environment; giới hạn quyền tài nguyên.

Cloudflare Pages build npm run build, dist, HTTPS/custom domain instructions; GitHub Actions install, lint, typecheck, unit/integration, fixture production pipeline, E2E. Không deploy/push khi chưa có phép. SEO title/description tiếng Việt, canonical, OG, favicon, robots.txt, sitemap, alt text, semantic HTML, noindex demo. Optional GA4, không block điều hướng, không PII/affiliate URL; events view_item_list, select_item, view_item, search, category_filter, view_look, affiliate_click (product_id, product_code, marketplace, placement featured/product_grid/product_sheet/look_sheet, look_id nếu có, content_version). Privacy page khi bật.

## M06 — Kiểm thử và visual verification

Unit: schema, duplicate codes, invalid references, search normalization, category, sorting, price, affiliate URL, snapshot normalization, versioning, state transitions.
Integration: sheet mapping, draft exclude, Ready publish, invalid reject, duplicate dispatch, snapshot, image processing, build failure giữ bản cũ, deploy status, credentials missing. Dùng mocks/fixtures khi chưa có Google/Cloudflare credentials.
E2E: homepage, featured CTA, search code/tên bỏ dấu, category, sort, product/look sheet, affiliate native navigation với fixture/intercept (không tạo URL giả trong demo), deep links, load more, empty, missing price/link; viewports 320/375/390/430/768/1440; kiểm tra HTTP 200, console, ảnh, no overflow. Chụp 390px homepage, search, category, product sheet, look sheet, empty, desktop. Dùng browser thật đối chiếu wireframe và đo kích thước, sửa rồi chạy lại. Lighthouse mục tiêu Performance/Accessibility/Best Practices/SEO ≥95, LCP <2.5s, CLS <0.1; báo số đo thực, không claim nếu chưa chạy. Demo noindex có thể ảnh hưởng SEO audit. Không claim đã test TikTok in-app browser.

Quality gates: npm install/ci, npm run lint, npm run typecheck, npm run test, npm run build với approved fixture adapter, npm run build:demo, npm run test:e2e, git diff --check. Chạy preview/dev, kiểm HTTP 200. Không hạ test để pass. Production build thiếu credential phải fail có chủ đích; phân biệt kết quả fixture với live.

## M07 — Handover

docs/SPECIFICATION.md (business/UI/data/architecture/publishing/rules/acceptance), docs/OWNER-GUIDE.md (tiếng Việt dành owner: thêm/ẩn/ghim sản phẩm, Drive link, cập nhật giá/link, featured, checkbox publish, kiểm lỗi hoàn toàn từ mobile), docs/DEPLOYMENT.md (technical one-time setup, secrets, triggers, permissions, Pages, CI, troubleshooting), README bắt đầu nhanh. Dùng Mermaid sequence cho publish/sync. Không trùng tài liệu.

Final report gồm local URL, screenshots mobile/desktop, build/test/performance thực tế, paths XLSX/Apps Script/guides, completion tracker, live/mocks/local distinction, credentials còn thiếu, khác biệt spec và quyết định, cách local run, bước live còn lại. Giữ preview chạy nếu hỗ trợ. Không đánh dấu VERIFIED khi chưa test. Nếu blocker thật, hoàn thành phần độc lập, lưu checkpoint + lỗi/lệnh/phương án đã thử + hành động owner cần làm.
