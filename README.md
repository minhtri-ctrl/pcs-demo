# PCS Demo — Garena Purchasing System (ProcureOS)

Hệ thống quản lý mua hàng chạy trên **Google Apps Script** (web app + Google Sheets làm data layer).

## Cấu trúc

| File | Vai trò |
|------|---------|
| `MainMerged.js` | Backend chính: `doGet`/`doPost` (router theo `?action=`), config, helpers Sheets, email. |
| `Procureos_api_bridge.js` | Cầu nối UI ↔ backend: `procureListRequests`, `procureGetDashboardStats`, `include()`… |
| `Dashboard_Backend.js` | **Mới** — `procureDashboardData()`: tổng hợp KPI + chi tiêu theo team/tiến trình/hạng mục/tháng + top NCC. |
| `Dashboard.html` | **Mới** — trang Dashboard thống kê (route `?action=dashboard`). |
| `index.html` | Form tạo/sửa đơn hàng. |
| `client.html` / `Procureos_app_v5.html` | Dashboard người mua (SPA). |
| `RequesterForm.html` / `RequesterForm_Backend.js` | Form người yêu cầu. |
| `ProductCatalog_User.html` / `ProductCatalog_Bridge.js` | Danh mục sản phẩm. |
| `styles.html` | Design tokens & theme dùng chung. |
| `Sidebar.html`, `UploadImageDialog.html`, `UploadQuotation.html` | Dialog phụ trợ. |

## Routing

Web app phân nhánh trong `doGet(e)` theo tham số `?action=`:

- `?action=procureos` (mặc định) — app người mua
- `?action=catalog` — danh mục sản phẩm
- `?action=req` — form người yêu cầu
- `?action=dashboard` — **trang thống kê (mới)**

## Quy ước

- Hàm client gọi qua `google.script.run` luôn trả `{ success, data, message }`.
- Đọc/ghi Sheets qua helper `_getSheet_()`, `_headers_()`, `_findCol_()`; cột map linh hoạt qua `COL_HEADERS`.
- Frontend: vanilla JS + design tokens CSS (`--panel`, `--primary`…), theme Tối/Dịu/Sáng.

> ⚠️ File báo giá `.xlsx` (dữ liệu nhà cung cấp) được loại khỏi repo qua `.gitignore`.
