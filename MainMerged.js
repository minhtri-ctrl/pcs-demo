/************************************************************
 * MAINMERGED.GS — PHẦN 1: CONFIG & MENU + HELPERS CHUNG
 * (Hợp nhất Garena Purchasing System)
 ************************************************************/

/** ================= CONFIG CHUNG ================= **/
var CONFIG = {
  WEBAPP_BASE_URL: "https://script.google.com/a/macros/garena.vn/s/AKfycbxlSr75c7Kl19kES39lg7E800Dk78ACVDf2rpd0LkU8c8jjsJg5KWWdUb-wGe_a6qUw/exec",
  SHEET_DATA: "DATA",
  SHEET_HISTORY: "LỊCH SỬ GỬI ĐƠN",
  SHEET_BOT: "BOT",
  SHEET_HDNT: "HDNT",          // Sheet chứa cấu hình công nợ NCC
  DEFAULT_CONG_NO_DAYS: 14,    // Mặc định nếu HDNT không có cấu hình

  //⚠️ ĐỪNG gán số cột cố định ở đây nữa (COL_MA, COL_EMAIL, …)
  // Chúng sẽ được gắn “getter” động theo tiêu đề phía dưới.
  EMAIL_TITLE_WH: "THÔNG TIN NHẬP KHO",
  EMAIL_SUBJECT_WH: "[Garena Purchasing] Thông tin nhập kho $ma - $duan",
  EMAIL_CC_LIST: "minhtri@garena.vn,tuyenchinh.vo@garena.vn",
  PURCHASING_INBOX: "thumua@garena.vn",
  BOT_SENDER_EMAIL: "minhtri@garena.vn",
  EMAIL_TITLE_CONFIRM: "XÁC NHẬN ĐƠN HÀNG",
  EMAIL_TITLE_SURVEY: "KHẢO SÁT ĐÁNH GIÁ ĐƠN HÀNG",
  EMAIL_TITLE_HANDOVER: "BÀN GIAO ĐƠN HÀNG",
  EMAIL_SUBJECT_CONFIRM: "[Garena Purchasing] Xác nhận đơn hàng $ma - $duan",
  EMAIL_SUBJECT_SURVEY: "[Garena Purchasing] Đánh giá đơn hàng $ma - $duan",
  EMAIL_SUBJECT_HANDOVER: "[Garena Purchasing] Bàn giao đơn hàng $ma - $duan",
  HISTORY_HEADERS: ["Thời gian","Mã đơn hàng","Tên","Email","Tên dự án","Loại email","Trạng thái","Ghi chú"],
  DETAIL_HEADERS:    ["LOAI_HH","TEN_HANG","SO_LUONG","DON_GIA","VAT","TONG_TIEN"],
  DETAIL_HEADERS_BG: ["LOAI_HH","TEN_HANG","SO_LUONG","DON_GIA","VAT","TONG_TIEN","NCC","SO_PR"],
  DATE_TZ: "Asia/Ho_Chi_Minh",
};
const FROM_NAME = "Phòng Mua Hàng Garena VN";
CONFIG.EMAIL_MAX_WIDTH = CONFIG.EMAIL_MAX_WIDTH || 1100;
const PUR_BACKEND = {
  // ID của spreadsheet "DATA Purchasing Garena 27.10" — khớp với file đang chạy script này
  SPREADSHEET_ID: "1Nr5JVquC87Lh4IlPnvSJbbGmvPbntG0YlFnh77VZl6o",
  SHEET_NAME: 'DATA',
  // DRIVE_FOLDER_ID để trống → tự lưu hợp đồng vào folder chứa spreadsheet hiện tại
  // (tránh lỗi quyền khi folder này thuộc spreadsheet khác)
  DRIVE_FOLDER_ID: "1Aq4e5NnC1RFioIwoOeQJ8019MmBMNpHC",
  ALLOWED_DOMAIN: 'garena.vn',
  DATE_TZ: 'Asia/Ho_Chi_Minh',
  DATE_DISPLAY: 'dd/MM/yyyy',
  PAGE_SIZE_DEFAULT: 20
};
/** ======= CHUẨN HOÁ HEADER & CỘT ĐỘNG ======= **/

// Danh mục khoá cột → danh sách tiêu đề có thể gặp (không phân biệt hoa/thường; có thể bổ sung)
const COL_HEADERS = {
  COL_MA:          ["MA_DH","MÃ ĐƠN HÀNG","MA DON HANG","MA","MÃ"],
  COL_EMAIL:       ["EMAIL","MAIL"],
  COL_TEN_NGUOI_NHAN:[
    "TÊN NGƯỜI NHẬN","TEN NGUOI NHAN","TEN","TÊN","NGUOI NHAN"
  ],
  COL_TEN_DU_AN:   ["TEN_DU_AN","TÊN DỰ ÁN","TEN DU AN","DU AN","DỰ ÁN"],
  COL_SO_PR:       ["SO_PR","SỐ PR","SO PR","PR"],
  COL_NGAY_NHAN:      ["NGAY_NHAN","NGÀY NHẬN","NGAY GIAO HANG","NGÀY GIAO HÀNG"],
  COL_NGAY_THUC_NHAN: ["NGAY_THUC_NHAN","NGÀY NHẬN THỰC TẾ","NGAY NHAN THUC TE"],

  COL_NCC: [
    "NCC","NHÀ CUNG CẤP","NHA CUNG CAP","SUPPLIER","VENDOR"
  ],

  // Bạn dùng LOAI_HH thay HANG_MUC → map linh hoạt 2 chiều
  COL_HANG_MUC:    ["LOAI_HH","HANG MUC","HẠNG MỤC","LOAI HH","LOẠI HH"],

  COL_SL:          ["SO_LUONG","SỐ LƯỢNG","SL","QTY","QUANTITY"],
  COL_DON_GIA:     ["DON_GIA","ĐƠN GIÁ","UNIT PRICE","GIA","GIÁ"],
  COL_VAT:         ["VAT","THUẾ SUẤT","THUE SUAT","TAX","VAT (%)"],
  COL_TONG_TIEN:   ["TONG_TIEN","TỔNG TIỀN","TỔNG CỘNG","TONG CONG"],

  // TIẾN TRÌNH vẫn giữ để dùng nơi khác (nếu cần)
  COL_TIEN_TRINH: [
    "TIEN_TRINH","TIẾN TRÌNH","TIEN TRINH",
    "TRANG_THAI","TRẠNG THÁI","TRANG THAI","STATUS"
  ],

  // ✅ Cột NHẬP KHO: dùng để check điều kiện gửi nhắc xuất kho
  COL_NHAP_KHO: [
    "NHAP_KHO","NHẬP KHO","NHAP KHO","TRANG_THAI_NHAP_KHO"
  ],
  COL_NGAY_BAN_GIAO: [
    "NGAY_BAN_GIAO","NGÀY BÀN GIAO","NGAY BAN GIAO"
  ],

  // ✅ Cột ghi log nhắc xuất kho & số lần nhắc
  COL_NHAC_XUAT_KHO: [
    "NHAC_XUAT_KHO","NHẮC XUẤT KHO","NHAC XUAT KHO"
  ],
  COL_SO_LAN_NHAC: [
    "SO_LAN_NHAC","SỐ LẦN NHẮC","SO LAN NHAC"
  ],

  // Nếu bạn có dùng ở nơi khác, khai thêm ở đây để auto-map:
  COL_NGAY_NHAN:      ["NGAY_NHAN","NGÀY NHẬN"],
  COL_NGAY_THUC_NHAN: ["NGAY_THUC_NHAN"],
  COL_TEAM:           ["TEAM"],
  COL_DAI_DIEN_CTY_KY:   ["DAI_DIEN_CTY_KY","ĐẠI DIỆN CTY KÝ","DAI DIEN CTY KY"],
  COL_CHUC_VU_DAI_DIEN_CTY: ["CHUC_VU_DAI_DIEN_CTY","CHỨC VỤ ĐẠI DIỆN CTY","CHUC VU DAI DIEN CTY"],
  COL_MA_HANG:        ["MA_HANG","MÃ HÀNG"],
  COL_TEN_HANG:    ["TEN_HANG","TÊN HÀNG","TEN HANG","PRODUCT_NAME","ITEM_NAME"],
  COL_MO_TA_NGAN:  ["MO_TA_NGAN","MÔ TẢ NGẮN","MO TA NGAN","MO_TA","MÔ TẢ","DESCRIPTION"],
  COL_IMAGE_URL:   ["IMAGE_URL","HINH_ANH","HÌNH ẢNH","LINK_ANH","IMAGE","IMG_URL"],
  COL_DRIVE_FILE_ID:["DRIVE_FILE_ID","FILE_ID","IMAGE_FILE_ID","DRIVE ID"],
  COL_GHI_CHU:     ["GHI_CHU","GHI CHU","NOTE","NOTES","REMARK"],
};

// Dùng lại helpers bạn đã có
function _headers_(sh) {
  const lastCol = sh.getLastColumn();
  return lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim()) : [];
}
function _findCol_(headers, variants) {
  if (!headers || !headers.length) return null;
  const lowers = headers.map(h => h.toLowerCase());
  for (const name of variants) {
    const idx = lowers.indexOf(String(name).toLowerCase());
    if (idx >= 0) return idx + 1; // 1-based
  }
  return null;
}
function _getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name);
  if (!sh) throw new Error("Không thấy sheet: " + name);
  return sh;
}
function ensureNgayBanGiaoCol_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);

  let col = _findCol_(headers, [
    "NGAY_BAN_GIAO",
    "NGÀY BÀN GIAO",
    "NGAY BAN GIAO"
  ]);

  if (col) return col;

  col = sh.getLastColumn() + 1;
  sh.getRange(1, col).setValue("NGAY_BAN_GIAO");
  return col;
}

function markDaBanGiaoByMa_(ma, dateValue) {
  try {
    const maStr = String(ma || "").trim();
    if (!maStr) return { success: false, message: "Thiếu mã đơn hàng." };

    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const lastRow = sh.getLastRow();
    if (lastRow < 2) return { success: false, message: "Sheet DATA chưa có dữ liệu." };

    const colMa = CONFIG.COL_MA;
    const colNhapKho = CONFIG.COL_NHAP_KHO;
    const colNgayBanGiao = ensureNgayBanGiaoCol_();

    const maxCol = Math.max(colMa, colNhapKho, colNgayBanGiao);
    const range = sh.getRange(2, 1, lastRow - 1, maxCol);
    const values = range.getValues();

    const when = (dateValue instanceof Date) ? dateValue : new Date();
    let hit = 0;

    for (let i = 0; i < values.length; i++) {
      if (String(values[i][colMa - 1] || "").trim() === maStr) {
        values[i][colNhapKho - 1] = "Đã bàn giao";
        values[i][colNgayBanGiao - 1] = when;
        hit++;
      }
    }

    if (!hit) {
      return { success: false, message: "Không tìm thấy dòng nào theo mã đơn " + maStr };
    }

    range.setValues(values);

    try {
      if (typeof clearTrackingCache_ === "function") {
        clearTrackingCache_(maStr);
      }
    } catch (_) {}

    return {
      success: true,
      message: "Đã ghi nhận bàn giao cho " + hit + " dòng.",
      data: {
        maDh: maStr,
        updatedRows: hit,
        nhapKho: "Đã bàn giao",
        ngayBanGiao: when
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
// Gắn getter động lên CONFIG.COL_* để MỌI CODE CŨ vẫn hoạt động
(function bindConfigDynamicCols_(){
  if (typeof CONFIG !== 'object') return;

  Object.keys(COL_HEADERS).forEach((prop) => {
    // Tránh ghi đè nếu đã có getter
    const desc = Object.getOwnPropertyDescriptor(CONFIG, prop);
    if (desc && (desc.get || desc.set)) return;

    // Xoá giá trị số cũ (nếu còn) để tạo getter
    try { delete CONFIG[prop]; } catch(_) {}

    Object.defineProperty(CONFIG, prop, {
      configurable: true,
      enumerable: true,
      get: function(){
        // Tính mỗi lần gọi để luôn theo tiêu đề hiện tại (an toàn khi bạn vừa chèn/đổi cột)
        const sh = _getSheet_(CONFIG.SHEET_DATA);
        const headers = _headers_(sh);
        const col = _findCol_(headers, COL_HEADERS[prop]);
        if (!col) {
          throw new Error('Thiếu cột "'+ prop +'" — không tìm thấy bất kỳ tiêu đề trong: ' + COL_HEADERS[prop].join(' | '));
        }
        return col; // 1-based
      }
    });
  });
})();


/** ========= RATING (đa tiêu chí) ========= **/
const SHEET_RATING = "Điểm đánh giá";
const RATING_HEADERS = [
  "Thời gian","Mã đơn hàng","Email","Tên dự án",
  "Chất lượng","Giá cả","Giao hàng","Nhân sự hỗ trợ",
  "Trung bình","Nhận xét"
];

function ensureRatingSheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_RATING);
  if (!sh){
    sh = ss.insertSheet(SHEET_RATING);
    sh.getRange(1,1,1,RATING_HEADERS.length).setValues([RATING_HEADERS]);
  } else {
    // đảm bảo hàng header đúng định dạng
    const cur = sh.getRange(1,1,1,RATING_HEADERS.length).getValues()[0].map(String);
    if (JSON.stringify(cur) !== JSON.stringify(RATING_HEADERS)) {
      sh.clear();
      sh.getRange(1,1,1,RATING_HEADERS.length).setValues([RATING_HEADERS]);
    }
  }
  return sh;
}
function __testDynamicCols(){
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const map = {
    COL_MA: CONFIG.COL_MA,
    COL_EMAIL: CONFIG.COL_EMAIL,
    COL_TEN_NGUOI_NHAN: CONFIG.COL_TEN_NGUOI_NHAN,
    COL_TEN_DU_AN: CONFIG.COL_TEN_DU_AN,
    COL_HANG_MUC: CONFIG.COL_HANG_MUC,
    COL_SL: CONFIG.COL_SL,
    COL_DON_GIA: CONFIG.COL_DON_GIA,
    COL_VAT: CONFIG.COL_VAT,
    COL_TONG_TIEN: CONFIG.COL_TONG_TIEN
  };
  Logger.log(JSON.stringify(map, null, 2));
}

/** ================= MENU onOpen ================= **/
// ═══════════════════════════════════════════════════════════════════
//  SETUP TẤT CẢ TRIGGER — Chạy 1 lần duy nhất sau khi chuyển sang
//  trang tính mới. Vào Apps Script Editor → chọn hàm này → ▶ Chạy
// ═══════════════════════════════════════════════════════════════════
function installAllTriggers() {
  var results = [];

  // ── BƯỚC 1: Xóa TOÀN BỘ trigger cũ của project này ─────────────
  var old = ScriptApp.getProjectTriggers();
  old.forEach(function(t) { ScriptApp.deleteTrigger(t); });
  results.push('✅ Đã xóa ' + old.length + ' trigger cũ');

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ssId = ss.getId();

  // ── BƯỚC 2: onEdit — autoFill DAI_DIEN_CTY_KY + các logic edit ──
  ScriptApp.newTrigger('onEdit')
    .forSpreadsheet(ssId).onEdit().create();
  results.push('✅ onEdit (autoFillDaiDienCty, tracking...)');

  // ── BƯỚC 3: onEditSeatalk_ — gửi thông báo Seatalk ──────────────
  ScriptApp.newTrigger('onEditSeatalk_')
    .forSpreadsheet(ssId).onEdit().create();
  results.push('✅ onEditSeatalk_ (Seatalk notifications)');

  // ── BƯỚC 4: onChange — bắt thêm hàng bằng import/copy ───────────
  ScriptApp.newTrigger('onChange')
    .forSpreadsheet(ssId).onChange().create();
  results.push('✅ onChange');

  // ── BƯỚC 5: onOpen — menu ProcureOS trên thanh công cụ ──────────
  ScriptApp.newTrigger('onOpen')
    .forSpreadsheet(ssId).onOpen().create();
  results.push('✅ onOpen (menu ProcureOS)');

  // ── BƯỚC 6: Cron mỗi 1 phút — xử lý hàng mới ───────────────────
  ScriptApp.newTrigger('processNewRowsCron')
    .timeBased().everyMinutes(1).create();
  results.push('✅ processNewRowsCron (1 phút/lần)');

  // ── BƯỚC 7: Cron nhắc lại Seatalk theo giờ ──────────────────────
  try {
    var repeatHrs = (typeof ST_REPEAT_EVERY_HRS !== 'undefined') ? ST_REPEAT_EVERY_HRS : 2;
    ScriptApp.newTrigger('resendPendingNoti_')
      .timeBased().everyHours(repeatHrs).create();
    results.push('✅ resendPendingNoti_ (mỗi ' + repeatHrs + ' giờ)');
  } catch(e) {
    results.push('⚠️ resendPendingNoti_: ' + e.message);
  }

  // ── BƯỚC 10: Cron autoFillPM mỗi giờ ───────────────────────────
  try {
    ScriptApp.newTrigger('autoFillPM')
      .timeBased().everyHours(1).create();
    results.push('✅ autoFillPM (1 giờ/lần)');
  } catch(e) {
    results.push('⚠️ autoFillPM: ' + e.message);
  }

  // ── Tổng kết ────────────────────────────────────────────────────
  var summary = 'installAllTriggers hoàn tất trên: ' + ss.getName() + ' (' + ssId + ')\n\n' + results.join('\n');
  Logger.log(summary);
  try { SpreadsheetApp.getUi().alert('🎉 Cài trigger xong!\n\n' + results.join('\n')); } catch(_) {}
  return results;
}

function onOpen(e) {
  try {
    const ui = SpreadsheetApp.getUi();
 
    // Menu 1: ProcureOS Web — KHÔNG THAY ĐỔI
    ui.createMenu('🌐 ProcureOS Web')
      .addItem('🚀 Mở ProcureOS toàn màn hình', 'openProcureOSWebApp')
      .addToUi();
 
    // Menu 2: ✅ MỚI — Product Catalog
    ui.createMenu('📦 Danh mục sản phẩm')
      .addItem('🔗 Mở Product Catalog (tab mới)', 'openCatalogWebApp')
      .addItem('📋 Copy link Catalog', 'copyCatalogUrl')
      .addToUi();
 
    // Menu 3: Purchasing System — KHÔNG THAY ĐỔI
    ui.createMenu('⚙ Purchasing System')
      .addItem('🏗️ Nhập quản lý đơn hàng', 'showOrderDashboard')
      .addItem('📬 Mail Center', 'showMailDashboard')
      .addSeparator()
      .addItem('🏷️ Tạo mã & chuyển kho (dòng chọn)', 'createItemCodeAndPush_FromMenu')
      .addItem('🤝 Đã bàn giao (dòng chọn)', 'markHandover_FromMenu')
      .addItem('📦 Gửi nhắc xuất kho (dòng chọn)', 'menu_GuiEmailNhacXuatKho_FromActiveRow')
      .addItem('🖼 Upload ảnh sản phẩm (dòng chọn)', 'showProductImageUploadDialog')
      .addItem('📄 Cập nhật báo giá (dòng chọn)', 'showQuotationUploadDialog')
      .addSeparator()
      .addItem('🤖 Diagnose SeaTalk Bot', 'diagnose_')
      .addItem('🔄 AutoFill PM ngay', 'autoFillPM')
      .addSeparator()
      .addItem('V4 - Khởi tạo tracking đơn đang chọn', 'test_seedTrackByActiveRow_')
      .addItem('V4 - Lấy link tracking đơn đang chọn', 'test_openTrackByActiveRow_')
      .addItem('V4 - Đồng bộ lại tracking đơn đang chọn', 'menu_syncTrackByActiveRow_')
      .addItem('V4 - Đồng bộ lại tracking toàn bộ DATA', 'menu_backfillTrackingStore_')
      .addSeparator()
      .addItem('📄 Tạo PO từ dòng chọn', 'generatePOFromActiveRow')
      .addToUi();

    // Menu 4: Kho hàng — Tiện ích sổ kho
    ui.createMenu('🗄️ Sổ Kho')
      .addItem('🖼️ Backfill ảnh HANG_TON (chạy 1 lần)', 'whBackfillHangTonImages')
      .addToUi();
 
  } catch (err) {
    Logger.log('onOpen skipped: ' + err.message);
  }
}
/**
 * Mở Product Catalog trong tab trình duyệt mới
 * Gắn vào menu: 📦 Danh mục sản phẩm → Mở Product Catalog
 */
function openCatalogWebApp() {
  const url = String(CONFIG.WEBAPP_BASE_URL || '').trim() + '?action=catalog';
 
  const html = HtmlService.createHtmlOutput(
    '<script>' +
    'window.open(' + JSON.stringify(url) + ', "_blank");' +
    'google.script.host.close();' +
    '</script>' +
    '<div style="font-family:Plus Jakarta Sans,Arial,sans-serif;padding:20px;text-align:center">' +
    '<p>🔗 Đang mở Danh mục sản phẩm...</p>' +
    '<p style="font-size:11px;color:#6b7280;margin-top:8px">Nếu không tự mở, ' +
    '<a href="' + url + '" target="_blank">click vào đây</a></p>' +
    '</div>'
  ).setWidth(320).setHeight(100);
 
  SpreadsheetApp.getUi().showModalDialog(html, '📦 Danh mục sản phẩm');
}
 
/**
 * Hiện URL Catalog trong popup để dễ copy/share
 * Gắn vào menu: 📦 Danh mục sản phẩm → Copy link Catalog
 */
function copyCatalogUrl() {
  const url = String(CONFIG.WEBAPP_BASE_URL || '').trim() + '?action=catalog';
 
  const html = HtmlService.createHtmlOutput(`
    <div style="font-family:Plus Jakarta Sans,Arial,sans-serif;padding:16px">
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#111">🔗 Link Product Catalog:</p>
      <input id="u" type="text" value="${url}" readonly
        style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;
               font-size:11.5px;font-family:monospace;color:#374151;box-sizing:border-box">
      <button onclick="var e=document.getElementById('u');e.select();document.execCommand('copy');this.textContent='✅ Đã copy!'"
        style="margin-top:8px;width:100%;padding:8px;background:#2563eb;color:#fff;
               border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600">
        📋 Copy link
      </button>
      <p style="margin:10px 0 0;font-size:11px;color:#6b7280;text-align:center">
        Gửi link này cho user để họ truy cập danh mục hàng hóa
      </p>
    </div>
  `).setWidth(420).setHeight(150);
 
  SpreadsheetApp.getUi().showModalDialog(html, '📦 Link Product Catalog');
}
/************************************************************
 * GÓI NÂNG KÍCH THƯỚC UI — Mail Centre & Garena Purchasing
 * Copy/paste nguyên khối này vào MainMerged.gs (sau onOpen)
 ************************************************************/

/* ========= 1) THÊM CẤU HÌNH KÍCH THƯỚC VÀ TỶ LỆ (OVERRIDE) ========= */
// Nếu trong CONFIG đã có UI_SIZES thì giữ nguyên giá trị cũ (không đè).
(function ensureUiSizesInConfig_(){
  if (typeof CONFIG !== 'object') return;
  if (!CONFIG.UI_SIZES) CONFIG.UI_SIZES = {};
  CONFIG.UI_SIZES.MAIL_CENTER = CONFIG.UI_SIZES.MAIL_CENTER || {
    width:  1280,   // 👈 chỉnh ở đây: rộng cửa sổ Mail Centre (px)
    height: 840,    // 👈 chỉnh ở đây: cao cửa sổ Mail Centre (px)
    baseFont: 14,   // 👈 cỡ chữ cơ sở (px)
    tableFont: 13,  // 👈 cỡ chữ bảng (px)
    maxWidth: 1180  // 👈 max-width vùng nội dung (px)
  };
  CONFIG.UI_SIZES.PURCHASING_APP = CONFIG.UI_SIZES.PURCHASING_APP || {
    width:  1400,   // 👈 rộng cửa sổ Web App nhập liệu (px)
    height: 900,    // 👈 cao cửa sổ Web App nhập liệu (px)
    baseFont: 14.5, // 👈 cỡ chữ cơ sở (px)
    tableFont: 13.5,
    maxWidth: 1320
  };
})();

/* ========= 2) TIỆN ÍCH CHÈM CSS PHÓNG TO KHÔNG ĐỤNG GIAO DIỆN GỐC ========= */
function _injectSizeOverride_(html, opts){
  // An toàn: nếu không phải HTML chuẩn, trả về nguyên bản
  if (!html || !/<html[\s\S]*?>/i.test(html)) return html || "";

  var baseFont = opts && opts.baseFont ? String(opts.baseFont) : "14";
  var tableFont= opts && opts.tableFont? String(opts.tableFont): "13";
  var maxWidth = opts && opts.maxWidth ? String(opts.maxWidth) : "1200";

  var overrideCSS = `
  <style>
    html, body { font-size: ${baseFont}px !important; }
    /* Giữ nguyên layout gốc, chỉ “nới” vùng xem */
    .container, .app-container, .wrapper, .content, .main, .page {
      max-width: ${maxWidth}px !important;
      width: 100% !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }
    table, .table, .data-table { font-size: ${tableFont}px !important; }
    /* Nút/ô form lớn hơn nhẹ */
    input, select, textarea, button { font-size: ${baseFont}px !important; }
  </style>`;

  // Chèn ngay sau thẻ <head> nếu có, nếu không thì nhét vào sau <body>
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, function(m){ return m + overrideCSS; });
  }
  return html.replace(/<body[^>]*>/i, function(m){ return m + overrideCSS; });
}

/* ========= 3) HÀM LẤY NỘI DUNG HTML AN TOÀN (đỡ văng lỗi) ========= */
function _safeGetFile_(name){
  try { return HtmlService.createHtmlOutputFromFile(name).getContent(); }
  catch(e){ return ""; }
}

/* ========= 4) MAIL CENTRE — render ở cửa sổ lớn (modeless) ========= */
// Thay thế hoàn toàn hàm showMailDashboard() cũ
function showMailDashboard() {
  var htmlStr = "";
  // Ưu tiên lấy template đã nhúng (nếu bạn có TPL_UI_MAIL)
  try { if (typeof TPL_UI_MAIL === 'string' && TPL_UI_MAIL) htmlStr = TPL_UI_MAIL; } catch(_){}

  // Nếu chưa có, lấy từ file "web UI" (hoặc "web UI - Copy")
  if (!htmlStr) {
    htmlStr = _safeGetFile_('web UI') || _safeGetFile_('web UI - Copy');
  }

  // Fallback hiển thị tối thiểu (không crash)
  if (!htmlStr) {
    htmlStr = '<div style="font-family:Inter,Arial,sans-serif;padding:20px">'
            + 'Không tìm thấy giao diện Mail UI. '
            + 'Hãy thêm file <b>web UI.html</b> hoặc dán HTML vào hằng <b>TPL_UI_MAIL</b>.'
            + '</div>';
  }

  // Chèn CSS phóng to
  htmlStr = _injectSizeOverride_(htmlStr, CONFIG.UI_SIZES.MAIL_CENTER);

  // Mở modeless dialog cỡ lớn
  var ui = SpreadsheetApp.getUi();
  var html = HtmlService.createHtmlOutput(htmlStr)
    .setTitle("Mail Centre")
    .setWidth(CONFIG.UI_SIZES.MAIL_CENTER.width)
    .setHeight(CONFIG.UI_SIZES.MAIL_CENTER.height);
  ui.showModelessDialog(html, "Mail Center");
}

/* ========= 5) GARENA PURCHASING — mở cửa sổ lớn thay vì Sidebar ========= */
// Thay thế hoàn toàn showOrderDashboard() cũ
function showOrderDashboard() {
  // Xây HTML WebApp index: ưu tiên TPL_WEBAPP_INDEX; nếu thiếu thì build động
  var htmlStr = "";
  try { if (typeof TPL_WEBAPP_INDEX === 'string' && TPL_WEBAPP_INDEX) htmlStr = TPL_WEBAPP_INDEX; } catch(_){}

  if (!htmlStr) {
    // Build động từ 3 file: styles/index/client (nếu thiếu sẽ có cảnh báo trong trang)
    var styles = _safeGetFile_('styles');
    var body   = _safeGetFile_('index');
    var client = _safeGetFile_('client');
    if (!styles) styles = '/* Thiếu styles.html — thêm file để giao diện đúng như gốc */';
    if (!body)   body   = '<main style="font-family:sans-serif;padding:20px">'
                        + '<h3>Garena Purchasing System</h3>'
                        + '<p>Thiếu file <b>index.html</b>. Hãy thêm file hoặc nhúng HTML vào hằng <b>TPL_WEBAPP_INDEX</b>.</p>'
                        + '</main>';
    if (!client) client = 'console.warn("Thiếu client.html — vài chức năng có thể không hoạt động.");';
    htmlStr = [
      '<!DOCTYPE html><html lang="vi" data-theme="dark"><head><meta charset="UTF-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1.0">',
      '<title>Garena Purchasing System</title>',
      '<style>', styles, '</style></head><body>', body,
      '<script>', client, '</script></body></html>'
    ].join('');
  }

  // Chèn CSS phóng to
  htmlStr = _injectSizeOverride_(htmlStr, CONFIG.UI_SIZES.PURCHASING_APP);

  // Mở ở modeless dialog lớn (thay vì Sidebar chật 300px)
  var html = HtmlService.createHtmlOutput(htmlStr)
    .setTitle("Garena Purchasing System")
    .setWidth(CONFIG.UI_SIZES.PURCHASING_APP.width)
    .setHeight(CONFIG.UI_SIZES.PURCHASING_APP.height);
  SpreadsheetApp.getUi().showModelessDialog(html, "Garena Purchasing System");
}

/* ========= 6) GỢI Ý: cập nhật menu để dùng bản lớn ========= */
// Trong onOpen(), đảm bảo trỏ tới 2 hàm trên:
//   .addItem("📬 Gửi mail xác nhận / đánh giá", "showMailDashboard")
//   .addItem("🏗️ Quản lý đơn hàng (Web UI)", "showOrderDashboard")

/** ================= UI LAUNCHERS (WRAPPERS) ================= **/
/* Giữ nguyên tên public, nhưng trỏ về bản mở rộng đã định nghĩa phía trên */

function showKhoSidebar(){       // sidebar giữ nguyên
  const html = HtmlService.createHtmlOutput(TPL_UI_KHO).setTitle('Mã hàng & Nhập kho').setWidth(800);
  SpreadsheetApp.getUi().showSidebar(html);
}


/** ================= HELPERS CHUNG ================= **/
function _getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name);
  if (!sh) throw new Error("Không thấy sheet: " + name);
  return sh;
}
function resolveRecipientName_(ma, email){
  email = String(email||"").trim().toLowerCase();
  ma = String(ma||"").trim();
  // 1) Ưu tiên tìm trên sheet DATA
  try{
    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const headers = _headers_(sh);
    const cMa    = CONFIG.COL_MA || _findCol_(headers, ['mã đơn hàng','ma don hang','ma','mã']);
    const cEmail = CONFIG.COL_EMAIL || _findCol_(headers, ['email']);
    const cTen   = CONFIG.COL_TEN_NGUOI_NHAN || _findCol_(headers, ['tên','ten','tên người nhận','ten nguoi nhan','nguoi nhan']);
    if (cMa && cEmail && cTen){
      const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
      const rows = lastRow>1 ? sh.getRange(2,1,lastRow-1,lastCol).getValues() : [];
      // a) khớp theo MÃ trước
      if (ma){
        const r = rows.find(r => String(r[cMa-1]).trim() === ma);
        if (r && r[cTen-1]) return String(r[cTen-1]).trim();
      }
      // b) fallback khớp theo Email
      if (email){
        const r = rows.find(r => String(r[cEmail-1]).trim().toLowerCase() === email);
        if (r && r[cTen-1]) return String(r[cTen-1]).trim();
      }
    }
  }catch(_){}
  // 2) Fallback: tìm trên sheet LỊCH SỬ GỬI ĐƠN bản ghi có Tên gần nhất
  try{
    const sh = _getSheet_(CONFIG.SHEET_HISTORY);
    const vals = sh.getDataRange().getValues(); // [time, ma, ten, email, ...]
    for (let i = vals.length-1; i >= 1; i--){
      const r = vals[i];
      const okMa = ma && String(r[1]).trim() === ma;
      const okEmail = email && String(r[3]).trim().toLowerCase() === email;
      if ((okMa || okEmail) && String(r[2]||"").trim()){
        return String(r[2]).trim();
      }
    }
  }catch(_){}
  return "";
}
function _headers_(sh) {
  const lastCol = sh.getLastColumn();
  return lastCol > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim()) : [];
}
function _findCol_(headers, keywords) {
  if (!headers.length) return null;
  const lowers = headers.map(h => h.toLowerCase());
  for (let k of keywords) {
    const idx = lowers.indexOf(k.toLowerCase());
    if (idx >= 0) return idx + 1;
  }
  return null;
}
function formatEmailSubject(tpl, ma, duan){
  return String(tpl||"").replace("$ma", ma||"").replace("$duan", duan||"");
}
function log_(obj) {
  try {
    const ss = SpreadsheetApp.getActive();
    let sh = ss.getSheetByName("LOG"); if (!sh) sh = ss.insertSheet("LOG");
    sh.appendRow([new Date(), obj.event||"", obj.row||"", obj.note||"", obj.email||"", obj.result||"", obj.error||""]);
  } catch(_) {}
}
/** Subject “khóa luồng” chỉ dựa vào MÃ ĐƠN để không vỡ thread khi đổi tên dự án */
function buildThreadKeySubject_(ma) {
  return `[Garena Purchasing] Cập nhật đơn hàng ${ma}`;
}

/** Tìm thread theo 3 bước: subject đầy đủ → subject khóa (MÃ) + to: → subject khóa + from:me */
function findThreadForOrder_(ma, subjectFull, recipientEmail) {
  const queries = [];

  // 1) Subject đầy đủ + người nhận (chuẩn nhất)
  if (subjectFull) {
    queries.push(
      `to:"${String(recipientEmail).replace(/"/g,'\\"')}" ` +
      `subject:"${String(subjectFull).replace(/"/g,'\\"')}"`
    );
  }

  // 2) Subject khóa theo MÃ + người nhận (khi tên dự án bị đổi)
  const lockSubject = buildThreadKeySubject_(ma);
  queries.push(
    `to:"${String(recipientEmail).replace(/"/g,'\\"')}" ` +
    `subject:"${lockSubject.replace(/"/g,'\\"')}"`
  );

  // 3) Subject khóa theo MÃ + from:me (tìm trong thư đã gửi)
  queries.push(
    `from:me subject:"${lockSubject.replace(/"/g,'\\"')}"`
  );

  for (const q of queries) {
    const threads = GmailApp.search(q, 0, 1);
    if (threads && threads.length) return threads[0];
  }
  return null;
}

// === PATCH BEGIN =========================================================
// 1) LAZY LOAD TEMPLATE (an toàn khi thiếu file HTML)
function _getTplUiMail_(){
  return _safeGetFile_('web UI') || _safeGetFile_('web UI - Copy') || '';
}
function _getTplUiKho_(){
  return _safeGetFile_('Sidebar') || '';
}
function _getTplWebappIndex_(){
  const styles = _safeGetFile_('styles') || '/* Thiếu styles.html */';
  const body   = _safeGetFile_('index')  || '<main style="padding:20px;font-family:sans-serif">Thiếu <b>index.html</b></main>';
  const client = _safeGetFile_('client') || 'console.warn("Thiếu client.html");';
  return [
    '<!DOCTYPE html><html lang="vi" data-theme="dark"><head><meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1.0">',
    '<title>Garena Purchasing System</title>',
    '<style>', styles, '</style></head><body>', body,
    '<script>', client, '</script></body></html>'
  ].join('');
}

// 3) BÀN GIAO — ĐỒNG BỘ STYLE VỚI CONFIRM (EMAIL & WEB)
// BẢNG HÀNG HOÁ CHO EMAIL NHẮC XUẤT KHO
// Gửi các cột: STT, TEN_HANG, MA_HANG, SO_LUONG, DON_GIA, VAT, TONG_TIEN
function buildOrderTableHTML_WH_(maDon){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return "";
  const all = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  if (all.length < 2) return "";

  const H = getHeaderMap_(sh);
  const idxMa0 = CONFIG.COL_MA - 1; // MA_DH (key đơn)

  // Các cột dữ liệu thật trên sheet
  const dataHeaders = ["TEN_HANG","MA_HANG","SO_LUONG","DON_GIA","VAT","TONG_TIEN"];
  const idxCols = dataHeaders.map(h => {
    const c = H[_normHeader_(h)];
    if (!c) throw new Error('Thiếu header: "' + h + '" trong DATA (dùng cho Nhắc xuất kho)');
    return c - 1; // 0-based
  });

  // dùng để tính lại tổng tiền nếu cần
  const iSL  = (H["số lượng"] || H["so luong"] || H["sl"] || 0) - 1;
  const iDG  = (H["đơn giá"]  || H["don gia"]  || H["unit price"] || 0) - 1;
  const iVAT = (H["thuế suất"]|| H["thue suat"]|| H["vat"] || 0) - 1;
  const iTong = dataHeaders.map(_normHeader_).indexOf("tổng tiền");

  // cột MA_HANG để check chỉ lấy dòng có mã hàng
  const idxMaHangData = idxCols[dataHeaders.indexOf("MA_HANG")];

  const rows = [];
  for (let r = 1; r < all.length; r++) {
    const rowBase = all[r];
    // Đúng mã đơn?
    if (String(rowBase[idxMa0]).trim() === String(maDon).trim()) {
      const maHangVal = rowBase[idxMaHangData];
      // Chỉ lấy những dòng có MA_HANG
      if (maHangVal != null && String(maHangVal).trim() !== "") {
        rows.push({ baseIndex: r, display: idxCols.map(ci => rowBase[ci]) });
      }
    }
  }
  if (!rows.length) return "";

  const maxW = CONFIG.EMAIL_MAX_WIDTH || 1100;
  const displayHeaders = ["STT"].concat(dataHeaders);

  let html = `<table role="grid" cellpadding="0" cellspacing="0"
       style="width:100%;max-width:${maxW}px;margin:auto;border-collapse:collapse;
              font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">`;

  // THEAD
  html += `<thead><tr>${
    displayHeaders.map(h => {
      const w = _colWidthFor_(h);
      const alignRightHeader = _isNumericCol_(h);
      return `<th style="padding:10px 12px;border-bottom:1px solid #e5e7eb;background:#fafafa;
                       font-weight:600;white-space:nowrap;width:${w};
                       text-align:${alignRightHeader ? "right" : "left"}">${_displayLabel_(h)}</th>`;
    }).join("")
  }</tr></thead><tbody>`;

  // TBODY
  rows.forEach((rowObj, rowIndex) => {
    const rowData = rowObj.display.slice(); // chỉ các cột dữ liệu

    // nếu đủ dữ liệu thì tính lại tổng tiền
    if (iTong >= 0 && iSL >= 0 && iDG >= 0 && iVAT >= 0) {
      const base = all[rowObj.baseIndex] || [];
      const sl  = Number(base[iSL]  || 0);
      const dg  = Number(base[iDG]  || 0);
      const vat = _normalizeVat_(base[iVAT]);
      const total = sl * dg * (1 + vat);
      if (isFinite(total)) {
        rowData[iTong] = Math.round(total).toLocaleString("vi-VN");
      }
    }

    html += `<tr style="background:#fff">`;
    displayHeaders.forEach((head, k) => {
      let content;
      if (k === 0) {
        // Cột STT
        content = (rowIndex + 1);
      } else {
        const dataIdx = k - 1;
        let cell = rowData[dataIdx];

        // format VAT %
        if (_normHeader_(head).includes("thuế") ||
            _normHeader_(head) === "vat" ||
            _normHeader_(head) === "vat (%)") {
          const num = _normalizeVat_(cell);
          cell = isFinite(num) ? Math.round(num * 100) + "%" : (cell ?? "");
        } else if (typeof cell === "number") {
          cell = cell.toLocaleString("vi-VN");
        }
        content = cell ?? "";
      }

      const alignRight = _isNumericCol_(head);
      html += `<td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;
                         text-align:${alignRight ? "right" : "left"}">${content}</td>`;
    });
    html += `</tr>`;
  });

  html += `</tbody></table>`;
  return html;
}


// --- (A) EMAIL: buildOrderTableHTML_BG_ (thay toàn bộ hàm) ---
function buildOrderTableHTML_BG_(maDon){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if(!sh) return "";

  const all = sh.getRange(1,1,sh.getLastRow(),sh.getLastColumn()).getValues();
  if(all.length < 2) return "";

  const H = getHeaderMap_(sh);
  const idxMa0 = CONFIG.COL_MA - 1;

  const headers = CONFIG.DETAIL_HEADERS_BG || [];
  const idxMap = headers.map(h => {
    const c = H[_normHeader_(h)];
    if(!c) throw new Error('Thiếu header: "' + h + '" trong DATA');
    return c - 1;
  });

  const idxMoTaNgan = H[_normHeader_("MO_TA_NGAN")] ? H[_normHeader_("MO_TA_NGAN")] - 1 : -1;
  const idxDaXoa = H[_normHeader_("DA_XOA")] ? H[_normHeader_("DA_XOA")] - 1 : -1;

  const iSL   = (H['số lượng'] || H['so luong'] || H['sl'] || 0) - 1;
  const iDG   = (H['đơn giá']  || H['don gia']  || H['unit price'] || 0) - 1;
  const iVAT  = (H['thuế suất']|| H['thue suat']|| H['vat'] || 0) - 1;
  const iTong = headers.map(_normHeader_).indexOf('tổng tiền');

  const rows = [];
  for (let r = 1; r < all.length; r++) {
    if (idxDaXoa >= 0 && String(all[r][idxDaXoa] || '').trim().toUpperCase() === 'TRUE') continue;
    if (String(all[r][idxMa0]).trim() === String(maDon).trim()) {
      rows.push({
        baseIndex: r,
        display: idxMap.map(ci => all[r][ci]),
        moTaNgan: idxMoTaNgan >= 0 ? all[r][idxMoTaNgan] : ""
      });
    }
  }
  if (!rows.length) return "";

  function _getWidthForHeader(header) {
    switch (_normHeader_(header)) {
      case 'loại hh':
      case 'loai_hh':
        return '160px';
      case 'tên hàng':
      case 'ten_hang':
        return '250px';
      case 'số lượng':
      case 'so_luong':
      case 'sl':
        return '90px';
      case 'đơn giá':
      case 'don_gia':
        return '120px';
      case 'thuế suất':
      case 'vat':
        return '80px';
      case 'tổng tiền':
      case 'tong_tien':
        return '130px';
      case 'ncc':
        return '260px';
      case 'so_pr':
      case 'số pr':
        return '150px';
      default:
        return 'auto';
    }
  }

  let html = `<table role="grid" cellpadding="0" cellspacing="0"
    style="width:100%;max-width:1200px;margin:auto;border-collapse:collapse;
           font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">`;

  html += `<thead><tr>${
    headers.map(h => {
      const label = _displayLabel_(h) === "TEN_HANG" ? "Tên mặt hàng" : _displayLabel_(h);
      const w = _getWidthForHeader(h);
      return `<th style="
        padding:12px 14px;
        background:#f5f7fa;
        border:1px solid #eef0f3;
        border-bottom-color:#e5e7eb;
        font-weight:600;
        text-align:${_isNumericCol_(h) ? "right" : "left"};
        width:${w};
        white-space:nowrap;
      ">${label}</th>`;
    }).join("")
  }</tr></thead><tbody>`;

  rows.forEach((rowObj) => {
    const rowData = rowObj.display.slice();

    if (iTong >= 0 && iSL >= 0 && iDG >= 0 && iVAT >= 0) {
      const base = all[rowObj.baseIndex] || [];
      const sl   = Number(base[iSL] || 0);
      const dg   = Number(base[iDG] || 0);
      const vat  = _normalizeVat_(base[iVAT]);
      const totalVal = sl * dg * (1 + vat);
      if (isFinite(totalVal)) {
        rowData[iTong] = Math.round(totalVal).toLocaleString("vi-VN");
      }
    }

    html += `<tr style="background:#fff;">`;

    headers.forEach((head, colIndex) => {
      const normHead = _normHeader_(head);
      let cell = rowData[colIndex];

      if (normHead === _normHeader_("TEN_HANG")) {
        const tenHang = cell || "";
        const moTa = rowObj.moTaNgan || "";
        cell = `
          <div style="line-height:1.45;">
            <div style="font-weight:700;color:#111827;">${escapeHtml_(tenHang)}</div>
            ${moTa ? `<div style="margin-top:3px;font-size:12px;color:#6b7280;">${escapeHtml_(moTa)}</div>` : ""}
          </div>
        `;
      } else {
        if (normHead === 'vat' || normHead.includes('thuế')) {
          const num = Number(cell);
          cell = (num <= 1 && num > 0) ? Math.round(num * 100) + "%" : (cell ?? "");
        } else if (typeof cell === "number") {
          cell = cell.toLocaleString("vi-VN");
        } else {
          cell = cell ?? "";
        }
      }

      html += `<td style="
        padding:12px 14px;
        border-bottom:1px dashed #e5e7eb;
        vertical-align:top;
        text-align:${_isNumericCol_(head) ? "right" : "left"};
        white-space:${_isNumericCol_(head) ? "nowrap" : "normal"};
      ">${cell}</td>`;
    });

    html += `</tr>`;
  });

  html += `</tbody></table>`;
  return html;
}

// --- (B) WEB: buildHandoverTableForWeb_ (thay toàn bộ hàm) ---
function buildHandoverTableForWeb_(ma) {
  try {
    const grouped = buildVendorGroupedCards_(ma, 'handover');
    if (grouped) return grouped;
  } catch (err) {
    Logger.log("buildHandoverTableForWeb_ grouped error: " + err);
  }

  try {
    return buildOrderTableHTML_BG_(ma) || "";
  } catch (err) {
    Logger.log("buildHandoverTableForWeb_ fallback error: " + err);
    return "";
  }
}
function buildSafeHandoverReplyHTML_(ma) {
  let html = "";

  try {
    html = buildVendorGroupedCards_(ma, 'handover') || "";
    if (html) return html;
  } catch (err) {
    Logger.log("buildSafeHandoverReplyHTML_ grouped error: " + err);
  }

  try {
    html = buildOrderTableHTML_BG_(ma) || "";
    if (html) return html;
  } catch (err) {
    Logger.log("buildSafeHandoverReplyHTML_ table fallback error: " + err);
  }

  return `
    <div style="
      margin:12px 0;
      padding:12px 14px;
      border:1px solid #fde68a;
      background:#fffbea;
      border-radius:10px;
      color:#92400e;
      font-size:13px;
      line-height:1.6;
    ">
      Không tải được bảng chi tiết bàn giao tại thời điểm phản hồi.
      Vui lòng kiểm tra lại dữ liệu trong sheet DATA.
    </div>
  `;
}
// Lưu threadId & root Message-ID theo MÃ + LOẠI vào sheet LỊCH SỬ GỬI ĐƠN
function _ensureThreadColsByType_(sh, type) {
  const headerVals = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(v=>String(v||''));
  const idxOf = name => {
    let i = headerVals.findIndex(h => h.trim().toUpperCase() === name.toUpperCase());
    if (i === -1) { headerVals.push(name); i = headerVals.length-1; sh.getRange(1, i+1).setValue(name); }
    return i+1;
  };
  const colThread = idxOf(`${type}_THREAD_ID`);
  const colRoot   = idxOf(`${type}_ROOT_MSG_ID`);
  return { colThread, colRoot };
}

function _getRowByMa_(sh, ma) {
  const last = sh.getLastRow();
  if (last < 2) return null;
  const data = sh.getRange(2,1,last-1,sh.getLastColumn()).getValues();
  for (let i=0;i<data.length;i++){
    if (String(data[i][1]||'').trim() === String(ma).trim()) return i+2;
  }
  return null;
}

function saveThreadByType_(ma, type, {threadId, rootMsgId}) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_HISTORY);
  if (!sh) return;
  const row = _getRowByMa_(sh, ma) || (sh.appendRow([new Date(), ma]), sh.getLastRow());
  const { colThread, colRoot } = _ensureThreadColsByType_(sh, type);
  if (threadId) sh.getRange(row, colThread).setValue(threadId);
  if (rootMsgId) sh.getRange(row, colRoot).setValue(rootMsgId);
}

function getThreadByType_(ma, type) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_HISTORY);
  if (!sh) return { threadId:null, rootMsgId:null };
  const row = _getRowByMa_(sh, ma);
  if (!row) return { threadId:null, rootMsgId:null };
  const { colThread, colRoot } = _ensureThreadColsByType_(sh, type);
  const vals = sh.getRange(row, 1, 1, Math.max(colThread,colRoot)).getValues()[0];
  return { threadId: String(vals[colThread-1]||'') || null, rootMsgId: String(vals[colRoot-1]||'') || null };
}
/************************************************************
 * QUOTATION FILE UPDATE BY SELECTED DATA ROW
 * - Cho phép upload lại báo giá sau khi đã tạo đơn
 * - Giữ nguyên flow folder: MA_DH / 01_Quotation
 * - Không thay đổi cấu trúc chính của hệ thống
 ************************************************************/

/**
 * Lấy fileId từ nhiều kiểu link Drive phổ biến
 */
function pur_extractDriveIdFromUrl_(url) {
  const s = String(url || "").trim();
  if (!s) return "";

  let m = s.match(/[-\w]{25,}/);
  if (!m) return "";

  return m[0] || "";
}

/**
 * Context dòng đang chọn cho báo giá
 */
function pur_getSelectedQuotationRowContext_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const rng = ss.getActiveRange();

  if (!rng) throw new Error("Hãy chọn 1 dòng trong sheet DATA.");
  if (sh.getName() !== ss.getActiveSheet().getName()) {
    throw new Error("Hãy chọn dòng trên sheet DATA trước khi cập nhật báo giá.");
  }

  const row = rng.getRow();
  if (row <= 1) throw new Error("Hãy chọn 1 dòng dữ liệu, không chọn header.");

  const H = pur_getHeaderMapAll_(sh);

  if (!H["MA_DH"]) throw new Error('Sheet DATA thiếu cột "MA_DH".');
  if (!H["FILE_BG"]) throw new Error('Sheet DATA thiếu cột "FILE_BG".');

  const maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
  if (!maDh) throw new Error("Dòng đang chọn chưa có MA_DH.");

  const tenHang = H["TEN_HANG"] ? String(sh.getRange(row, H["TEN_HANG"]).getValue() || "").trim() : "";
  const loaiHH = H["LOAI_HH"] ? String(sh.getRange(row, H["LOAI_HH"]).getValue() || "").trim() : "";
  const ncc = H["NCC"] ? String(sh.getRange(row, H["NCC"]).getValue() || "").trim() : "";
  const soPr = H["SO_PR"] ? String(sh.getRange(row, H["SO_PR"]).getValue() || "").trim() : "";
  const fileBg = String(sh.getRange(row, H["FILE_BG"]).getValue() || "").trim();

  return {
    sheetName: sh.getName(),
    row: row,
    maDh: maDh,
    tenHang: tenHang,
    loaiHH: loaiHH,
    ncc: ncc,
    soPr: soPr,
    fileBg: fileBg,
    driveFileId: pur_extractDriveIdFromUrl_(fileBg)
  };
}

function showQuotationUploadDialog() {
  try {
    const ctx = pur_getSelectedQuotationRowContext_();
    const tpl = HtmlService.createTemplateFromFile("UploadQuotationDialog");
    tpl.ctx = ctx;

    const html = tpl.evaluate()
      .setWidth(560)
      .setHeight(620)
      .setTitle("Cập nhật file báo giá");

    SpreadsheetApp.getUi().showModalDialog(html, "Cập nhật file báo giá");
  } catch (err) {
    SpreadsheetApp.getUi().alert("❌ " + err.message);
  }
}

/**
 * Upload / thay file báo giá mới cho dòng đang chọn
 * payload = { row, name, mimeType, base64, deleteOldDrive }
 */
function uploadQuotationForSelectedRow(payload) {
  try {
    if (!payload) throw new Error("Thiếu dữ liệu upload.");

    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const H = pur_getHeaderMapAll_(sh);

    if (!H["MA_DH"]) throw new Error('Sheet DATA thiếu cột "MA_DH".');
    if (!H["FILE_BG"]) throw new Error('Sheet DATA thiếu cột "FILE_BG".');

    let row = parseInt(payload.row, 10);
    if (!row || isNaN(row) || row <= 1) {
      const activeRow = SpreadsheetApp.getActiveSpreadsheet().getActiveRange()?.getRow() || 0;
      row = parseInt(activeRow, 10);
    }

    if (!row || isNaN(row) || row <= 1) {
      throw new Error("Row không hợp lệ. Hãy chọn lại đúng 1 dòng dữ liệu trong sheet DATA rồi mở lại hộp upload.");
    }

    const maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng đã chọn chưa có MA_DH.");

    const oldUrl = String(sh.getRange(row, H["FILE_BG"]).getValue() || "").trim();
    const oldFileId = pur_extractDriveIdFromUrl_(oldUrl);

    const pure = String(payload.base64 || "").includes(",")
      ? String(payload.base64).split(",").pop()
      : String(payload.base64 || "");

    if (!pure) throw new Error("Không có dữ liệu file báo giá.");

    const saved = pur_saveBase64FileToOrderFolder_({
      maDh: maDh,
      base64: pure,
      name: payload.name || ("BG_" + maDh),
      mime: payload.mimeType || "application/octet-stream",
      subfolderName: PUR_DRIVE_SUBFOLDERS.QUOTATION
    });

    sh.getRange(row, H["FILE_BG"]).setValue(saved.fileUrl);

    if (payload.deleteOldDrive === true && oldFileId && oldFileId !== saved.fileId) {
      try {
        DriveApp.getFileById(oldFileId).setTrashed(true);
      } catch (e) {
        Logger.log("Không thể trash file báo giá cũ: " + e.message);
      }
    }

    if (typeof clearTrackingCache_ === "function") {
      clearTrackingCache_(maDh);
    }

    return {
      success: true,
      message: "Đã upload / thay báo giá thành công.",
      data: {
        row: row,
        maDh: maDh,
        oldFileId: oldFileId,
        fileId: saved.fileId,
        fileUrl: saved.fileUrl,
        fileName: saved.fileName,
        folderName: saved.folderName
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Xóa link báo giá khỏi DATA; tùy chọn chuyển file cũ vào thùng rác
 * payload = { row, deleteDrive }
 */
function clearQuotationForSelectedRow(payload) {
  try {
    if (!payload) throw new Error("Thiếu dữ liệu.");

    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const H = pur_getHeaderMapAll_(sh);

    if (!H["MA_DH"]) throw new Error('Sheet DATA thiếu cột "MA_DH".');
    if (!H["FILE_BG"]) throw new Error('Sheet DATA thiếu cột "FILE_BG".');

    let row = parseInt(payload.row, 10);
    if (!row || isNaN(row) || row <= 1) {
      const activeRow = SpreadsheetApp.getActiveSpreadsheet().getActiveRange()?.getRow() || 0;
      row = parseInt(activeRow, 10);
    }

    if (!row || isNaN(row) || row <= 1) {
      throw new Error("Row không hợp lệ. Hãy chọn lại đúng 1 dòng dữ liệu trong sheet DATA rồi mở lại hộp upload.");
    }

    const maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng đã chọn chưa có MA_DH.");

    const oldUrl = String(sh.getRange(row, H["FILE_BG"]).getValue() || "").trim();
    const oldFileId = pur_extractDriveIdFromUrl_(oldUrl);

    sh.getRange(row, H["FILE_BG"]).clearContent();

    if (payload.deleteDrive === true && oldFileId) {
      try {
        DriveApp.getFileById(oldFileId).setTrashed(true);
      } catch (e) {
        Logger.log("Không thể trash file báo giá cũ: " + e.message);
      }
    }

    if (typeof clearTrackingCache_ === "function") {
      clearTrackingCache_(maDh);
    }

    return {
      success: true,
      message: payload.deleteDrive === true
        ? "Đã xóa link báo giá và chuyển file cũ vào thùng rác Drive."
        : "Đã xóa link báo giá khỏi DATA."
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/************************************************************
 * PRODUCT IMAGE UPLOAD BY SELECTED DATA ROW
 ************************************************************/

function pur_getHeaderMapAll_(sh) {
  const headers = _headers_(sh);
  const map = {};
  headers.forEach((h, i) => {
    map[String(h || "").trim().toUpperCase()] = i + 1;
  });
  return map;
}

function ensureDataImageHeaders_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh).map(h => String(h || "").trim().toUpperCase());

  const need = [];
  if (!headers.includes("IMAGE_URL")) need.push("IMAGE_URL");
  if (!headers.includes("DRIVE_FILE_ID")) need.push("DRIVE_FILE_ID");

  if (need.length) {
    sh.getRange(1, sh.getLastColumn() + 1, 1, need.length).setValues([need]);
  }
}

function pur_getExtFromNameOrMime_(name, mime) {
  const lowerName = String(name || "").toLowerCase();
  const lowerMime = String(mime || "").toLowerCase();

  if (lowerName.endsWith(".png") || lowerMime.indexOf("png") >= 0) return "png";
  if (lowerName.endsWith(".webp") || lowerMime.indexOf("webp") >= 0) return "webp";
  if (lowerName.endsWith(".gif") || lowerMime.indexOf("gif") >= 0) return "gif";
  if (lowerName.endsWith(".heic") || lowerMime.indexOf("heic") >= 0) return "heic";
  return "jpg";
}

function pur_getOrCreateSubfolder_(parentFolder, childName) {
  const it = parentFolder.getFoldersByName(childName);
  if (it.hasNext()) return it.next();
  return parentFolder.createFolder(childName);
}
/************************************************************
 * DRIVE FOLDER STRUCTURE HELPERS
 ************************************************************/
const PUR_DRIVE_SUBFOLDERS = {
  QUOTATION: "01_Quotation",
  PRODUCT_IMAGES: "02_Product_Images",
  DELIVERY_DOCS: "03_Delivery_Documents"
};

function pur_getRootFolder_() {
  // Ưu tiên DRIVE_FOLDER_ID nếu có và hợp lệ
  const fid = String((PUR_BACKEND && PUR_BACKEND.DRIVE_FOLDER_ID) || '').trim();
  if (fid) {
    try { return DriveApp.getFolderById(fid); } catch(e) {
      Logger.log('pur_getRootFolder_ DRIVE_FOLDER_ID invalid: ' + e.message);
    }
  }
  // Fallback: dùng folder chứa Spreadsheet hiện tại
  try {
    const ss = (typeof _ss === 'function') ? _ss() : SpreadsheetApp.getActiveSpreadsheet();
    const ssFile = DriveApp.getFileById(ss.getId());
    const parents = ssFile.getParents();
    if (parents.hasNext()) return parents.next();
  } catch(e) {
    Logger.log('pur_getRootFolder_ spreadsheet parent fallback: ' + e.message);
  }
  return DriveApp.getRootFolder();
}

function pur_getOrderFolder_(maDh) {
  maDh = String(maDh || "").trim();
  if (!maDh) throw new Error("Thiếu MA_DH để tạo thư mục đơn hàng.");
  return pur_getOrCreateSubfolder_(pur_getRootFolder_(), maDh);
}

function pur_getOrderSubfolder_(maDh, subfolderName) {
  return pur_getOrCreateSubfolder_(pur_getOrderFolder_(maDh), subfolderName);
}

function pur_saveBase64FileToOrderFolder_(opts) {
  opts = opts || {};

  const maDh = String(opts.maDh || "").trim();
  const base64 = String(opts.base64 || "");
  const name = String(opts.name || "upload.bin");
  const mime = String(opts.mime || "application/octet-stream");
  const subfolderName = String(opts.subfolderName || "").trim();

  if (!maDh) throw new Error("Thiếu MA_DH khi lưu file.");
  if (!base64) throw new Error("Thiếu dữ liệu file base64.");
  if (!subfolderName) throw new Error("Thiếu tên thư mục con để lưu file.");

  // Làm sạch base64: bỏ data URI prefix nếu có
  const pure = base64.includes(",") ? base64.split(",").pop().trim() : base64.trim();
  if (!pure || pure.length < 4) throw new Error("Dữ liệu file base64 không hợp lệ.");

  const folder = pur_getOrderSubfolder_(maDh, subfolderName);
  let blob;
  try {
    blob = Utilities.newBlob(Utilities.base64Decode(pure), mime, name);
  } catch(eBlob) {
    throw new Error("Không thể decode file: " + eBlob.message);
  }
  const file = folder.createFile(blob);

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    Logger.log("setSharing warning: " + e.message);
  }

  return {
    fileId: file.getId(),
    fileUrl: pur_toDriveUrl(file.getId()),
    fileName: file.getName(),
    folderName: subfolderName
  };
}
/**
 * Build preview URL ổn định từ fileId
 */
function pur_buildPublicImageUrl_(fileId) {
  fileId = String(fileId || "").trim();
  if (!fileId) return "";
  return "https://lh3.googleusercontent.com/d/" + fileId;
}

/**
 * Nếu IMAGE_URL cũ bị lỗi thì vẫn ưu tiên rebuild từ DRIVE_FILE_ID
 */
function pur_resolveImageUrl_(imageUrl, driveFileId) {
  const fid = String(driveFileId || "").trim();
  if (fid) return pur_buildPublicImageUrl_(fid);
  return String(imageUrl || "").trim();
}

function pur_getSelectedDataRowContext_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const rng = ss.getActiveRange();

  if (!rng) throw new Error("Hãy chọn 1 dòng trong sheet DATA.");
  if (sh.getName() !== ss.getActiveSheet().getName()) {
    throw new Error("Hãy chọn dòng trên sheet DATA trước khi upload ảnh.");
  }

  const row = rng.getRow();
  if (row <= 1) throw new Error("Hãy chọn 1 dòng dữ liệu, không chọn header.");

  ensureDataImageHeaders_();
  const H = pur_getHeaderMapAll_(sh);

  const maDhCol = H["MA_DH"];
  if (!maDhCol) throw new Error('Sheet DATA thiếu cột "MA_DH".');

  const maDh = String(sh.getRange(row, maDhCol).getValue() || "").trim();
  if (!maDh) throw new Error("Dòng đang chọn chưa có MÃ ĐƠN HÀNG (MA_DH).");

  const tenHang = H["TEN_HANG"] ? String(sh.getRange(row, H["TEN_HANG"]).getValue() || "").trim() : "";
  const loaiHH = H["LOAI_HH"] ? String(sh.getRange(row, H["LOAI_HH"]).getValue() || "").trim() : "";
  const moTaNgan = H["MO_TA_NGAN"] ? String(sh.getRange(row, H["MO_TA_NGAN"]).getValue() || "").trim() : "";
  const imageUrlRaw = H["IMAGE_URL"] ? String(sh.getRange(row, H["IMAGE_URL"]).getValue() || "").trim() : "";
  const driveFileId = H["DRIVE_FILE_ID"] ? String(sh.getRange(row, H["DRIVE_FILE_ID"]).getValue() || "").trim() : "";
  const imageUrl = driveFileId ? pur_buildPublicImageUrl_(driveFileId) : imageUrlRaw;

  const itemKey = (typeof v4_makeItemKey_ === "function")
    ? v4_makeItemKey_(maDh, row)
    : (maDh + "__" + row);

  return {
    sheetName: sh.getName(),
    row: row,
    maDh: maDh,
    itemKey: itemKey,
    tenHang: tenHang,
    loaiHH: loaiHH,
    moTaNgan: moTaNgan,
    imageUrl: imageUrl,
    driveFileId: driveFileId
  };
}

function showProductImageUploadDialog() {
  try {
    const ctx = pur_getSelectedDataRowContext_();
    const tpl = HtmlService.createTemplateFromFile("UploadImageDialog");
    tpl.ctx = ctx;

    const html = tpl.evaluate()
      .setWidth(560)
      .setHeight(620)
      .setTitle("Upload ảnh sản phẩm");

    SpreadsheetApp.getUi().showModalDialog(html, "Upload ảnh sản phẩm");
  } catch (err) {
    SpreadsheetApp.getUi().alert("❌ " + err.message);
  }
}

function uploadProductImageForSelectedRow(payload) {
  try {
    if (!payload) throw new Error("Thiếu dữ liệu upload.");

    const sh = _getSheet_(CONFIG.SHEET_DATA);
    ensureDataImageHeaders_();
    const H = pur_getHeaderMapAll_(sh);

    let row = parseInt(payload.row, 10);
    if (!row || isNaN(row) || row <= 1) {
      const activeRow = SpreadsheetApp.getActiveSpreadsheet().getActiveRange()?.getRow() || 0;
      row = parseInt(activeRow, 10);
    }

    if (!row || isNaN(row) || row <= 1) {
      throw new Error("Row không hợp lệ. Hãy chọn lại đúng 1 dòng dữ liệu trong sheet DATA rồi mở lại hộp upload.");
    }

    const maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng đã chọn chưa có MA_DH.");

    const itemKey = (typeof v4_makeItemKey_ === "function")
      ? v4_makeItemKey_(maDh, row)
      : (maDh + "__" + row);

    const imageFolder = pur_getOrderSubfolder_(maDh, PUR_DRIVE_SUBFOLDERS.PRODUCT_IMAGES);

    const pure = String(payload.base64 || "").includes(",")
      ? String(payload.base64).split(",").pop()
      : String(payload.base64 || "");

    if (!pure) throw new Error("Không có dữ liệu ảnh.");

    const ext = pur_getExtFromNameOrMime_(payload.name, payload.mimeType);
    const finalName = itemKey + "__main." + ext;

    const blob = Utilities.newBlob(
      Utilities.base64Decode(pure),
      payload.mimeType || "image/jpeg",
      finalName
    );

    const file = imageFolder.createFile(blob);
    const fileId = file.getId();

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.log("setSharing warning: " + e.message);
    }

    const imageUrl = pur_buildPublicImageUrl_(fileId);
    Logger.log("uploadProductImageForSelectedRow => " + imageUrl);

    if (H["IMAGE_URL"]) sh.getRange(row, H["IMAGE_URL"]).setValue(imageUrl);
    if (H["DRIVE_FILE_ID"]) sh.getRange(row, H["DRIVE_FILE_ID"]).setValue(fileId);

    if (typeof syncSelectedRowToItemProgress_ === "function") {
      syncSelectedRowToItemProgress_(row);
    }

    if (typeof clearTrackingCache_ === "function") {
      clearTrackingCache_(maDh);
    }

    return {
      success: true,
      message: "Đã upload ảnh thành công.",
      data: {
        row: row,
        maDh: maDh,
        itemKey: itemKey,
        fileId: fileId,
        imageUrl: imageUrl,
        fileUrl: pur_toDriveUrl(fileId),
        fileName: finalName
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function clearProductImageForSelectedRow(payload) {
  try {
    if (!payload) throw new Error("Thiếu dữ liệu.");

    let row = parseInt(payload.row, 10);
    if (!row || isNaN(row) || row <= 1) {
      const activeRow = SpreadsheetApp.getActiveSpreadsheet().getActiveRange()?.getRow() || 0;
      row = parseInt(activeRow, 10);
    }

    if (!row || isNaN(row) || row <= 1) {
      throw new Error("Row không hợp lệ. Hãy chọn lại đúng 1 dòng dữ liệu trong sheet DATA rồi mở lại hộp upload.");
    }

    const sh = _getSheet_(CONFIG.SHEET_DATA);
    ensureDataImageHeaders_();
    const H = pur_getHeaderMapAll_(sh);

    const maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng đã chọn chưa có MA_DH.");

    const oldFileId = H["DRIVE_FILE_ID"] ? String(sh.getRange(row, H["DRIVE_FILE_ID"]).getValue() || "").trim() : "";

    if (H["IMAGE_URL"]) sh.getRange(row, H["IMAGE_URL"]).clearContent();
    if (H["DRIVE_FILE_ID"]) sh.getRange(row, H["DRIVE_FILE_ID"]).clearContent();

    if (payload.deleteDrive === true && oldFileId) {
      try {
        DriveApp.getFileById(oldFileId).setTrashed(true);
      } catch (_) {}
    }

    if (typeof syncSelectedRowToItemProgress_ === "function") {
      syncSelectedRowToItemProgress_(row);
    }

    if (typeof clearTrackingCache_ === "function") {
      clearTrackingCache_(maDh);
    }

    return {
      success: true,
      message: payload.deleteDrive === true
        ? "Đã xóa liên kết ảnh và chuyển file cũ vào thùng rác Drive."
        : "Đã xóa liên kết ảnh khỏi DATA."
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
function syncSelectedRowToItemProgress_(row) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);
  const H = {};
  headers.forEach((h, i) => H[String(h || "").trim().toUpperCase()] = i + 1);

  if (!row || row <= 1) throw new Error("Row không hợp lệ để sync ITEM_PROGRESS.");

  const cMa        = CONFIG.COL_MA || H["MA_DH"];
  const cTienTrinh = CONFIG.COL_TIEN_TRINH || H["TIEN_TRINH"];
  const cLoaiHH    = CONFIG.COL_HANG_MUC || H["LOAI_HH"] || H["HANG_MUC"];
  const cTenHang   = H["TEN_HANG"];
  const cMoTaNgan  = H["MO_TA_NGAN"];
  const cNcc       = CONFIG.COL_NCC || H["NCC"];
  const cNgayNhan  = CONFIG.COL_NGAY_NHAN || H["NGAY_NHAN"];
  const cDonGia    = CONFIG.COL_DON_GIA || H["DON_GIA"];
  const cVat       = CONFIG.COL_VAT || H["VAT"];
  const cTongTien  = CONFIG.COL_TONG_TIEN || H["TONG_TIEN"];
  const cSoPr      = CONFIG.COL_SO_PR || H["SO_PR"];
  const cImageUrl  = H["IMAGE_URL"];
  const cDriveFile = H["DRIVE_FILE_ID"];
  const cNote      = H["GHI_CHU_MUA_HANG"] || H["NOTE"] || H["GHI_CHU"];

  const maDh = cMa ? String(sh.getRange(row, cMa).getValue() || "").trim() : "";
  if (!maDh) throw new Error("Dòng đang chọn chưa có MA_DH.");
    const cEmailHeader   = CONFIG.COL_EMAIL || H["EMAIL"];
  const cTenHeader     = CONFIG.COL_TEN_NGUOI_NHAN || H["TEN"];
  const cTenDuAnHeader = CONFIG.COL_TEN_DU_AN || H["TEN_DU_AN"];

  upsertTrackOrderHeader_({
    maDh: maDh,
    email: cEmailHeader ? String(sh.getRange(row, cEmailHeader).getValue() || "").trim() : "",
    ten: cTenHeader ? String(sh.getRange(row, cTenHeader).getValue() || "").trim() : "",
    tenDuAn: cTenDuAnHeader ? String(sh.getRange(row, cTenDuAnHeader).getValue() || "").trim() : ""
  });
  upsertItemProgress_({
    maDh: maDh,
    itemKey: v4_makeItemKey_(maDh, row),
    sttDong: row,
    tenHang: cTenHang ? String(sh.getRange(row, cTenHang).getValue() || "").trim() : "",
    moTaNgan: cMoTaNgan ? String(sh.getRange(row, cMoTaNgan).getValue() || "").trim() : "",
    loaiHH: cLoaiHH ? String(sh.getRange(row, cLoaiHH).getValue() || "").trim() : "",
    ncc: cNcc ? String(sh.getRange(row, cNcc).getValue() || "").trim() : "",
    status: cTienTrinh ? String(sh.getRange(row, cTienTrinh).getValue() || "").trim() : "",
    eta: cNgayNhan ? sh.getRange(row, cNgayNhan).getValue() : "",
    donGia: cDonGia ? sh.getRange(row, cDonGia).getValue() : "",
    vat: cVat ? sh.getRange(row, cVat).getValue() : "",
    tongTien: cTongTien ? sh.getRange(row, cTongTien).getValue() : "",
    soPr: cSoPr ? String(sh.getRange(row, cSoPr).getValue() || "").trim() : "",
    imageUrl: cImageUrl ? String(sh.getRange(row, cImageUrl).getValue() || "").trim() : "",
    driveFileId: cDriveFile ? String(sh.getRange(row, cDriveFile).getValue() || "").trim() : "",
    note: cNote ? String(sh.getRange(row, cNote).getValue() || "").trim() : ""
  });

  clearTrackingCache_(maDh);

  appendActivityLog_(
    "ITEM",
    v4_makeItemKey_(maDh, row),
    maDh,
    "SYNC_FROM_DATA_MANUAL",
    "",
    JSON.stringify({
      imageUrl: cImageUrl ? String(sh.getRange(row, cImageUrl).getValue() || "").trim() : "",
      driveFileId: cDriveFile ? String(sh.getRange(row, cDriveFile).getValue() || "").trim() : ""
    }),
    "Sync thủ công từ DATA sang ITEM_PROGRESS sau upload/xóa ảnh"
  );
}
/**
 * Chạy 1 lần để sửa lại toàn bộ IMAGE_URL cũ theo DRIVE_FILE_ID
 */
function fixAllProductImageUrls_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  ensureDataImageHeaders_();
  const H = pur_getHeaderMapAll_(sh);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return;

  for (let r = 2; r <= lastRow; r++) {
    const fileId = H["DRIVE_FILE_ID"] ? String(sh.getRange(r, H["DRIVE_FILE_ID"]).getValue() || "").trim() : "";
    if (!fileId) continue;

    const imageUrl = pur_buildPublicImageUrl_(fileId);
    if (H["IMAGE_URL"]) sh.getRange(r, H["IMAGE_URL"]).setValue(imageUrl);
  }
}
// === PATCH END =========================================================

/************************************************************
 * MAINMERGED.GS — PHẦN 2: MAILCENTER + API GỬI EMAIL
 ************************************************************/
/************************************************************
 * EMAILSCORE ENHANCEMENT — BỔ SUNG CHO PHẦN 2 (MAILCENTER)
 * - EMAIL CARD (fallback)
 * - CTA (Xác nhận / Từ chối / Đánh giá / Bàn giao)
 * - Bảng chi tiết từ DATA: buildOrderTableHTML_ / buildOrderTableHTML_BG_
 * - Gửi email TO người nhận trong DATA + reply cùng luồng theo MÃ ĐƠN
 * - Menu thao tác nhanh từ dòng đang chọn
 ************************************************************/

/* ================ HELPERS CHUNG ================ */
function _normHeader_(s){ return String(s||"").toLowerCase().replace(/\s+/g," ").trim(); }

function getHeaderMap_(sheet){
  const headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  const map={}; headers.forEach((h,i)=>map[_normHeader_(h)]=i+1); return map;
}
function makeURL_(params){
  const q = Object.keys(params).map(k=>encodeURIComponent(k)+"="+encodeURIComponent(params[k])).join("&");
  return CONFIG.WEBAPP_BASE_URL + "?" + q;
}
function ensureHistorySheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_HISTORY);
  if(!sh){ sh=ss.insertSheet(CONFIG.SHEET_HISTORY); sh.appendRow(CONFIG.HISTORY_HEADERS); }
  else{
    const cur = sh.getRange(1,1,1,CONFIG.HISTORY_HEADERS.length).getValues()[0].map(String);
    if (JSON.stringify(cur)!==JSON.stringify(CONFIG.HISTORY_HEADERS)){
      sh.clear();
      sh.getRange(1,1,1,CONFIG.HISTORY_HEADERS.length).setValues([CONFIG.HISTORY_HEADERS]);
    }
  }
  return sh;
}
function logSendHistory_(ma, nguoiNhanTen, email, tenDuAn, loaiEmail, trangThai, ghiChu){
  const sh = ensureHistorySheet_();
  sh.appendRow([
    new Date(),               // Thời gian
    ma || "",                 // Mã đơn hàng
    nguoiNhanTen || "",       // Tên
    email || "",              // Email
    tenDuAn || "",            // Tên dự án
    loaiEmail || "",          // Loại email
    trangThai || "ĐÃ GỬI",    // Trạng thái
    ghiChu || ""              // 👉 Ghi chú (comment)
  ]);
}

function logHistorySafe_(ma, nguoiNhanTen, email, tenDuAn, loaiEmail, trangThai, ghiChu){
  try { logSendHistory_(ma, nguoiNhanTen, email, tenDuAn, loaiEmail, trangThai, ghiChu); }
  catch (err) { Logger.log('logHistorySafe_ error: ' + err); }
}

// 1 subject duy nhất cho mọi tác vụ → ghim theo MÃ ĐƠN để cùng luồng
function mailThreadSubject_(ma, tenDuAn){
  return formatEmailSubject(CONFIG.EMAIL_SUBJECT_CONFIRM, ma, tenDuAn);
}
/* Email trong ô có thể nhiều địa chỉ → lấy địa chỉ hợp lệ đầu tiên */
function pickPrimaryEmail_(raw){
  const s = String(raw||"").trim();
  if (!s) return "";
  const parts = s.split(/[,;|\s]+/).map(x=>x.trim()).filter(Boolean);
  for (const p of parts){ if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p)) return p; }
  return parts[0] || "";
}
/* CC helpers (không đè nếu đã có ở phần khác) */
if (typeof getCcList_ !== 'function') {
  function getCcList_(){
    try { if (typeof CONFIG==='object' && CONFIG.EMAIL_CC_LIST) return String(CONFIG.EMAIL_CC_LIST); } catch(_){}
    return "";
  }
}
if (typeof buildCcAll_ !== 'function') {
  function buildCcAll_(){
    let cc = getCcList_();
    try { if (CONFIG && CONFIG.PURCHASING_INBOX) cc = [cc, CONFIG.PURCHASING_INBOX].filter(Boolean).join(","); } catch(_){ }
    return cc;
  }
}
function _displayLabel_(key){
  const k = String(key||"").toLowerCase().trim();
  const map = {
    "stt": "STT",
    "ma_hang": "Mã hàng",
    "loai_hh": "Loại HH",
    "hang_muc": "Loại HH",
    "so_luong": "Số lượng",
    "don_gia": "Đơn giá (VND)",
    "vat": "Thuế suất",
    "tong_tien": "Tổng cộng (đã VAT)",
    "ncc": "Nhà cung cấp",
    "file_bg": "File báo giá",
    "master_contract": "Hợp đồng khung",
    "so_pr": "Số PR",
    "tien_trinh": "Trạng thái",
    "han_tt": "Hạn thanh toán",
    "cong_no": "Tình trạng công nợ",
    "so_hop_dong": "Hợp đồng",
    "mo_ta_ngan" : "Mô tả ngắn",
    "ten_hang" : "Tên mặt hàng"
  };
  return map[k] || key;
}

// Ghi nhận đã gửi nhắc xuất kho vào DATA
function markNhacXuatKho_(maDon) {
  try {
    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const lastRow = sh.getLastRow();
    if (lastRow < 2) return;

    const colMa        = CONFIG.COL_MA;
    const colNhac      = CONFIG.COL_NHAC_XUAT_KHO;
    const colSoLan     = CONFIG.COL_SO_LAN_NHAC;

    const maxCol = Math.max(colMa, colNhac, colSoLan);
    const range  = sh.getRange(2, 1, lastRow - 1, maxCol);
    const values = range.getValues();

    const tz   = CONFIG.DATE_TZ || Session.getScriptTimeZone();
    const now  = Utilities.formatDate(new Date(), tz, "dd/MM/yyyy HH:mm");

    const maStr = String(maDon || "").trim();

    for (let r = 0; r < values.length; r++) {
      if (String(values[r][colMa - 1]).trim() === maStr) {
        values[r][colNhac - 1] = now;
        const cur = Number(values[r][colSoLan - 1] || 0);
        values[r][colSoLan - 1] = isNaN(cur) ? 1 : (cur + 1);
      }
    }

    range.setValues(values);
  } catch (err) {
    console.log("markNhacXuatKho_ skip: " + err);
  }
}
// GOM CC CỐ ĐỊNH + CC THÊM TỪ WEB UI (không lưu lại đâu cả)
function mergeCc_(extraCc) {
  // base từ CONFIG + inbox (hàm bạn đã có)
  var base = buildCcAll_ ? buildCcAll_() : (getCcList_ ? getCcList_() : "");

  // tách list thành mảng, loại trùng & rỗng
  function splitList(str) {
    if (!str) return [];
    return String(str)
      .split(/[,;|\s]+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s && /@/.test(s); });
  }

  var all = [].concat(splitList(base), splitList(extraCc || ""));
  var seen = {};
  var result = [];

  all.forEach(function (mail) {
    var key = mail.toLowerCase();
    if (!seen[key]) {
      seen[key] = true;
      result.push(mail);
    }
  });

  return result.join(","); // string CC cuối cùng
}

/* ================ EMAIL CARD (FALLBACK) ================ */
if (typeof buildEmailCard !== 'function') {
  var buildEmailCard = function (opts) {
    opts=opts||{}; var title=opts.title||"Notification", lead=opts.lead||"", innerHTML=opts.innerHTML||"";
    var THEME = {primary:"#004aad",accent:"#1a73e8",bg:"#f6f9fc",text:"#111827",muted:"#6b7280",border:"#e5e7eb"};
    var LOGO = "https://i.pinimg.com/originals/5b/93/4b/5b934b6173899b4c001ae6a4d3b11378.png";
    var maxW = CONFIG.EMAIL_MAX_WIDTH || 1100;
    return (
      '<div style="background:'+THEME.bg+';padding:24px 12px;">' +
      '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:'+maxW+'px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;color:'+THEME.text+';">'+
        '<tr><td style="text-align:center;padding-bottom:16px;">'+
          '<img src="'+LOGO+'" alt="Logo" style="height:36px;display:block;margin:0 auto;">'+
          '<div style="color:'+THEME.muted+';font-size:14px;margin-top:4px;">Purchasing Viet Nam</div>'+
        '</td></tr>'+
        '<tr><td style="background:#fff;border:1px solid '+THEME.border+';border-radius:12px;padding:28px;">'+
          '<h2 style="margin:0 0 6px 0;text-align:center;font-size:20px;color:'+THEME.text+'">'+title+'</h2>'+
          (lead?'<p style="margin:0 0 18px 0;text-align:center;color:'+THEME.muted+';font-size:14px">'+lead+'</p>':"")+
          '<div style="height:1px;background:'+THEME.border+';margin:12px 0 20px 0"></div>'+
          innerHTML+
          '<div style="height:1px;background:'+THEME.border+';margin:20px 0 0 0"></div>'+
          '<div style="text-align:center;color:'+THEME.muted+';font-size:12px;margin-top:12px">This is a system-generated email. You can reach us at tuyenchinh.vo@garena.vn or minhtri@garena.vn, on SeaTalk, or simply reply to this email.</div>'+
        '</td></tr></table></div>'
    );
  };
}

/* ================ CTA ================ */

function buildPrimaryActionButton_(label, url, tone) {
  const bg = tone === 'handover' ? '#2563eb' : '#2563eb';
  const shadow = '0 4px 12px rgba(37,99,235,.22)';

  return `
    <a href="${url}"
       style="
         display:inline-block;
         min-width:190px;
         text-align:center;
         background:${bg};
         color:#ffffff;
         text-decoration:none;
         padding:14px 24px;
         border-radius:12px;
         font-weight:700;
         font-size:14px;
         line-height:1.2;
         letter-spacing:.2px;
         box-shadow:${shadow};
         border:1px solid ${bg};
         box-sizing:border-box;
       ">
      ${label}
    </a>
  `;
}
function buildConfirmCTA_(ma, email, tenDuAn){
  const urlConfirm = makeURL_({action:"xacnhan", ma, email, tenDuAn: tenDuAn || ""});

  return `
    <div style="text-align:center;margin:0;">
      ${buildPrimaryActionButton_('XÁC NHẬN ĐƠN', urlConfirm, 'confirm')}
    </div>
  `;
}
function buildRejectCTA_(ma,email,tenDuAn){
  const url = makeURL_({action:"tuchoi",ma,email,tenDuAn:tenDuAn||""});
  return `
    <div style="text-align:center;margin:0;">
      <a href="${url}"
         style="
           display:inline-block;
           min-width:120px;
           text-align:center;
           background:#ffffff;
           color:#dc2626;
           text-decoration:none;
           padding:14px 18px;
           border-radius:12px;
           border:1px solid #fca5a5;
           font-weight:700;
           font-size:14px;
           line-height:1.2;
           box-sizing:border-box;
         ">
        TỪ CHỐI
      </a>
    </div>
  `;
}
function buildRatingCTA_(ma,email,tenDuAn){
  const btns=[1,2,3,4,5].map(n=>{
    const url = makeURL_({action:"danhgia",ma,diem:n,email,tenDuAn:tenDuAn||""});
    return `<a href="${url}" style="display:inline-block;margin:0 4px 8px 4px;padding:8px 12px;border:1px solid #e5e7eb;border-radius:8px;text-decoration:none;color:#111827;">${"⭐".repeat(n)} <span style="opacity:.7">${n}/5</span></a>`;
  }).join("");
  return `<div style="text-align:center;margin-top:8px;">${btns}</div>`;
}
function buildHandoverCTA_(ma, email, tenDuAn){
  const url = makeURL_({ action: "bangiao", ma, email, tenDuAn: tenDuAn || "" });

  return `
    <div style="text-align:center;margin:0;">
      ${buildPrimaryActionButton_('XÁC NHẬN BÀN GIAO', url, 'handover')}
    </div>
  `;
}

/* ===== Chuẩn hoá VAT & Link button ===== */
function _normalizeVat_(v){
  if (v === null || v === undefined || v === "") return 0;
  let s = (typeof v === "string") ? v.replace(",", ".").trim() : v;
  if (typeof s === "string" && s.endsWith("%")) s = s.slice(0,-1);
  const num = Number(s);
  if (!isFinite(num)) return 0;
  if (num > 1.0001) return num / 100; // 8 -> 0.08
  if (num < 0) return 0;
  return num; // 0.08
}
function renderCellAsLinkButton_(val){
  const s=String(val||"").trim(); if(!s) return "";
  if(/^https?:\/\//i.test(s)) return '<a href="'+s+'" target="_blank" style="display:inline-block;padding:6px 10px;border:1px solid #e5e7eb;border-radius:8px;text-decoration:none;font-size:13px;">Link</a>';
  return s;
}

/* ================ BẢNG CHI TIẾT TỪ DATA ================ */
// Map độ rộng CỘT — giống email
const COL_WIDTHS = {
  STT: '45px',
  LOAI_HH: '200px',
  MA_HANG: '140px',
  SO_LUONG: '80px',
  DON_GIA: '110px',
  VAT: '60px',
  TONG_TIEN: '120px',
  NCC: '250px',
  FILE_BG: '100px',
  MASTER_CONTRACT: '130px',
  SO_PR: '140px'
};
function _colWidthFor_(headerKey){
  const k = String(headerKey||'').toUpperCase();
  if(k === 'LOAI_HH') return 'auto';
  return COL_WIDTHS[k] || 'auto';
}
/* 1) Nhận diện cột số (để canh phải) — thay thế hàm _isNumericCol_ hiện tại */
function _isNumericCol_(label){
  // chuẩn hoá về chữ thường + bỏ dấu/ khoảng trắng
  const l = _normHeader_(_displayLabel_(label));
  // liệt kê các từ khoá số: số lượng, đơn giá, Đơn giá (VND), VAT/thuế, tổng tiền/tổng cộng, Tổng cộng (đã VAT)	
  return /(so luong|số lượng|don gia|đơn giá|gia|giá|vat|thu e|thuế|tong|tổng)/.test(l);
}

/* --- XÁC NHẬN: có 2 cột link --- */
function buildOrderTableHTML_(maDon){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if(!sh) return "";

  const all = sh.getRange(1,1,sh.getLastRow(),sh.getLastColumn()).getValues();
  if(all.length < 2) return "";

  const H = getHeaderMap_(sh);
  const idxMa0 = CONFIG.COL_MA - 1;

  const headers = CONFIG.DETAIL_HEADERS || [];
  const idxMap = headers.map(h => {
    const c = H[_normHeader_(h)];
    if(!c) throw new Error('Thiếu header: "' + h + '" trong DATA');
    return c - 1;
  });

  const idxMoTaNgan = H[_normHeader_("MO_TA_NGAN")] ? H[_normHeader_("MO_TA_NGAN")] - 1 : -1;
  const idxDaXoa = H[_normHeader_("DA_XOA")] ? H[_normHeader_("DA_XOA")] - 1 : -1;

  const iSL   = (H['số lượng'] || H['so luong'] || H['sl'] || 0) - 1;
  const iDG   = (H['đơn giá']  || H['don gia']  || H['unit price'] || 0) - 1;
  const iVAT  = (H['thuế suất']|| H['thue suat']|| H['vat'] || 0) - 1;
  const iTong = headers.map(_normHeader_).indexOf('tổng tiền');

  const rows = [];
  for (let r = 1; r < all.length; r++) {
    if (idxDaXoa >= 0 && String(all[r][idxDaXoa] || '').trim().toUpperCase() === 'TRUE') continue;
    if (String(all[r][idxMa0]).trim() === String(maDon).trim()) {
      rows.push({
        baseIndex: r,
        display: idxMap.map(ci => all[r][ci]),
        moTaNgan: idxMoTaNgan >= 0 ? all[r][idxMoTaNgan] : ""
      });
    }
  }
  if (!rows.length) return "";

  let html = `<table role="grid" cellpadding="0" cellspacing="0"
    style="width:100%;max-width:1100px;margin:auto;border-collapse:collapse;
           font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">`;

  html += `<thead><tr>${
    headers.map(h => {
      const label = _displayLabel_(h) === "TEN_HANG" ? "Tên mặt hàng" : _displayLabel_(h);
      const w = _colWidthFor_(h);
      return `<th style="
        padding:12px 14px;
        background:#f5f7fa;
        border:1px solid #eef0f3;
        border-bottom-color:#e5e7eb;
        font-weight:600;
        text-align:${_isNumericCol_(h) ? "right" : "left"};
        width:${w};
        white-space:nowrap;
      ">${label}</th>`;
    }).join("")
  }</tr></thead><tbody>`;

  rows.forEach((rowObj) => {
    const rowData = rowObj.display.slice();

    if (iTong >= 0 && iSL >= 0 && iDG >= 0 && iVAT >= 0) {
      const base = all[rowObj.baseIndex] || [];
      const sl   = Number(base[iSL] || 0);
      const dg   = Number(base[iDG] || 0);
      const vat  = _normalizeVat_(base[iVAT]);
      const totalVal = sl * dg * (1 + vat);
      if (isFinite(totalVal)) {
        rowData[iTong] = Math.round(totalVal).toLocaleString("vi-VN");
      }
    }

    html += `<tr style="background:#fff;">`;

    headers.forEach((head, colIndex) => {
      const normHead = _normHeader_(head);
      let cell = rowData[colIndex];

      // Gộp TÊN_HÀNG + MÔ_TẢ_NGẮN trong cùng 1 ô
      if (normHead === _normHeader_("TEN_HANG")) {
        const tenHang = cell || "";
        const moTa = rowObj.moTaNgan || "";
        cell = `
          <div style="line-height:1.45;">
            <div style="font-weight:700;color:#111827;">${escapeHtml_(tenHang)}</div>
            ${moTa ? `<div style="margin-top:3px;font-size:12px;color:#6b7280;">${escapeHtml_(moTa)}</div>` : ""}
          </div>
        `;
      } else {
        if (normHead === 'vat') {
          const num = Number(cell);
          cell = (num <= 1 && num > 0) ? Math.round(num * 100) + "%" : (cell ?? "");
        } else if (typeof cell === "number") {
          cell = cell.toLocaleString("vi-VN");
        } else {
          cell = cell ?? "";
        }
      }

      html += `<td style="
        padding:12px 14px;
        border-bottom:1px dashed #e5e7eb;
        vertical-align:top;
        text-align:${_isNumericCol_(head) ? "right" : "left"};
      ">${cell}</td>`;
    });

    html += `</tr>`;
  });

  html += `</tbody></table>`;
  return html;
}


/** Tìm thread có subject + toEmail để reply cùng luồng (an toàn) */
function findThreadBySubjectAndEmail_(subject, recipientEmail) {
  var q = [];
  if (recipientEmail) q.push('to:"' + String(recipientEmail).replace(/"/g,'\\"') + '"');
  if (subject)       q.push('subject:"' + String(subject).replace(/"/g,'\\"') + '"');
  var threads = GmailApp.search(q.join(' '), 0, 1);
  return (threads && threads.length) ? threads[0] : null;
}

// ================= FIX GỬI ĐÚNG NGƯỜI NHẬN + GỘP 1 LUỒNG (KHÔNG replyAll) =================
function sendEmailToInThread_(thread, toEmail, subject, htmlBody, cc) {
  try {
    // Luôn ưu tiên Gmail Advanced Service để CHỈ định người nhận và vẫn dính thread
    if (thread) {
      const last = thread.getMessages().slice(-1)[0];
      const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
      const headers = [
        `To: ${toEmail}`,
        cc ? `Cc: ${cc}` : null,
        `Subject: ${_encodeHeaderUTF8_(subject)}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/html; charset=UTF-8`,
        msgId ? `In-Reply-To: ${msgId}` : null,
        msgId ? `References: ${msgId}` : null
      ].filter(Boolean);
      const raw = headers.join("\r\n") + "\r\n\r\n" + htmlBody;
      const payload = { raw: Utilities.base64EncodeWebSafe(raw, true), threadId: thread.getId() };
      try { Gmail.Users.Messages.send(payload, 'me'); return; } catch (_) { /* fallback dưới */ }
    }
    // Không có thread hoặc Gmail API chưa bật → gửi mới (đúng người nhận)
    GmailApp.sendEmail(toEmail, subject, '', { htmlBody: htmlBody, cc: cc || '',
  name: "Phòng Mua Hàng Garena VN" });
  } catch (err) {
    // chốt chặn cuối cùng
    GmailApp.sendEmail(toEmail, subject, '', { htmlBody: htmlBody, cc: cc || '',
  name: "Phòng Mua Hàng Garena VN" });
  }
}


/* ================ MENU thao tác nhanh từ dòng (tuỳ chọn) ================ */
function menu_GuiEmailXacNhan_FromActiveRow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEET_DATA) {
    SpreadsheetApp.getUi().alert(`Bạn đang ở sheet "${sh.getName()}". Vui lòng chọn dòng trên sheet ${CONFIG.SHEET_DATA}.`);
    return;
  }
  const cell = ss.getSelection() && ss.getSelection().getCurrentCell();
  if (!cell || cell.getRow() <= 1) return SpreadsheetApp.getUi().alert("Chọn 1 dòng dữ liệu.");

  const row = cell.getRow();
  const ma      = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  const email   = pickPrimaryEmail_(sh.getRange(row, CONFIG.COL_EMAIL).getValue());
  const tenDuAn = String(sh.getRange(row, CONFIG.COL_TEN_DU_AN).getValue() || "").trim();
  const tenNguoiNhan = (CONFIG.COL_TEN_NGUOI_NHAN
                        ? String(sh.getRange(row, CONFIG.COL_TEN_NGUOI_NHAN).getValue() || "").trim()
                        : "");
  if (!ma || !email) return SpreadsheetApp.getUi().alert("Thiếu MÃ ĐƠN hoặc EMAIL.");
  if (!confirmResendIfNeeded_(ma, email, "GỬI XÁC NHẬN", "xác nhận")) return;

  guiEmailMoiXacNhan_(email, ma, tenDuAn, tenNguoiNhan);
  SpreadsheetApp.getUi().alert(`Đã gửi xác nhận tới ${email} cho đơn ${ma}.`);
}
function menu_GuiEmailDanhGia_FromActiveRow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEET_DATA) {
    SpreadsheetApp.getUi().alert(`Bạn đang ở sheet "${sh.getName()}". Vui lòng chọn dòng trên sheet ${CONFIG.SHEET_DATA}.`);
    return;
  }
  const cell = ss.getSelection() && ss.getSelection().getCurrentCell();
  if (!cell || cell.getRow() <= 1) return SpreadsheetApp.getUi().alert("Chọn 1 dòng dữ liệu.");

  const row = cell.getRow();
  const ma      = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  const email   = pickPrimaryEmail_(sh.getRange(row, CONFIG.COL_EMAIL).getValue());
  const tenDuAn = String(sh.getRange(row, CONFIG.COL_TEN_DU_AN).getValue() || "").trim();
  const tenNguoiNhan = (CONFIG.COL_TEN_NGUOI_NHAN
                        ? String(sh.getRange(row, CONFIG.COL_TEN_NGUOI_NHAN).getValue() || "").trim()
                        : "");
  if (!ma || !email) return SpreadsheetApp.getUi().alert("Thiếu MÃ ĐƠN hoặc EMAIL.");
  if (!confirmResendIfNeeded_(ma, email, "GỬI ĐÁNH GIÁ", "đánh giá")) return;

  guiEmailDanhGia_(email, ma, tenDuAn, tenNguoiNhan);
  SpreadsheetApp.getUi().alert(`Đã gửi đánh giá tới ${email} cho đơn ${ma}.`);
}
function menu_GuiEmailBanGiao_FromActiveRow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEET_DATA) {
    SpreadsheetApp.getUi().alert(`Bạn đang ở sheet "${sh.getName()}". Vui lòng chọn dòng trên sheet ${CONFIG.SHEET_DATA}.`);
    return;
  }
  const cell = ss.getSelection() && ss.getSelection().getCurrentCell();
  if (!cell || cell.getRow() <= 1) return SpreadsheetApp.getUi().alert("Chọn 1 dòng dữ liệu.");

  const row = cell.getRow();
  const ma      = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  const email   = pickPrimaryEmail_(sh.getRange(row, CONFIG.COL_EMAIL).getValue());
  const tenDuAn = String(sh.getRange(row, CONFIG.COL_TEN_DU_AN).getValue() || "").trim();
  const tenNguoiNhan = (CONFIG.COL_TEN_NGUOI_NHAN
                        ? String(sh.getRange(row, CONFIG.COL_TEN_NGUOI_NHAN).getValue() || "").trim()
                        : "");
  if (!ma || !email) return SpreadsheetApp.getUi().alert("Thiếu MÃ ĐƠN hoặc EMAIL.");
  if (!confirmResendIfNeeded_(ma, email, "GỬI BÀN GIAO", "bàn giao")) return;

  guiEmailBanGiao_(email, ma, tenDuAn, tenNguoiNhan);
  SpreadsheetApp.getUi().alert(`Đã gửi bàn giao tới ${email} cho đơn ${ma}.`);
}
function menu_GuiEmailNhacXuatKho_FromActiveRow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEET_DATA) {
    SpreadsheetApp.getUi().alert(
      `Bạn đang ở sheet "${sh.getName()}". ` +
      `Vui lòng chọn dòng trên sheet ${CONFIG.SHEET_DATA}.`
    );
    return;
  }

  const sel   = ss.getSelection();
  const cell  = sel && sel.getCurrentCell();
  if (!cell || cell.getRow() <= 1) {
    SpreadsheetApp.getUi().alert("Vui lòng chọn 1 dòng dữ liệu (khác header).");
    return;
  }
  const row = cell.getRow();

  // --- Lấy dữ liệu theo CONFIG để tránh lệch cột ---
  const maCol           = CONFIG.COL_MA;
  const emailCol        = CONFIG.COL_EMAIL;
  const tenDuAnCol      = CONFIG.COL_TEN_DU_AN;
  const tenNguoiNhanCol = CONFIG.COL_TEN_NGUOI_NHAN;
  const nhapKhoCol      = CONFIG.COL_NHAP_KHO;   // ✅ dùng cột NHAP_KHO

  if (!nhapKhoCol) {
    SpreadsheetApp.getUi().alert(
      "Chưa cấu hình COL_NHAP_KHO. Vui lòng kiểm tra lại COL_HEADERS / tiêu đề cột NHAP_KHO."
    );
    return;
  }

  const ma        = String(sh.getRange(row, maCol).getDisplayValue() || "").trim();
  const emailRaw  = sh.getRange(row, emailCol).getDisplayValue();
  const email     = pickPrimaryEmail_(emailRaw);
  const tenDuAn   = String(sh.getRange(row, tenDuAnCol).getDisplayValue() || "").trim();
  const tenNguoi  = tenNguoiNhanCol
                    ? String(sh.getRange(row, tenNguoiNhanCol).getDisplayValue() || "").trim()
                    : "";
  const nhapKho   = String(sh.getRange(row, nhapKhoCol).getDisplayValue() || "").trim();

  if (!ma || !email) {
    SpreadsheetApp.getUi().alert("Thiếu MÃ ĐƠN hoặc EMAIL ở dòng đang chọn.");
    return;
  }

    // --- Kiểm tra điều kiện NHAP_KHO = "Đã nhập kho" ---
  if (!isDaNhapKho_(nhapKho)) {
    SpreadsheetApp.getUi().alert(
      `Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". ` +
      `Giá trị hiện tại đọc được là: "${nhapKho}"`
    );
    return;
  }

  // --- Chống gửi trùng (dựa vào lịch sử) ---
  if (!confirmResendIfNeeded_(ma, email,
    "THÔNG BÁO HÀNG ĐÃ NHẬP KHO", "thông báo hàng đã nhập kho")) {
    return;
  }

  // --- Gửi email ---
  guiEmailNhacXuatKho_(email, ma, tenDuAn, tenNguoi, nhapKho);

  SpreadsheetApp.getUi().alert(
    `Đã gửi "Thông báo hàng đã nhập kho" tới ${email} cho đơn ${ma}.\n` +
    `NHAP_KHO hiện tại: "${nhapKho}"`
  );
}



function getSendHistoryInfo_(ma, email, loaiEmail){
  const shHist = ensureHistorySheet_();
  const values = shHist.getDataRange().getValues(); // [time, ma, nguoiNhanTen, email, tenDuAn, loaiEmail, trangThai]
  let count = 0, lastAt = null;

  const em = String(email||"").trim().toLowerCase();
  const maStr = String(ma||"").trim();
  const typeStr = String(loaiEmail||"").trim().toUpperCase();

  for (let i = 1; i < values.length; i++){
    const row = values[i];
    if (String(row[1]).trim() === maStr &&
        String(row[3]).trim().toLowerCase() === em &&
        String(row[5]).trim().toUpperCase() === typeStr){
      count++;
      const t = row[0] instanceof Date ? row[0] : new Date(row[0]);
      if (!lastAt || (t && t > lastAt)) lastAt = t;
    }
  }
  return { count, lastAt };
}
function confirmResendIfNeeded_(ma, email, loaiEmail, labelForUser){
  const info = getSendHistoryInfo_(ma, email, loaiEmail);
  if (info.count > 0){
    const ui = SpreadsheetApp.getUi();
    const tz = Session.getScriptTimeZone() || "Asia/Ho_Chi_Minh";
    const lastStr = info.lastAt ? Utilities.formatDate(info.lastAt, tz, "dd/MM/yyyy HH:mm") : "";
    const message =
      `Đơn ${ma} đã được gửi ${labelForUser} tới ${email} ` +
      (info.count === 1 ? `1 lần` : `${info.count} lần`) +
      (lastStr ? ` (gần nhất: ${lastStr})` : "") +
      `. Bạn có chắc muốn gửi lại lần 2 không?`;
    const resp = ui.alert(`Đã có lịch sử ${labelForUser}`, message, ui.ButtonSet.YES_NO);
    if (resp === ui.Button.NO) return false;
  }
  return true;
}

/** ============ DATA API ============ **/
function listOrders() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 2) return { rows: [], total: 0 };

  const headers = _headers_(sh);
  const cMa      = CONFIG.COL_MA;
  const cEmail   = CONFIG.COL_EMAIL;
  const cTen     = CONFIG.COL_TEN_NGUOI_NHAN;
  const cDuAn    = CONFIG.COL_TEN_DU_AN;
  const cHangMuc = CONFIG.COL_HANG_MUC;
  const cTenHang = CONFIG.COL_TEN_HANG;
  const cSL      = CONFIG.COL_SL;
  const cDonGia  = CONFIG.COL_DON_GIA;
  const cVAT     = CONFIG.COL_VAT;
  const cTong    = CONFIG.COL_TONG_TIEN;

  const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const rows = values.filter(r => String(r[cMa-1]).trim() !== "")
    .map(r => ({
      ma:      String(r[cMa-1]).trim(),
      email:   r[cEmail-1] || "",
      tenNguoiNhan: cTen ? (r[cTen-1] || "") : "",
      duAn:    r[cDuAn-1] || "",
      hangMuc: cTenHang ? (r[cTenHang-1] || "") : "",
      soLuong: cSL ? r[cSL-1] : "",
      donGia:  cDonGia ? r[cDonGia-1] : "",
      vat:     cVAT ? r[cVAT-1] : "",
      tong:    cTong ? r[cTong-1] : ""
    }));
  return { rows, total: rows.length };
}

/** ============ SEND ACTION ONE ============ **
 *  action: "confirm" | "handover" | "survey" | "wh_remind"
 *  ma    : mã đơn hàng
 *  extraCc (optional): chuỗi email cc thêm từ Web UI (vd "a@...,b@...")
 */
function sendActionOne(action, ma, extraCc) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) throw new Error("Không có dữ liệu trong DATA.");

  const headers = _headers_(sh);
  const cMa      = CONFIG.COL_MA;
  const cEmail   = CONFIG.COL_EMAIL;
  const cDuAn    = CONFIG.COL_TEN_DU_AN;
  const cTen     = CONFIG.COL_TEN_NGUOI_NHAN;
  const cNhapKho = CONFIG.COL_NHAP_KHO;   // cột NHAP_KHO

  const lastCol = sh.getLastColumn();
  const values  = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();

  const row = values.find(r => String(r[cMa-1]).trim() === String(ma).trim());
  if (!row) throw new Error("Không tìm thấy mã " + ma);

  const email   = row[cEmail-1] || "";
  const duAn    = row[cDuAn-1]  || "";
  const toName  = cTen     ? (row[cTen-1]     || "") : "";
  const nhapKho = cNhapKho ? (row[cNhapKho-1] || "") : "";

  if (!email) throw new Error("Thiếu email trong dòng dữ liệu.");

  // extraCc là string từ Web UI, có thể rỗng / undefined
  extraCc = extraCc || "";

  if (action === "confirm") {
    guiEmailMoiXacNhan_(email, ma, duAn, toName, extraCc);

  } else if (action === "handover") {
    guiEmailBanGiao_(email, ma, duAn, toName, extraCc);

  } else if (action === "survey") {
    guiEmailDanhGia_(email, ma, duAn, toName, extraCc);

  } else if (action === "wh_remind") {
    // ✅ Chỉ cho phép gửi khi NHAP_KHO = "Đã nhập kho"
    if (!cNhapKho) {
      throw new Error('Thiếu cột NHAP_KHO trong sheet DATA.');
    }
    if (!isDaNhapKho_(nhapKho)) {
      throw new Error(
        'Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". ' +
        '(Giá trị hiện tại: "' + nhapKho + '")'
      );
    }

    // ✅ Hỏi lại nếu đã từng gửi loại mail này cho cùng đơn + email
    if (!confirmResendIfNeeded_(ma, email,
      "THÔNG BÁO HÀNG ĐÃ NHẬP KHO", "thông báo hàng đã nhập kho")) {
      return { ok: false, ma, email, duAn, toName, skipped: true };
    }

    // ✅ Gửi mail + dùng CC gộp (extraCc)
    guiEmailNhacXuatKho_(email, ma, duAn, toName, nhapKho, extraCc);

  } else {
    throw new Error("Action không hợp lệ: " + action);
  }

  return { ok: true, ma, email, duAn, toName };
}
function buildVendorReasonBlock_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;
  const idxLyDo = H['ly_do_chon'] ? H['ly_do_chon'] - 1 : -1;

  if (idxNcc < 0 || idxLyDo < 0) return '';

  // Mỗi NCC chỉ lấy 1 lý do đầu tiên có nội dung
  const vendorReasonMap = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    const ncc = String(row[idxNcc] || '').trim();
    const lyDo = String(row[idxLyDo] || '').trim();

    if (!ncc || !lyDo) continue;

    if (!vendorReasonMap[ncc]) {
      vendorReasonMap[ncc] = lyDo;
    }
  }

  const vendors = Object.keys(vendorReasonMap);
  if (!vendors.length) return '';

  const blocks = vendors.map((ncc, i) => {
    const lyDo = vendorReasonMap[ncc];
    return `
      <div style="
        margin:0 0 10px 0;
        padding:12px 14px;
        border:1px solid #e5e7eb;
        border-radius:10px;
        background:#f8fafc;
      ">
        <div style="
          font-size:13px;
          color:#0f172a;
          font-weight:700;
          margin-bottom:6px;
          line-height:1.5;
        ">
          ${i + 1}. ${escapeHtml_(ncc)}
        </div>

        <div style="
          font-size:13px;
          line-height:1.6;
          color:#334155;
          border-left:3px solid #1a73e8;
          padding-left:10px;
        ">
          ${escapeHtml_(lyDo)}
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="margin:18px 0 0 0;">
      <div style="
        font-size:15px;
        font-weight:700;
        color:#0f172a;
        margin-bottom:10px;
      ">
        Lý do lựa chọn nhà cung cấp
      </div>

      <div style="
        font-size:13px;
        color:#64748b;
        margin-bottom:10px;
        line-height:1.6;
      ">
        Dưới đây là ghi chú tóm tắt từ Phòng Mua hàng về cơ sở lựa chọn nhà cung cấp cho đơn hàng này.
      </div>

      ${blocks}
    </div>
  `;
}
function buildVendorInfoTable_(maDon) {
  return buildVendorGroupedCards_(maDon, 'confirm');
}
function getPaymentTermMeta_(val) {
  const fallback = {
    text: "Thanh toán 100% sau khi nhận hàng",
    isAdvance: false,
    percent: 0,
    mode: "after_100"
  };

  if (val === null || val === undefined || val === '') {
    return fallback;
  }

  const raw = String(val).trim();
  const norm = normalizeText_(raw);

  // 1) Các option cố định từ ProcureOS
  if (
    norm === "tt truoc 100" ||
    norm === "tt truoc 100%" ||
    norm.includes("truoc 100")
  ) {
    return {
      text: "Thanh toán 100% trước khi giao hàng",
      isAdvance: true,
      percent: 100,
      mode: "before_100"
    };
  }

  if (
    norm === "tt sau 100" ||
    norm === "tt sau 100%" ||
    norm.includes("sau 100")
  ) {
    return {
      text: "Thanh toán 100% sau khi nhận hàng",
      isAdvance: false,
      percent: 0,
      mode: "after_100"
    };
  }

  if (norm.includes("truoc 50") && norm.includes("sau 50")) {
    return {
      text: "Tạm ứng 50%, thanh toán 50% sau khi nhận hàng",
      isAdvance: true,
      percent: 50,
      mode: "before_50_after_50"
    };
  }

  if (norm.includes("truoc 30") && norm.includes("sau 70")) {
    return {
      text: "Tạm ứng 30%, thanh toán 70% sau khi nhận hàng",
      isAdvance: true,
      percent: 30,
      mode: "before_30_after_70"
    };
  }

  if (norm.includes("truoc 70") && norm.includes("sau 30")) {
    return {
      text: "Tạm ứng 70%, thanh toán 30% sau khi nhận hàng",
      isAdvance: true,
      percent: 70,
      mode: "before_70_after_30"
    };
  }

  if (norm.includes("tung phan") || norm.includes("tien do")) {
    return {
      text: "Thanh toán từng phần theo tiến độ thực hiện / nghiệm thu",
      isAdvance: true,
      percent: 0,
      mode: "progress"
    };
  }

  if (norm === "khac") {
    return {
      text: "Thanh toán theo thỏa thuận khác giữa hai bên",
      isAdvance: false,
      percent: 0,
      mode: "other"
    };
  }

  // 2) Giữ tương thích dữ liệu cũ: 30 / 30% / 0.3
  let percent = 0;

  if (typeof val === 'number') {
    percent = val <= 1 ? Math.round(val * 100) : Math.round(val);
  } else {
    const cleaned = raw.replace('%', '').replace(',', '.').trim();
    const parsed = parseFloat(cleaned);

    if (!isNaN(parsed)) {
      percent = parsed <= 1 ? Math.round(parsed * 100) : Math.round(parsed);
    } else {
      return {
        text: raw,
        isAdvance: /tạm ứng|đặt cọc|advance|deposit|trước/i.test(raw),
        percent: 0,
        mode: "free_text"
      };
    }
  }

  if (!isNaN(percent) && percent > 0 && percent < 100) {
    return {
      text: `Tạm ứng ${percent}%, thanh toán ${100 - percent}% sau khi nhận hàng`,
      isAdvance: true,
      percent: percent,
      mode: "partial"
    };
  }

  if (percent === 100) {
    return {
      text: "Thanh toán 100% trước khi giao hàng",
      isAdvance: true,
      percent: 100,
      mode: "before_100"
    };
  }

  return fallback;
}
function buildOrderHeroStrip_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayNhanText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(row[idxTong] || 0);

    if (!ngayNhanText && idxNgayNhan >= 0 && row[idxNgayNhan]) {
      ngayNhanText = pur_formatDateForDisplay(row[idxNgayNhan]);
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: "track", orderId: maDon });

  return `
    <div style="margin:8px 0 14px 0;">
      <div style="
        border:1px solid #e5e7eb;
        border-radius:12px;
        overflow:hidden;
        background:#ffffff;
      ">
        <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Mã đơn hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${escapeHtml_(maDon)}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số NCC</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${vendorCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số mặt hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${itemCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#f8fbff;text-align:right;">
              <div style="font-size:11px;color:#2563eb;margin-bottom:4px;">Tổng tiền tạm tính</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${Number(total || 0).toLocaleString('vi-VN')}
              </div>
            </td>
          </tr>

          <tr>
            <td colspan="3" style="padding:11px 14px;font-size:12.5px;color:#475569;">
              ${ngayNhanText
                ? `<b style="color:#334155;">Ngày nhận dự kiến:</b> ${escapeHtml_(ngayNhanText)}`
                : `&nbsp;`}
            </td>
            <td style="padding:10px 14px;text-align:right;background:#ffffff;">
              <a href="${urlTrack}" target="_blank"
                style="
                  display:inline-block;
                  padding:8px 13px;
                  border-radius:10px;
                  background:#eff6ff;
                  color:#1d4ed8;
                  border:1px solid #bfdbfe;
                  text-decoration:none;
                  font-size:12.5px;
                  font-weight:700;
                ">
                Theo dõi đơn hàng
              </a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
function buildHandoverReplyHeroStrip_(maDon, confirmerEmail) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;

  const idxNgayThucNhan = H['ngay_thuc_nhan'] ? H['ngay_thuc_nhan'] - 1 : -1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayBanGiaoText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(row[idxTong] || 0);

    if (!ngayBanGiaoText) {
      if (idxNgayThucNhan >= 0 && row[idxNgayThucNhan]) {
        ngayBanGiaoText = pur_formatDateForDisplay(row[idxNgayThucNhan]);
      } else if (idxNgayNhan >= 0 && row[idxNgayNhan]) {
        ngayBanGiaoText = pur_formatDateForDisplay(row[idxNgayNhan]);
      }
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: "track", orderId: maDon });

  const cardCommon = [
    "display:inline-block",
    "width:23.5%",
    "vertical-align:top",
    "box-sizing:border-box",
    "padding:14px 14px",
    "border:1px solid #e5e7eb",
    "border-radius:14px",
    "background:#f8fafc",
    "text-align:center",
    "min-height:92px"
  ].join(";");

  const labelStyle = "font-size:12px;color:#64748b;margin-bottom:8px;font-weight:500;";
  const valueStyle = "font-size:16px;color:#0f172a;font-weight:700;line-height:1.35;";
  const moneyStyle = "font-size:16px;color:#0f172a;font-weight:800;line-height:1.35;";

  return `
    <div style="margin:8px 0 18px 0;padding:0;">
      <div style="font-size:0;text-align:center;white-space:nowrap;">
        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Mã đơn hàng</div>
          <div style="${valueStyle}">${escapeHtml_(maDon)}</div>
        </div>

        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Số nhà cung cấp</div>
          <div style="${valueStyle}">${vendorCount}</div>
        </div>

        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Số mặt hàng</div>
          <div style="${valueStyle}">${itemCount}</div>
        </div>

        <div style="${cardCommon};background:#f8fafc;border:1px solid #dbe2ea;">
          <div style="${labelStyle}color:#2563eb;">Tổng tiền tạm tính</div>
          <div style="${moneyStyle}">${Number(total || 0).toLocaleString('vi-VN')}</div>
        </div>
      </div>

      <div style="
        margin-top:10px;
        padding:12px 14px;
        border:1px solid #e5e7eb;
        border-radius:14px;
        background:#ffffff;
      ">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="font-size:12.5px;color:#475569;vertical-align:middle;">
              ${ngayBanGiaoText ? `<span><b style="color:#334155;">Ngày bàn giao:</b> ${escapeHtml_(ngayBanGiaoText)}</span>` : `<span>&nbsp;</span>`}
              ${confirmerEmail ? `<span style="margin-left:18px;"><b style="color:#334155;">Người xác nhận:</b> <a href="mailto:${escapeHtml_(confirmerEmail)}" style="color:#2563eb;text-decoration:none;">${escapeHtml_(confirmerEmail)}</a></span>` : ``}
            </td>
            <td style="text-align:right;vertical-align:middle;white-space:nowrap;">
              <a href="${urlTrack}" target="_blank"
                 style="display:inline-block;padding:9px 14px;border-radius:10px;background:#0f766e;color:#ffffff;
                        text-decoration:none;font-size:13px;font-weight:700;margin-left:8px;">
                Theo dõi đơn hàng
              </a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
function buildHandoverHeroStrip_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayThucNhan = H['ngay_thuc_nhan'] ? H['ngay_thuc_nhan'] - 1 : -1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayBanGiaoText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(row[idxTong] || 0);

    if (!ngayBanGiaoText) {
      if (idxNgayThucNhan >= 0 && row[idxNgayThucNhan]) {
        ngayBanGiaoText = pur_formatDateForDisplay(row[idxNgayThucNhan]);
      } else if (idxNgayNhan >= 0 && row[idxNgayNhan]) {
        ngayBanGiaoText = pur_formatDateForDisplay(row[idxNgayNhan]);
      }
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: "track", orderId: maDon });

  return `
    <div style="margin:8px 0 14px 0;">
      <div style="
        border:1px solid #e5e7eb;
        border-radius:12px;
        overflow:hidden;
        background:#ffffff;
      ">
        <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Mã đơn hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${escapeHtml_(maDon)}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số NCC</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${vendorCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số mặt hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${itemCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#f8fbff;text-align:right;">
              <div style="font-size:11px;color:#2563eb;margin-bottom:4px;">Tổng tiền tạm tính</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${Number(total || 0).toLocaleString('vi-VN')}
              </div>
            </td>
          </tr>

          <tr>
            <td colspan="3" style="padding:11px 14px;font-size:12.5px;color:#475569;">
              ${ngayBanGiaoText
                ? `<b style="color:#334155;">Ngày bàn giao:</b> ${escapeHtml_(ngayBanGiaoText)}`
                : `&nbsp;`}
            </td>
            <td style="padding:10px 14px;text-align:right;background:#ffffff;">
              <a href="${urlTrack}" target="_blank"
                style="
                  display:inline-block;
                  padding:8px 13px;
                  border-radius:10px;
                  background:#eff6ff;
                  color:#1d4ed8;
                  border:1px solid #bfdbfe;
                  text-decoration:none;
                  font-size:12.5px;
                  font-weight:700;
                ">
                Theo dõi đơn hàng
              </a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
function collectVendorGroups_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return [];

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return [];

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;

  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;
  const idxLoai = H['loai_hh'] ? H['loai_hh'] - 1 : -1;
  const idxTenHang = H['ten_hang'] ? H['ten_hang'] - 1 : -1;
  const idxMoTa = H['mo_ta_ngan'] ? H['mo_ta_ngan'] - 1 : -1;
  const idxSL = H['so_luong'] ? H['so_luong'] - 1 : -1;
  const idxDonGia = H['don_gia'] ? H['don_gia'] - 1 : -1;
  const idxVat = H['vat'] ? H['vat'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxFile = H['file_bg'] ? H['file_bg'] - 1 : -1;
  const idxMc = H['master_contract'] ? H['master_contract'] - 1 : -1;
  const idxSoPr = H['so_pr'] ? H['so_pr'] - 1 : -1;
  const idxLinkPr =
    H['link_pr'] ? H['link_pr'] - 1 :
    H['pr_link'] ? H['pr_link'] - 1 :
    H['link pr'] ? H['link pr'] - 1 :
    -1;
  const idxLyDo = H['ly_do_chon'] ? H['ly_do_chon'] - 1 : -1;

  const idxHttt =
    H['hinh_thuc_tt'] ? H['hinh_thuc_tt'] - 1 :
    H['hinh_thuc_thanh_toan'] ? H['hinh_thuc_thanh_toan'] - 1 :
    H['thanh_toan'] ? H['thanh_toan'] - 1 :
    H['httt'] ? H['httt'] - 1 :
    -1;

  const map = {};

  for (let i = 1; i < all.length; i++) {
    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    const ncc = (idxNcc >= 0 ? String(row[idxNcc] || '').trim() : '') || 'Chưa cập nhật NCC';

    if (!map[ncc]) {
      map[ncc] = {
        ncc: ncc,
        total: 0,
        paymentText: 'Thanh toán 100% sau khi nhận hàng',
        isAdvance: false,
        fileBg: '',
        masterContract: '',
        soPr: '',
        linkPr: '',
        lyDoChon: '',
        items: []
      };
    }

    const tong = Number(idxTong >= 0 ? (row[idxTong] || 0) : 0);
    map[ncc].total += tong;

    if (!map[ncc].fileBg && idxFile >= 0) {
      map[ncc].fileBg = String(row[idxFile] || '').trim();
    }
    if (!map[ncc].masterContract && idxMc >= 0) {
      map[ncc].masterContract = String(row[idxMc] || '').trim();
    }
    if (!map[ncc].soPr && idxSoPr >= 0) {
      map[ncc].soPr = String(row[idxSoPr] || '').trim();
    }
    if (!map[ncc].linkPr && idxLinkPr >= 0) {
      map[ncc].linkPr = String(row[idxLinkPr] || '').trim();
    }
    if (!map[ncc].lyDoChon && idxLyDo >= 0) {
      map[ncc].lyDoChon = String(row[idxLyDo] || '').trim();
    }

    if (idxHttt >= 0 && row[idxHttt] !== '' && row[idxHttt] !== null && row[idxHttt] !== undefined) {
      const meta = getPaymentTermMeta_(row[idxHttt]);
      map[ncc].paymentText = meta.text || map[ncc].paymentText;
      map[ncc].isAdvance = !!meta.isAdvance;
    }

    map[ncc].items.push({
      loaiHH: idxLoai >= 0 ? String(row[idxLoai] || '').trim() : '',
      tenHang: idxTenHang >= 0 ? String(row[idxTenHang] || '').trim() : '',
      moTaNgan: idxMoTa >= 0 ? String(row[idxMoTa] || '').trim() : '',
      soLuong: idxSL >= 0 ? row[idxSL] : '',
      donGia: idxDonGia >= 0 ? row[idxDonGia] : '',
      vat: idxVat >= 0 ? row[idxVat] : '',
      tongTien: tong
    });
  }

  return Object.keys(map)
    .map(k => map[k])
    .sort((a, b) => (b.total || 0) - (a.total || 0));
}

function buildVendorGroupedCards_(maDon, mode) {
  const groups = collectVendorGroups_(maDon);
  if (!groups.length) return '';

  function renderLinkBtn(url, label) {
  const s = String(url || '').trim();
  const isValidLink = /^https?:\/\//i.test(s);

  const baseStyle = `
    display:inline-block;
    padding:7px 12px;
    border-radius:10px;
    font-size:12px;
    font-weight:600;
    border:1px solid #dbe2ea;
  `;

  if (isValidLink) {
    return `
      <a href="${escapeHtml_(s)}" target="_blank"
        style="
          ${baseStyle}
          background:#fef2f2;
          color:#dc2626;
          border:1px solid #ef4444;
          text-decoration:none;
          font-weight:800;
          box-shadow:0 2px 6px rgba(220,38,38,.15);
        ">
        ${escapeHtml_(label)}
      </a>
    `;
  }

  const textDisplay = s || label;

  return `
    <span
      style="
        ${baseStyle}
        background:#f8fafc;
        color:#64748b;
        border:1px dashed #cbd5e1;
      ">
      ${escapeHtml_(textDisplay)}
    </span>
  `;
}

  const cards = groups.map((g, index) => {
    const itemRows = g.items.map((it, i) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;text-align:center;width:42px;">
          ${i + 1}
        </td>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;">
          <div style="font-weight:700;color:#111827;">${escapeHtml_(it.tenHang || '-')}</div>
          ${it.moTaNgan ? `<div style="margin-top:3px;font-size:12px;color:#6b7280;">${escapeHtml_(it.moTaNgan)}</div>` : ''}
          ${it.loaiHH ? `<div style="margin-top:4px;font-size:12px;color:#475569;">${escapeHtml_(it.loaiHH)}</div>` : ''}
        </td>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;text-align:right;white-space:nowrap;">
          ${it.soLuong === '' || it.soLuong === null ? '-' : Number(it.soLuong).toLocaleString('vi-VN')}
        </td>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;text-align:right;white-space:nowrap;">
          ${it.donGia === '' || it.donGia === null ? '-' : Number(it.donGia).toLocaleString('vi-VN')}
        </td>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;text-align:right;white-space:nowrap;">
          ${_fmtPct_(it.vat || 0)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px dashed #e5e7eb;vertical-align:top;text-align:right;white-space:nowrap;font-weight:700;">
          ${Number(it.tongTien || 0).toLocaleString('vi-VN')}
        </td>
      </tr>
    `).join('');

    const soPr = String(g.soPr || '').trim();
    const linkPr = String(g.linkPr || '').trim();
    const lyDoChon = String(g.lyDoChon || '').trim();
    const isValidLinkPr = /^https?:\/\//i.test(linkPr);

    const prActionHtml = (function () {
      const createPrBtn = `
        <a href="https://purchase.sea.com/requests" target="_blank"
          style="
            display:inline-block;
            padding:6px 12px;
            border-radius:999px;
            background:#dcfce7;
            border:1px solid #4ade80;
            color:#166534;
            text-decoration:none;
            font-size:12px;
            font-weight:700;
            line-height:1.2;
            white-space:nowrap;
          ">
          Tạo PR
        </a>
      `;

      // Có cả số PR + link
      if (soPr && isValidLinkPr) {
        return `
          <a href="${escapeHtml_(linkPr)}" target="_blank"
            style="
              display:inline-block;
              padding:6px 12px;
              border-radius:999px;
              background:#ecfdf3;
              border:1px solid #86efac;
              color:#166534;
              text-decoration:none;
              font-size:12px;
              font-weight:600;
              line-height:1.2;
              white-space:nowrap;
            ">
            ${escapeHtml_(soPr)}
          </a>
        `;
      }

      // Có số PR nhưng không có link
      if (soPr) {
        return `
          <span style="
            display:inline-block;
            padding:6px 12px;
            border-radius:999px;
            background:#ecfdf3;
            border:1px solid #86efac;
            color:#166534;
            text-decoration:none;
            font-size:12px;
            font-weight:600;
            line-height:1.2;
            white-space:nowrap;
          ">
            ${escapeHtml_(soPr)}
          </span>
        `;
      }

      // Có link nhưng không có số PR
      if (isValidLinkPr) {
        return `
          <a href="${escapeHtml_(linkPr)}" target="_blank"
            style="
              display:inline-block;
              padding:5px 10px;
              border-radius:999px;

              background:#f0fdf4;
              border:1px solid #86efac;
              color:#166534;

              text-decoration:none;
              font-size:11.5px;
              font-weight:700;
            ">
            ${escapeHtml_(soPr || "Xem PR")}
          </a>
        `;
      }

      // ❗ Không có gì → luôn fallback TẠO PR
      return createPrBtn;
    })();

    const prInlineBlock = prActionHtml
    ? `
      <span style="
        display:inline-flex;
        align-items:center;
        margin-left:10px;
        vertical-align:middle;
      ">
        ${prActionHtml}
      </span>
    `
    : ``;

    const reasonBlock = lyDoChon ? `
      <div style="
        margin-top:12px;
        padding:12px 14px;
        border:1px solid #e5e7eb;
        border-radius:12px;
        background:#f8fafc;
      ">
        <div style="
          font-size:12px;
          font-weight:800;
          color:#334155;
          margin-bottom:6px;
          text-transform:uppercase;
          letter-spacing:.3px;
        ">
          Lý do chọn NCC
        </div>
        <div style="
          font-size:13px;
          line-height:1.65;
          color:#475569;
        ">
          ${escapeHtml_(lyDoChon)}
        </div>
      </div>
    ` : ``;

    const reasonOrPrBlock = mode === 'handover' ? `` : reasonBlock;

    const paymentBadge = g.isAdvance
      ? `<span style="display:inline-block;padding:7px 10px;background:#fff7ed;border:1px solid #fdba74;border-radius:10px;font-size:12px;color:#9a3412;font-weight:700;">${escapeHtml_(g.paymentText)}</span>`
      : `<span style="display:inline-block;padding:7px 10px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;font-size:12px;color:#475569;font-weight:700;">${escapeHtml_(g.paymentText)}</span>`;

    return `
      <div style="margin:14px 0 0 0;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;background:#ffffff;">
        <div style="padding:13px 15px;background:linear-gradient(180deg,#ffffff,#f8fafc);border-bottom:1px solid #e5e7eb;">
          <table role="presentation" style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="vertical-align:top;">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px;">Nhà cung cấp ${index + 1}</div>

                <div style="
                  display:flex;
                  align-items:center;
                  gap:10px;
                  flex-wrap:wrap;
                ">
                  <div style="font-size:17px;font-weight:700;color:#0f172a;line-height:1.45;">
                    ${escapeHtml_(g.ncc)}
                  </div>
                  ${prInlineBlock}
                </div>
              </td>

              <td style="width:220px;vertical-align:top;text-align:right;">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px;">Tổng tiền NCC</div>
                <div style="font-size:22px;font-weight:800;color:#0f172a;line-height:1.15;">
                  ${Number(g.total || 0).toLocaleString('vi-VN')}
                </div>
              </td>
            </tr>
          </table>

      ${mode === 'handover' ? '' : `
        <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${paymentBadge}
          ${renderLinkBtn(g.fileBg, 'File Báo giá')}
          ${renderLinkBtn(g.masterContract, 'Master contract')}
        </div>
      `}

      ${reasonOrPrBlock}

          ${g.isAdvance ? `
            <div style="margin-top:10px;font-size:12px;color:#9a3412;font-weight:600;">
              Lưu ý: cụm này có đặt cọc / tạm ứng, requester cần chọn <b>PIA</b> trên hệ thống khi tạo PR.
            </div>
          ` : ''}
        </div>

        <div style="padding:0 18px 14px 18px;">
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin:14px 0 10px 0;">
            Hàng hóa
          </div>

          <table role="grid" cellpadding="0" cellspacing="0"
            style="width:100%;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">
            <thead>
              <tr>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:center;width:42px;">#</th>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:left;">Tên mặt hàng</th>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:right;width:100px;">SL</th>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:right;width:130px;">Đơn giá</th>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:right;width:80px;">VAT</th>
                <th style="padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;text-align:right;width:150px;">Tổng cộng (+VAT)</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }).join('');

  return `<div style="margin:20px 0 0 0;">${cards}</div>`;
}
function buildConfirmSummaryBlock_(maDon) {
  return buildOrderHeroStrip_(maDon);
}
function getSentConfirmEmailCount_(ma) {
  ma = String(ma || "").trim();
  if (!ma) return 0;

  try {
    const sh = _getSheet_(CONFIG.SHEET_HISTORY);
    const lastRow = sh.getLastRow();
    const lastCol = sh.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return 0;

    const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
    let count = 0;

    for (let i = 0; i < values.length; i++) {
      const rowMa   = String(values[i][1] || "").trim(); // cột Mã đơn hàng
      const rowType = String(values[i][5] || "").trim().toUpperCase(); // cột Loại email

      if (rowMa === ma && rowType === "GỬI XÁC NHẬN") {
        count++;
      }
    }
    return count;
  } catch (err) {
    Logger.log("getSentConfirmEmailCount_ error: " + err);
    return 0;
  }
}

function getConfirmMailLabel_(ma) {
  const nextSendNo = getSentConfirmEmailCount_(ma) + 1;
  return nextSendNo <= 1 ? "Báo giá lần 1" : ("Báo giá lần " + nextSendNo);
}
function guiEmailMoiXacNhan_(toEmail, ma, tenDuAn, toName, extraCc) {
  let ngayNhanText = '';
  try {
    const sh = _getSheet_(CONFIG.SHEET_DATA);
    const lastRow = sh.getLastRow();
    if (lastRow > 1) {
      const lastCol = sh.getLastColumn();
      const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0]
        .map(h => String(h || '').trim());

      const idxMa = CONFIG.COL_MA - 1;
      const idxNgayNhan = headers.indexOf('NGAY_NHAN');

      if (idxNgayNhan >= 0) {
        const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
        const row = values.find(r => String(r[idxMa]).trim() === String(ma).trim());
        if (row) {
          const raw = row[idxNgayNhan];
          if (raw) {
            const tz = CONFIG.DATE_TZ || Session.getScriptTimeZone();
            if (raw instanceof Date && !isNaN(raw)) {
              ngayNhanText = Utilities.formatDate(raw, tz, 'dd/MM/yyyy');
            } else {
              ngayNhanText = String(raw);
            }
          }
        }
      }
    }
  } catch (err) {
    console.log('Lỗi đọc NGAY_NHAN cho đơn ' + ma + ': ' + err);
  }

  const sendLabel = getConfirmMailLabel_(ma);
  const summaryBlock = buildConfirmSummaryBlock_(ma);
  const vendorInfoTable = buildVendorInfoTable_(ma);

  const confirmActionBox = `
    <div style="
      margin:14px 0 18px 0;
      padding:14px 16px;
      border:1px solid #e5e7eb;
      background:#fcfcfd;
      border-radius:12px;
    ">
      <div style="
        font-size:13px;
        color:#475569;
        line-height:1.65;
        margin-bottom:12px;
      ">
        Vui lòng kiểm tra nhanh thông tin đơn hàng và chọn thao tác phù hợp.
      </div>

      <div style="
        display:flex;
        justify-content:flex-start;
        align-items:center;
        gap:12px;
        flex-wrap:wrap;
      ">
        ${buildConfirmCTA_(ma, toEmail, tenDuAn)}
        ${buildRejectCTA_(ma, toEmail, tenDuAn)}
      </div>
    </div>
  `;

  const body = buildEmailCard({
    title: CONFIG.EMAIL_TITLE_CONFIRM || 'XÁC NHẬN ĐƠN HÀNG',
    lead: tenDuAn ? `Dự án: <b>${escapeHtml_(tenDuAn)}</b>` : '',
    innerHTML: `
      <div style="font-size:14px;line-height:1.7;color:#111827;">
        <p>Xin chào${toName ? ` <b>${escapeHtml_(toName)}</b>` : ''},</p>

        <p style="margin-bottom:10px;">
          Phòng <b>Mua hàng Garena VN</b> gửi đến bạn thông tin xác nhận đơn hàng
          ${tenDuAn ? `thuộc dự án <b>${escapeHtml_(tenDuAn)}</b>` : ''}.
        </p>

        <div style="
          margin:0 0 12px 0;
          display:inline-block;
          padding:6px 11px;
          border-radius:999px;
          background:#eef2ff;
          border:1px solid #c7d2fe;
          color:#4338ca;
          font-size:12px;
          font-weight:700;
        ">
          ${escapeHtml_(sendLabel)}
        </div>

        ${summaryBlock}

        ${confirmActionBox}

        ${vendorInfoTable}
      </div>
    `
  });

  const subject = formatEmailSubject(CONFIG.EMAIL_SUBJECT_CONFIRM, ma, tenDuAn);
  const ccList  = mergeCc_(extraCc);
  const thread  = findThreadForOrder_(ma, subject, toEmail);
  sendEmailToInThread_(thread, toEmail, subject, body, ccList);

  logHistorySafe_(ma, toName || '', toEmail, tenDuAn || '', 'GỬI XÁC NHẬN', 'ĐÃ GỬI', sendLabel);
}
function guiEmailDanhGia_(toEmail, ma, tenDuAn, toName, extraCc) {
  const table = (typeof buildOrderTableHTML_BG_ === 'function') ? (buildOrderTableHTML_BG_(ma) || '') : '';
  const body = buildEmailCard({
    title: CONFIG.EMAIL_TITLE_SURVEY || 'KHẢO SÁT ĐÁNH GIÁ ĐƠN HÀNG',
    lead:  tenDuAn ? `Dự án: <b>${escapeHtml_(tenDuAn)}</b>` : '',
    innerHTML: `
      <p>Xin chào${toName ? ` <b>${escapeHtml_(toName)}</b>` : ''},</p>
      <p>Phòng <b>Mua hàng Garena VN</b> xin cảm ơn bạn đã phối hợp và hoàn tất đơn hàng
      ${tenDuAn ? `thuộc dự án <b>${escapeHtml_(tenDuAn)}</b>` : ''}.<br>
      Nhằm nâng cao chất lượng quy trình mua sắm và dịch vụ, chúng tôi mong nhận được đánh giá từ bạn.</p>
      ${table ? `<div style="margin:12px 0">${table}</div>` : ''}
      <p>Vui lòng chọn mức đánh giá phù hợp theo số sao bên dưới (1–5 sao).<br>
      Mọi phản hồi của bạn sẽ giúp Phòng Mua hàng cải thiện và phục vụ tốt hơn trong các đơn hàng tiếp theo.</p>
      ${buildRatingCTA_(ma, toEmail, tenDuAn)}
    `
  });

  const subject = formatEmailSubject(CONFIG.EMAIL_SUBJECT_SURVEY, ma, tenDuAn);
  const ccList  = mergeCc_(extraCc);
  const thread  = findThreadForOrder_(ma, subject, toEmail);
  sendEmailToInThread_(thread, toEmail, subject, body, ccList);

  logHistorySafe_(ma, toName || '', toEmail, tenDuAn || '', 'GỬI ĐÁNH GIÁ', 'ĐÃ GỬI', '');
}
function guiEmailBanGiao_(toEmail, ma, tenDuAn, toName, extraCc) {
  const summaryBlock = buildHandoverHeroStrip_(ma);
  const groupedHandover = buildVendorGroupedCards_(ma, 'handover');

  const handoverActionBox = `
    <div style="
      margin:14px 0 18px 0;
      padding:14px 16px;
      border:1px solid #e5e7eb;
      background:#fcfcfd;
      border-radius:12px;
    ">
      <div style="
        font-size:13px;
        color:#475569;
        line-height:1.65;
        margin-bottom:12px;
      ">
        Vui lòng đối chiếu nhanh hàng hóa thực nhận trước khi xác nhận bàn giao.
      </div>

      <div style="text-align:center;">
        ${buildHandoverCTA_(ma, toEmail, tenDuAn)}
      </div>
    </div>
  `;

  const body = buildEmailCard({
    title: CONFIG.EMAIL_TITLE_HANDOVER || 'BÀN GIAO ĐƠN HÀNG',
    lead: tenDuAn ? `Dự án: <b>${escapeHtml_(tenDuAn)}</b>` : '',
    innerHTML: `
      <div style="font-size:14px;line-height:1.7;color:#111827;">
        <p>Xin chào${toName ? ` <b>${escapeHtml_(toName)}</b>` : ''},</p>

        <p style="margin-bottom:14px;">
          Phòng <b>Mua hàng Garena VN</b> gửi đến bạn thông tin <b>bàn giao đơn hàng</b>
          ${tenDuAn ? `thuộc dự án <b>${escapeHtml_(tenDuAn)}</b>` : ''}.
        </p>

        ${summaryBlock}

        ${handoverActionBox}

        ${groupedHandover}
      </div>
    `
  });

  const subject = formatEmailSubject(CONFIG.EMAIL_SUBJECT_HANDOVER, ma, tenDuAn);
  const ccList  = mergeCc_(extraCc);
  const thread  = findThreadForOrder_(ma, subject, toEmail);
  sendEmailToInThread_(thread, toEmail, subject, body, ccList);

  try {
    const markRes = markDaBanGiaoByMa_(ma, new Date());
    if (!markRes.success) {
      Logger.log("markDaBanGiaoByMa_ warning in guiEmailBanGiao_: " + markRes.message);
    }
  } catch (err) {
    Logger.log("markDaBanGiaoByMa_ error in guiEmailBanGiao_: " + err);
  }

  logHistorySafe_(ma, toName || '', toEmail, tenDuAn || '', 'GỬI BÀN GIAO', 'ĐÃ GỬI', '');
}

function guiEmailNhacXuatKho_(toEmail, ma, tenDuAn, toName, trangThaiNhapKho, extraCc) {
  if (!toEmail) throw new Error("Thiếu email người nhận thông báo nhập kho.");
  const esc = escapeHtml_;

  const tableHtml = (typeof buildOrderTableHTML_WH_ === 'function')
    ? (buildOrderTableHTML_WH_(ma) || "")
    : "";

  const body = buildEmailCard({
    title: CONFIG.EMAIL_TITLE_WH || "THÔNG BÁO HÀNG ĐÃ NHẬP KHO",
    lead:  tenDuAn ? `Dự án: <b>${esc(tenDuAn)}</b>` : "",
    innerHTML: `
      <p>Xin chào${toName ? ` <b>${esc(toName)}</b>` : ""},</p>
      <p>Phòng <b>Mua hàng Garena VN</b> xin thông tin đến bạn rằng đơn hàng có mã
      <b>${esc(ma)}</b>${tenDuAn ? ` thuộc dự án <b>${esc(tenDuAn)}</b>` : ""} đã được ghi nhận
      ở trạng thái <b>${esc(trangThaiNhapKho || "Đã nhập kho")}</b>.</p>

      <p>Khi có nhu cầu xuất hàng, bạn vui lòng gửi yêu cầu qua form sau:</p>

      <p>
        <a href="https://gigi.garena.vn/form/38" target="_blank" rel="noopener">
          https://gigi.garena.vn/form/38
        </a>
      </p>

      ${tableHtml
        ? `<p><b>Danh sách hàng hoá trong đơn:</b></p>${tableHtml}`
        : ""
      }

      <p>Một số gợi ý xử lý:</p>
      <ul>
        <li>Kiểm tra lại số lượng &amp; chủng loại hàng đã nhập kho.</li>
        <li>Trao đổi với bộ phận Kho / PM phụ trách về kế hoạch sử dụng hàng.</li>
      </ul>

      <p>Trân trọng,<br/>
      Phòng Mua hàng Garena VN</p>
    `
  });

  const subjectTpl = CONFIG.EMAIL_SUBJECT_WH ||
    "[Garena Purchasing] Thông báo hàng đã nhập kho $ma - $duan";
  const subject = formatEmailSubject(subjectTpl, ma, tenDuAn);

  const ccList = mergeCc_(extraCc);  // CC cố định + CC thêm
  GmailApp.sendEmail(toEmail, subject, "", {
    htmlBody: body,
    cc: ccList,
    name: "Phòng Mua Hàng Garena VN"
  });

  logHistorySafe_(ma, toName || '', toEmail, tenDuAn || '',
    'THÔNG BÁO HÀNG ĐÃ NHẬP KHO', 'ĐÃ GỬI', '');
}


/** ============ MAIL BUILDERS ============ **/
// Đừng override phiên bản buildEmailCard có LOGO đã định nghĩa ở trên
if (typeof buildEmailCard !== 'function') {
  function buildEmailCard({ title, lead, innerHTML }) {
    const width = CONFIG.EMAIL_MAX_WIDTH || 1100;
    return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:${width}px;margin:auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:18px">
      <h2 style="margin:0 0 6px 0;color:#0f172a;font-weight:600">${title}</h2>
      ${lead ? `<p style="margin:0 0 10px 0;color:#334155">${lead}</p>` : ""}
      <div>${innerHTML || ""}</div>
    </div>`;
  }
}


/************************************************************
 * MAINMERGED.GS — PHẦN 3: WEBAPP ROUTER (GET/POST + FORMS)
 * Tham chiếu logic & UI xác nhận/đánh giá/từ chối/bàn giao: nguồn gốc WebApp.gs
 ************************************************************/

/* ===== Helpers số & VAT & format (theo bản gốc) ===== */
function _toNumber_(v) {
  if (typeof v === 'number') return v;
  const s = String(v || '').replace(/\s/g, '').replace(/\./g, '').replace(/,/g, '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}
function _toVatRate_(v) {
  let r = _toNumber_(v);
  if (r > 1.5) r = r / 100;   // 8 -> 0.08
  if (r < 0) r = 0;
  return r;
}
function _rowTotal_(soLuong, donGia, vat) {
  const sl = Math.max(0, _toNumber_(soLuong));
  const dg = Math.max(0, _toNumber_(donGia));
  const v  = _toVatRate_(vat);
  return Math.round(sl * dg * (1 + v)); // VND
}
function _fmtVND_(n) { return Math.round(_toNumber_(n)).toLocaleString('vi-VN'); }
function _fmtPct_(v) { return Math.round(_toVatRate_(v) * 100) + '%'; }
function formatPaymentTerm_(val) {
  if (val === null || val === undefined || val === '') {
    return "Thanh toán 100% sau khi nhận hàng";
  }

  let percent = 0;

  if (typeof val === 'number') {
    if (val <= 1) {
      percent = Math.round(val * 100);
    } else {
      percent = Math.round(val);
    }
  } else {
    let s = String(val).trim();

    if (s.includes('%')) {
      percent = parseInt(s.replace('%', '').trim(), 10);
    } else {
      percent = parseFloat(s);

      if (percent <= 1) {
        percent = Math.round(percent * 100);
      } else {
        percent = Math.round(percent);
      }
    }
  }

  if (!isNaN(percent) && percent > 0 && percent < 100) {
    const remain = 100 - percent;
    return `Tạm ứng ${percent}%, thanh toán ${remain}% sau khi nhận hàng`;
  }

  if (percent === 100) {
    return "Thanh toán 100% trước khi giao hàng";
  }

  return "Thanh toán 100% sau khi nhận hàng";
}
/******************** ROUTER ********************/
function procureHandleWebApp_() {
  return HtmlService
    .createHtmlOutputFromFile('Procureos_app_v5')
    .setTitle('ProcureOS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doGet(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  const action = String(p.action || '').toLowerCase();
 
  // ── Buyer webapp (ProcureOS) — KHÔNG THAY ĐỔI ──
  if (action === 'procureos' || !action) {
    return procureHandleWebApp_();
  }
 
  // ── ✅ MỚI: Product Catalog cho User ──
  if (action === 'catalog') {
    // Kiểm tra authorization trước khi serve app
    // Nếu user chưa cấp quyền Sheets → trả trang redirect OAuth (giống luồng email confirm)
    const authInfo = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    if (authInfo.getAuthorizationStatus() === ScriptApp.AuthorizationStatus.REQUIRED) {
      const authUrl = authInfo.getAuthorizationUrl();
      const html = `<!DOCTYPE html><html lang="vi"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Product Catalog – Cấp quyền</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',sans-serif;background:#07090f;display:flex;align-items:center;justify-content:center;min-height:100vh}
  .card{background:#0d1420;border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:48px 52px;width:400px;max-width:93vw;text-align:center}
  .logo{width:60px;height:60px;background:linear-gradient(135deg,#3b82f6,#6366f1);border-radius:18px;display:grid;place-items:center;font-size:22px;font-weight:800;color:#fff;margin:0 auto 22px;box-shadow:0 8px 24px rgba(99,102,241,.42)}
  h1{font-size:20px;font-weight:800;color:#dde8f8;margin-bottom:6px}
  p{font-size:13px;color:#7a8fa8;line-height:1.6;margin-bottom:28px}
  a.btn{display:inline-block;padding:11px 28px;background:#3b82f6;color:#fff;border-radius:8px;font-size:14px;font-weight:700;text-decoration:none;box-shadow:0 4px 14px rgba(59,130,246,.4);transition:.15s}
  a.btn:hover{background:#2563eb}
  .note{font-size:11.5px;color:#334155;margin-top:18px;line-height:1.5}
</style></head><body>
<div class="card">
  <div class="logo">G</div>
  <h1>Product Catalog</h1>
  <p>Garena Purchasing VN<br><br>Tài khoản của bạn cần cấp quyền truy cập Google Sheets để sử dụng ứng dụng này.</p>
  <a class="btn" href="${authUrl}" target="_top">🔑 Cấp quyền truy cập</a>
  <div class="note">Sau khi cấp quyền, bạn sẽ được chuyển về trang này tự động.</div>
</div></body></html>`;
      return HtmlService.createHtmlOutput(html)
        .setTitle('Product Catalog – Cấp quyền')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    return HtmlService
      .createHtmlOutputFromFile('ProductCatalog_User')
      .setTitle('Danh mục sản phẩm – Garena VN')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
 
  // ── Email form actions — KHÔNG THAY ĐỔI ──
  if (action === 'xacnhan')    return handleXacNhan(e);
  if (action === 'danhgia')    return handleDanhGiaForm(e);
  if (action === 'tuchoi')     return handleTuChoiForm(e);
  if (action === 'bangiao')    return handleBanGiaoForm(e);
  if (action === 'updateitem') return handleUpdateItemForm(e);
  if (action === 'track')      return handleTrackOrder(e);
  if (action === 'req') { return reqFormServe_(); }

  // ── ✅ MỚI: Dashboard thống kê ──
  if (action === 'dashboard') {
    return HtmlService
      .createHtmlOutputFromFile('Dashboard')
      .setTitle('Dashboard – Garena Purchasing')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  return HtmlService.createHtmlOutput('❌ Giá trị action không hợp lệ.');
}


function doPost(e){
  const p = e?.parameter || {};
  const action = (p.action || "").toLowerCase();

  if (action === "danhgia") return handleDanhGiaSubmit(e);
  if (action === "tuchoi")  return handleTuChoiSubmit(e);
  if (action === "bangiao") return handleBanGiaoSubmit(e);
  if (action === "updateitem") return handleUpdateItemSubmit(e);

  // GÓI 1 V4

  return HtmlService.createHtmlOutput("❌ Thiếu hoặc sai action.");
}
const GARENA_UI = {
  LOGO: "https://i.pinimg.com/originals/5b/93/4b/5b934b6173899b4c001ae6a4d3b11378.png", // có thể thay bằng logo nội bộ
  THEME: { bg:"#f6f9fc", card:"#ffffff", text:"#111827", border:"#e5e7eb", primary:"#e11d48" } // đỏ chủ đạo
};

function garenaFrame_(title, subtitle, innerHTML){
  const T = GARENA_UI.THEME;
  return HtmlService.createHtmlOutput(`
    <div style="background:${T.bg};min-height:100vh;padding:24px 12px;font-family:Inter,Arial,sans-serif;color:${T.text}">
      <div style="max-width:${CONFIG.EMAIL_MAX_WIDTH}px;margin:0 auto">
        <div style="text-align:center;margin-bottom:16px">
          <img src="${GARENA_UI.LOGO}" alt="Garena" style="height:36px;opacity:.95">
          <div style="font-size:12px;color:#6b7280;margin-top:4px">Purchasing Viet Nam</div>
        </div>
        <div style="background:${T.card};border:1px solid ${T.border};border-radius:12px;padding:22px 22px 18px;overflow:hidden">
          <h2 style="margin:0 0 4px 0;text-align:center">${title||""}</h2>
          ${subtitle?`<p style="text-align:center;color:#6b7280;margin:0 0 14px 0">${subtitle}</p>`:""}
          <div style="overflow-x:auto">
            ${innerHTML||""}
          </div>
        </div>
      </div>
    </div>
  `)
  .setTitle(title || "Garena Purchasing")
  .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


/******************** HELPERS CHUNG ********************/
function normalize(str){ return str?.toString().trim().replace(/\s/g, ""); }
function getActorEmail_(){ return Session.getActiveUser().getEmail() || ""; }  // WebApp deploy "Execute as: User accessing"
// Loại mail để gom luồng
const MAIL_TYPES = { CONFIRM: 'CONFIRM', HANDOVER: 'HANDOVER', SURVEY: 'SURVEY' };

// Subject đúng theo CONFIG cho từng loại
function getSubjectByType_(type, ma, tenDuAn) {
  switch (type) {
    case MAIL_TYPES.HANDOVER:
      return getSubjectForHandover_(ma, tenDuAn);
    case MAIL_TYPES.SURVEY:
      return getSubjectForSurvey_(ma, tenDuAn); // (hàm này bạn vừa thêm ở bước trước)
    case MAIL_TYPES.CONFIRM:
    default:
      return getSubjectFor_(ma, tenDuAn);
  }
}

function getSubjectFor_(ma, tenDuAn){
  let tpl = "Yêu cầu xác nhận – $ma"; // fallback
  try { if (typeof CONFIG === 'object' && CONFIG.EMAIL_SUBJECT_CONFIRM) tpl = CONFIG.EMAIL_SUBJECT_CONFIRM; } catch(e){}
  return String(tpl).replace("$ma", ma || "").replace("$duan", tenDuAn || "");
}
function getSubjectForSurvey_(ma, tenDuAn){
  let tpl = null;
  try { if (typeof CONFIG === 'object') tpl = (CONFIG.EMAIL_SUBJECT_SURVEY || CONFIG.EMAIL_SUBJECT_CONFIRM); } catch(e){}
  if (!tpl) tpl = "Khảo sát đánh giá đơn hàng – $ma"; // fallback
  return String(tpl).replace("$ma", ma || "").replace("$duan", tenDuAn || "");
}
function getSubjectForHandover_(ma, tenDuAn){
  let tpl = null;
  try { if (typeof CONFIG === 'object') tpl = (CONFIG.EMAIL_SUBJECT_HANDOVER || CONFIG.EMAIL_SUBJECT_CONFIRM); } catch(e){}
  if (!tpl) tpl = "Cập nhật bàn giao – $ma";
  return String(tpl).replace("$ma", ma || "").replace("$duan", tenDuAn || "");
}
function findThread_(email, subject, ma){
  const q1 = 'to:"'+email.replace(/"/g,'\\"')+'" subject:"'+subject.replace(/"/g,'\\"')+'"';
  let t = GmailApp.search(q1);
  if (t && t.length) return t[0];
  const q2 = 'to:"'+email.replace(/"/g,'\\"')+'" subject:"'+String(ma).replace(/"/g,'\\"')+'"';
  t = GmailApp.search(q2);
  return (t && t.length) ? t[0] : null;
}
function escapeHtml_(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function buildReplyCard_(title, innerHTML){
  if (typeof buildEmailCard === 'function') return buildEmailCard({ title: title, lead: "", innerHTML: innerHTML });
  return (
    '<div style="font-family:Arial,sans-serif;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:18px;">' +
      '<h3 style="margin:0 0 8px 0;">'+title+'</h3>' + innerHTML +
    '</div>'
  );
}
/** 
 * Kiểm tra trạng thái TIEN_TRINH có phải "Đã nhận hàng" hay không 
 * (bỏ dấu / hoa thường / khoảng trắng linh hoạt)
 */
/** Kiểm tra TIEN_TRINH có phải "Đã nhận hàng" (bỏ dấu, bỏ ký tự lạ) */
function isDaNhanHang_(val) {
  if (!val) return false;
  let s = String(val)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // bỏ dấu tiếng Việt

  // Chuẩn hóa riêng chữ "đ" -> "d" (nếu còn sót)
  s = s.replace(/đ/g, "d");

  // Bỏ bớt ký tự đặc biệt (emoji, icon...), gom khoảng trắng
  s = s.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  // Chấp nhận các biến thể: "da nhan hang", "da nhan hang kho", ...
  return s.indexOf("da nhan hang") !== -1;
}

/** Kiểm tra NHAP_KHO có phải "Đã nhập kho" (bỏ dấu, bỏ ký tự lạ) */
function isDaNhapKho_(val) {
  if (!val) return false;
  let s = String(val)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // bỏ dấu tiếng Việt

  // Chuẩn hóa riêng chữ "đ" -> "d" (nếu còn sót)
  s = s.replace(/đ/g, "d");

  // Bỏ bớt ký tự đặc biệt (emoji, icon...), gom khoảng trắng
  s = s.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  // Chấp nhận các biến thể: "da nhap kho", "da nhap kho hang", ...
  return s.indexOf("da nhap kho") !== -1;
}
// Chuẩn hoá text tiếng Việt: bỏ dấu, đưa về thường, bỏ ký tự lạ
function normalizeText_(val) {
  if (!val) return "";
  let s = String(val)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // bỏ dấu

  s = s.replace(/đ/g, "d");
  s = s.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  return s;
}

// Đã thanh toán toàn bộ?
// - "Đã thanh toán"      -> HOÀN TẤT
// - "Đã thanh toán đợt 1", "Đã thanh toán đợt 2" -> CHƯA HOÀN TẤT
function isDaThanhToan_(val) {
  const s = normalizeText_(val);
  if (!s) return false;

  // Nếu có chữ "da thanh toan dot" thì coi là thanh toán từng đợt => chưa xong
  if (s.indexOf("da thanh toan dot") !== -1) return false;

  // Còn lại "da thanh toan", "da thanh toan xong", ... => hoàn tất
  return s.indexOf("da thanh toan") !== -1;
}

// Đã nhận hàng (tiến trình)?
function isDaNhanHang_(val) {
  const s = normalizeText_(val);
  // chấp nhận "da nhan hang", "da nhan hang tai kho", ...
  return s.indexOf("da nhan hang") !== -1;
}

// Tiến trình coi như đã xong (không cần nhắc nữa)
function isTrangThaiHoanTat_(tienTrinhVal) {
  if (!tienTrinhVal) return false;
  return isDaNhanHang_(tienTrinhVal) || isDaThanhToan_(tienTrinhVal);
}


/** Gửi email và cố định vào đúng thread (nếu có) bằng Gmail Advanced Service */
function sendInSameThread_(toEmail, subject, htmlBody, cc, threadOrNull) {
  // Thử gửi bằng Gmail API để gộp luồng chắc chắn
  try {
    const payload = makeRawEmailPayload_(toEmail, cc || "", subject, htmlBody, threadOrNull);
    // Cần bật Advanced Gmail Service: Services > Gmail API (v2) > Enable
    Gmail.Users.Messages.send(payload, 'me');
    return;
  } catch (e) {
    // Fallback an toàn: vẫn đảm bảo đúng người nhận & subject
    GmailApp.sendEmail(toEmail, subject, '', { htmlBody: htmlBody, cc: cc || '' });
  }
}
// Lấy Message-ID từ message resource (Gmail Advanced Service)
function _getMessageIdFromApi_(msgResource) {
  try {
    const meta = Gmail.Users.Messages.get('me', msgResource.id, { format:'metadata', metadataHeaders:['Message-ID','Message-Id'] });
    const h = (meta.payload && meta.payload.headers || []).find(x => /message-id/i.test(x.name));
    return h ? h.value : null;
  } catch(_) { return null; }
}

/**
 * Gửi email vào thread hợp nhất theo MÃ + LOẠI.
 * - toEmail: người nhận (requester)
 * - type: MAIL_TYPES.CONFIRM | HANDOVER | SURVEY
 */
function sendUnifiedThread_(type, toEmail, ma, tenDuAn, htmlBody, cc) {
  const subject = getSubjectByType_(type, ma, tenDuAn);

  // 1) Lấy threadId/rootMsgId đã lưu theo MA + TYPE
  let { threadId, rootMsgId } = getThreadByType_(ma, type);

  // 2) Nếu chưa có, thử tìm theo subject + toEmail
  let thread = null;
  if (!threadId) {
    thread = findThread_(toEmail, subject, ma);
    if (thread) {
      threadId = thread.getId();
      const last = thread.getMessages().slice(-1)[0];
      const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
      if (msgId && !rootMsgId) rootMsgId = msgId;
    }
  }

  // 3) Dựng raw RFC822 với In-Reply-To/References (nếu có rootMsgId)
  const headers = [
    `To: ${toEmail}`,
    cc ? `Cc: ${cc}` : null,
    `Subject: ${_encodeHeaderUTF8_(subject)}`,
     `MIME-Version: 1.0`,
     `Content-Type: text/html; charset=UTF-8`,
     rootMsgId ? `In-Reply-To: ${rootMsgId}` : null,
     rootMsgId ? `References: ${rootMsgId}` : null
  ].filter(Boolean);

  const raw = headers.join('\r\n') + '\r\n\r\n' + htmlBody;
  const rawB64 = Utilities.base64EncodeWebSafe(Utilities.newBlob(raw).getBytes()).replace(/=+$/,'');
  const payload = { raw: rawB64 };
  if (threadId) payload.threadId = threadId;

  // 4) Gửi bằng Gmail API (gom luồng chuẩn); fallback GmailApp nếu chưa bật API
  try {
    const sent = Gmail.Users.Messages.send(payload, 'me'); // cần bật Advanced Gmail Service
    // Lần đầu chưa có rootMsgId → lấy và lưu lại
    if (!rootMsgId) {
      const mid = _getMessageIdFromApi_(sent);
      saveThreadByType_(ma, type, { threadId: sent.threadId, rootMsgId: mid });
    } else if (!threadId) {
      // Có rootMsgId mà chưa có threadId → lưu threadId vừa gửi
      saveThreadByType_(ma, type, { threadId: sent.threadId });
    }
  } catch (e) {
    // Fallback: vẫn đúng người nhận nhưng có thể không dính luồng
    GmailApp.sendEmail(toEmail, subject, '', { htmlBody: htmlBody, cc: cc || '' });
  }
}

/** Tạo raw RFC822 + gắn In-Reply-To/References từ message cũ nếu có */
function makeRawEmailPayload_(to, cc, subject, html, thread) {
  const nl = "\r\n";
  const headers = [
    `To: ${to}`,
    cc ? `Cc: ${cc}` : null,
    `Subject: ${_encodeHeaderUTF8_(subject)}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset=UTF-8`
  ].filter(Boolean);

  if (thread) {
    const msgs = thread.getMessages();
    const last = msgs && msgs.length ? msgs[msgs.length - 1] : null;
    const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
    if (msgId) {
      headers.push(`In-Reply-To: ${msgId}`);
      headers.push(`References: ${msgId}`);
    }
  }

  const raw = headers.join(nl) + nl + nl + html;
  const encoded = Utilities.base64EncodeWebSafe(Utilities.newBlob(raw).getBytes()).replace(/=+$/,'');
  const payload = { raw: encoded };
  if (thread) payload.threadId = thread.getId(); // ép dính vào thread phía người gửi
  return payload;
}



function _getDataSheet_(){ return _getSheet_(CONFIG.SHEET_DATA); }                            // alias để tương thích bản gốc
function _headers__R3_(sh){ return _headers_(sh); }                                           // dùng helper từ Phần 1
function _findColByHeader__R3_(headers, cands){ return _findCol_(headers, cands); }           // dùng helper từ Phần 1

/* ---------- Dựng bảng HTML cho web (tính Tổng tiền tự động) ---------- */
function buildConfirmTableForWeb_(ma){
  try{
    const ss = (function(){ try { var _a=SpreadsheetApp.getActiveSpreadsheet(); var _id=String((PUR_BACKEND&&PUR_BACKEND.SPREADSHEET_ID)||''); if(!_id||_id===_a.getId()) return _a; try{return SpreadsheetApp.openById(_id);}catch(_){return _a;} } catch(_){} return SpreadsheetApp.openById(PUR_BACKEND.SPREADSHEET_ID||''); })();
const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
if (!sh) return "";
const headers = _headers_(sh);
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2) return "";

    // Tìm các cột dữ liệu cần tính toán
    const cMa  = CONFIG.COL_MA   || _findCol_(headers, ['mã đơn hàng','ma don hang','mã','ma','order code']);
    const cSL  = CONFIG.COL_SL   || _findCol_(headers, ['số lượng','so luong','sl','qty','quantity']);
    const cGia = CONFIG.COL_DON_GIA || _findCol_(headers, ['đơn giá','don gia','unit price']);
    const cVAT = CONFIG.COL_VAT  || _findCol_(headers, ['vat','thuế suất','thue suat','tax']);

    const heads = CONFIG.DETAIL_HEADERS || ["LOAI_HH","SO_LUONG","DON_GIA","VAT","TONG_TIEN","NCC","FILE_BG","MASTER_CONTRACT"];
    const idxMap = heads.map(h=>{ const col = _findCol_(headers, [h]); return col ? (col-1) : null; });

    const values = sh.getRange(2,1,lastRow-1,lastCol).getValues();
    const rows = values.filter(r => String(r[cMa-1]).trim() === String(ma).trim());
    if (!rows.length) return "";

    let html = `<div style="overflow-x:auto"><table role="grid" cellspacing="0" cellpadding="0"
  style="width:100%;max-width:${CONFIG.EMAIL_MAX_WIDTH}px;margin:auto;border-collapse:collapse;
         font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">`;

html += `<thead><tr>${
  heads.map(h=>{
    const w = _colWidthFor_(h);
    return `<th style="padding:12px 14px;background:#f5f7fa;border:1px solid #eef0f3;border-bottom-color:#e5e7eb;
                     font-weight:600;text-align:${_isNumericCol_(h)?'right':'left'};
                     white-space:nowrap;width:${w}">${_displayLabel_(h)}</th>`;
  }).join("")
}</tr></thead><tbody>`;

    rows.forEach(row=>{
  html += `<tr style="background:#fff">`;
  heads.forEach((h, j)=>{
        let content = "";
        if (_normHeader_(h)==='tổng tiền'){
          const sl  = cSL  ? row[cSL-1]  : 0;
          const gia = cGia ? row[cGia-1] : 0;
          const vat = cVAT ? row[cVAT-1] : 0;
          content = _fmtVND_(_rowTotal_(sl, gia, vat));
        } else if (_normHeader_(h).includes('thuế') || _normHeader_(h) === 'vat' || _normHeader_(h) === 'vat (%)') {
  const vat = cVAT ? row[cVAT-1] : 0;
  content = _fmtPct_(vat);
} else {
          const srcIdx0 = idxMap[j];
          let val = (srcIdx0!=null) ? row[srcIdx0] : "";
          if (typeof val === 'number') val = _fmtVND_(val);
          if (["file bg","file_bg","master contract","master_contract"].includes(_normHeader_(h))){
  const s = String(val||"").trim();
  if (/^https?:\/\//i.test(s)) {
    val = `<a href="${s}" target="_blank" style="display:inline-block;padding:6px 10px;border:1px solid #e5e7eb;border-radius:8px;text-decoration:none;font-size:13px;">Link</a>`;
  }
}
          content = val ?? "";
        }
        const alignRight = _isNumericCol_(h);
    const w = _colWidthFor_(h);
    html += `<td style="padding:12px 14px;border-bottom:1px dashed #e5e7eb;
                       text-align:${alignRight?'right':'left'};vertical-align:top;
                       white-space:${alignRight?'nowrap':'normal'};width:${w}">${content}</td>`;
  });
  html += `</tr>`;
});
html += `</tbody></table></div>`;
    return html;
  }catch(_){ return ""; }
}

// Chỉ liên quan đến việc gửi mail từ người bấm — KHÔNG đổi logic khác
function requireExecuteAsUser_() {
  // KHÔNG được tự gọi lại chính nó!
  var active    = Session.getActiveUser().getEmail() || '';
  var effective = Session.getEffectiveUser().getEmail() || '';

  // Chỉ nhắc cấu hình, không chặn GET form; chỉ chặn khi submit (đã dùng ở handleBanGiaoSubmit)
  if (!active || active !== effective) {
    throw new Error(
      'WebApp chưa chạy với quyền "User accessing". ' +
      'Vào Deploy → Manage deployments → Edit → ' +
      'Execute as: **User accessing the web app** và Access: **Anyone in garena.vn**.'
    );
  }
}


/******************** NHẮC NHỞ & XÁC NHẬN TIẾP TỤC (LẦN 2) ********************/
const REPLY_TYPES = {
  XAC_NHAN : "PHẢN HỒI XÁC NHẬN",
  DANH_GIA : "PHẢN HỒI ĐÁNH GIÁ",
  TU_CHOI  : "PHẢN HỒI TỪ CHỐI",
  BAN_GIAO : "PHẢN HỒI BÀN GIAO",
};

function _getHistorySheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const shName = (typeof CONFIG==='object' && CONFIG.SHEET_HISTORY) ? CONFIG.SHEET_HISTORY : "LỊCH SỬ GỬI ĐƠN";
  return ss.getSheetByName(shName);
}
function _getHistoryCount_(ma, loaiEmail){
  const sh = _getHistorySheet_();
  if (!sh) return { count: 0, lastTime: null };
  const data = sh.getDataRange().getValues();
  let count = 0, lastTime = null;
  for (let i=1;i<data.length;i++){
    const row = data[i];
    const maCell = row[1]; // "Mã đơn hàng"
    const loai   = row[5]; // "Loại email"
    const time   = row[0]; // "Thời gian"
    if (normalize(maCell) === normalize(ma) && String(loai||"").toLowerCase() === String(loaiEmail||"").toLowerCase()){
      count++;
      if (time && (!lastTime || new Date(time) > new Date(lastTime))) lastTime = time;
    }
  }
  return { count: count, lastTime: lastTime };
}
function _renderConfirmPage_({method, action, title, message, hidden}){
  const urlSelf = ScriptApp.getService().getUrl();
  const esc = escapeHtml_;
  const inputs = Object.keys(hidden||{}).map(k=>`<input type="hidden" name="${esc(k)}" value="${esc(hidden[k])}">`).join("");
  return HtmlService.createHtmlOutput(`
    <div style="font-family:Inter,Arial,sans-serif;max-width:720px;margin:28px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px">
      <h2 style="margin:0 0 8px 0">${esc(title||"Xác nhận thao tác")}</h2>
      <p style="color:#6b7280">${message||"Bạn đã từng gửi phản hồi cho đơn này. Tiếp tục?"}</p>
      <form method="${method||'post'}" action="${urlSelf}" target="_top" style="margin-top:12px">
        ${inputs}
        <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer">Tiếp tục gửi</button>
        <a href="about:blank" style="margin-left:12px;color:#6b7280;text-decoration:none">Huỷ</a>
      </form>
    </div>
  `).setTitle("Xác nhận tiếp tục");
}

/******************** 1) XÁC NHẬN (GET) ********************/
function handleXacNhan(e){
  const p = e?.parameter || {};
  const ma = p.ma;
  const email = getActorEmail_();
  let tenDuAn = p.tenDuAn || "";
  const confirmed = String(p.confirm||"") === '1';

  if (!ma || !email) return HtmlService.createHtmlOutput("❌ Thiếu mã đơn hàng hoặc email xác nhận.");

  const {count,lastTime} = _getHistoryCount_(ma, REPLY_TYPES.XAC_NHAN);
  if (!confirmed && count >= 1){
    const msg = `Hệ thống ghi nhận đã có <b>${count}</b> phản hồi "Xác nhận" cho mã <b>${escapeHtml_(ma)}</b>${lastTime?` (gần nhất: <i>${new Date(lastTime).toLocaleString()}</i>)`:''}.<br/>Bạn có chắc muốn gửi lần nữa?`;
    return _renderConfirmPage_({
      method: 'get',
      action: 'xacnhan',
      title: 'Phản hồi lần 2',
      message: msg,
      hidden: { action:'xacnhan', ma: ma, tenDuAn: tenDuAn, confirm: '1', rows: (p.rows || p.rowIndexes || '') }
    });
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // ProcureOS Mail Center: nếu CTA có rows=... thì chỉ dựng bảng phản hồi theo đúng các dòng đã chọn.
    // Không bọc handleXacNhan bằng wrapper để tránh lỗi đệ quy / Maximum call stack size exceeded.
    const __procRows = (typeof procureosParseRowsParam_ === 'function')
      ? procureosParseRowsParam_(p.rows || p.rowIndexes || '')
      : [];

    if (__procRows.length && typeof procureosSetSelectedEmailRows_ === 'function') {
      procureosSetSelectedEmailRows_(__procRows);
    }

    let htmlTable = buildConfirmTableForWeb_(ma);

    if (__procRows.length && typeof procureosClearSelectedEmailRows_ === 'function') {
      procureosClearSelectedEmailRows_();
    }

    // Fallback table (giữ nguyên hành vi nếu thiếu cấu hình)
    if (!htmlTable) {
      try {
        if (typeof buildOrderTableHTML_ === "function" && ma) {
          htmlTable = buildOrderTableHTML_(ma) || "";
        } else {
          const sheetDonHang = ss.getSheetByName("ĐƠN HÀNG");
          if (sheetDonHang) {
            const dataRange = sheetDonHang.getRange("C9:H" + sheetDonHang.getLastRow());
            const data = dataRange.getValues().filter(row => row[0] !== "");
            let t = "<table border='1' cellpadding='5' cellspacing='0' style='border-collapse:collapse;font-family:sans-serif;font-size:13px;'>";
            data.forEach(row => {
              t += "<tr>";
              row.forEach(cell => {
                let content = cell;
                let align = typeof cell === "number" ? "right" : "left";
                if (typeof cell === "number") {
                  content = (cell === 0.1 || cell === 0.05) ? (cell * 100).toFixed(0) + "%" : cell.toLocaleString("vi-VN");
                }
                t += `<td style="text-align:${align}">${content}</td>`;
              });
              t += "</tr>";
            });
            t += "</table>";
            htmlTable = t;
          }
        }
      } catch(_){ }
    }

    // Thử lấy tên dự án từ lịch sử nếu trống
    try {
      const sheetLichSu  = ss.getSheetByName(CONFIG.SHEET_HISTORY);
      if (sheetLichSu) {
        const dataLS = sheetLichSu.getDataRange().getValues();
        const idx = dataLS.findIndex((row, i) => i > 0 && normalize(row[1]) === normalize(ma));
        if (idx > -1) {
          if (!tenDuAn) tenDuAn = dataLS[idx][4] || "";
          const headers = sheetLichSu.getRange(1,1,1,sheetLichSu.getLastColumn()).getValues()[0].map(h => String(h||"").trim().toLowerCase());
          const colBy = (names)=>{
            const set = names.map(s=>s.toLowerCase());
            const i = headers.findIndex(h => set.includes(h));
            return i >= 0 ? i+1 : null;
          };
          const cEmail = colBy(["email xác nhận","email confirm","email xac nhan"]);
          const cTime  = colBy(["thời gian xác nhận","thời gian confirm","time confirm"]);
          const cStat  = colBy(["trạng thái","status"]);

          if (cEmail) sheetLichSu.getRange(idx+1, cEmail).setValue(email);
          if (cTime)  sheetLichSu.getRange(idx+1, cTime ).setValue(new Date());
          if (cStat)  sheetLichSu.getRange(idx+1, cStat ).setValue("ĐÃ XÁC NHẬN");
        }
      }
    } catch(_){ }

    const ccAll = buildCcAll_();

    const now = new Date();
const timeStr = now.toLocaleString();

const htmlBody = buildEmailCard({
  title: "XÁC NHẬN ĐƠN HÀNG",
  lead: tenDuAn ? `Dự án: <b>${escapeHtml_(tenDuAn)}</b>` : '',
  innerHTML: `

    <div style="font-size:14px;line-height:1.7;color:#111827;">

      <p>Đơn hàng <b>${escapeHtml_(ma)}</b> đã được xác nhận thành công.</p>

      <!-- ===== SUMMARY ===== -->
      <div style="
        margin:16px 0;
        padding:14px 16px;
        background:#f8fafc;
        border:1px solid #e5e7eb;
        border-radius:12px;
      ">
        <table style="width:100%;font-size:13px;">
          <tr>
            <td style="padding:6px 8px;color:#64748b;">Mã đơn hàng</td>
            <td style="padding:6px 8px;font-weight:600;">${escapeHtml_(ma)}</td>
          </tr>
          <tr>
            <td style="padding:6px 8px;color:#64748b;">Người xác nhận</td>
            <td style="padding:6px 8px;font-weight:600;">${escapeHtml_(email)}</td>
          </tr>
          <tr>
            <td style="padding:6px 8px;color:#64748b;">Thời gian xác nhận</td>
            <td style="padding:6px 8px;font-weight:600;">${timeStr}</td>
          </tr>
        </table>
      </div>

      <!-- ===== TABLE ===== -->
      <div style="margin:16px 0;">
        ${htmlTable || ''}
      </div>

      <!-- ===== STATUS ===== -->
      <div style="
        margin-top:16px;
        padding:14px 16px;
        border:1px solid #d1fae5;
        background:#ecfdf5;
        border-radius:12px;
      ">
        <div style="font-weight:700;color:#065f46;margin-bottom:6px;">
          Trạng thái
        </div>
        <div style="font-size:13px;color:#065f46;">
          Đơn hàng đã được requester xác nhận. Có thể tiến hành tạo PR và các bước tiếp theo trong quy trình mua sắm.
        </div>
      </div>

    </div>
  `
});

sendUnifiedThread_(MAIL_TYPES.CONFIRM, email, ma, tenDuAn, htmlBody, ccAll);

    const ten = resolveRecipientName_(ma, email);
logHistorySafe_(ma, ten, email, tenDuAn, REPLY_TYPES.XAC_NHAN, "ĐÃ XÁC NHẬN", "");

    const page = garenaFrame_("XÁC NHẬN ĐƠN HÀNG", tenDuAn || "", `
  <p>Đơn hàng${tenDuAn?` <strong>${escapeHtml_(tenDuAn)}</strong>`:""} với mã <strong>${escapeHtml_(ma)}</strong> đã được xác nhận bởi: <strong>${escapeHtml_(email)}</strong>.</p>
  ${htmlTable ? `<div style="margin-top:10px">${htmlTable}</div>` : ""}
  <div style="margin-top:10px;color:#6b7280;font-size:12px">Phản hồi của bạn đã được gửi vào luồng email.</div>
`);
return page;

  } catch (err) {
    return HtmlService.createHtmlOutput("❌ Lỗi xử lý: " + escapeHtml_(err.message));
  }
}

/******************** 2) ĐÁNH GIÁ (GET + POST) ********************/
function handleDanhGiaForm(e){
  const p = e?.parameter || {};
  const ma = (p.ma || "").trim();
  const tenDuAn = p.tenDuAn || "";
  const diem = parseInt(p.diem); // vẫn hỗ trợ link từ email có ?diem=...
  const email = p.email || "";   // hiển thị sơ bộ

  if (!ma) return HtmlService.createHtmlOutput("❌ Thiếu mã đơn hàng.");

  const urlSelf = ScriptApp.getService().getUrl();
  const esc = s => String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  const guide = `
    <div style="background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:12px;margin:10px 0;color:#334155;font-size:13px;line-height:1.6">
      <b>Cảm ơn bạn đã dành thời gian phản hồi.</b><br>
      Vui lòng chọn mức độ hài lòng cho từng hạng mục bên dưới (1–5 sao):<br>
      • 1 sao: Chưa hài lòng &nbsp;• 3 sao: Tạm được &nbsp;• 5 sao: Rất hài lòng<br>
      Bạn có thể để lại nhận xét ở cuối form để Phòng Mua hàng cải thiện tốt hơn.
    </div>
  `;

  const starGroup = (name, label) => `
    <div style="margin:8px 0 14px 0">
      <div style="font-weight:600;margin-bottom:6px">${esc(label)}</div>
      <div>
        ${[1,2,3,4,5].map(n => `
          <label style="margin-right:10px;cursor:pointer">
            <input type="radio" name="${name}" value="${n}" ${n===5?'checked':''}>
            ${"⭐".repeat(n)} <span style="opacity:.75">${n}/5</span>
          </label>
        `).join("")}
      </div>
    </div>
  `;

  const form = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:760px;margin:24px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:22px">
      <h2 style="margin:0 0 6px 0;text-align:center">Đánh giá đơn hàng</h2>
      <p style="margin:0 0 12px 0;text-align:center;color:#64748b">
        Mã: <b>${esc(ma)}</b>${tenDuAn?` &nbsp;•&nbsp; Dự án: <b>${esc(tenDuAn)}</b>`:""}
      </p>
      ${guide}
      <form method="post" action="${urlSelf}" target="_top" style="margin-top:10px">
        <input type="hidden" name="action" value="danhgia">
        <input type="hidden" name="ma" value="${esc(ma)}">
        <input type="hidden" name="tenDuAn" value="${esc(tenDuAn)}">

        ${starGroup("chatLuong", "Chất lượng")}
        ${starGroup("giaCa",     "Giá cả")}
        ${starGroup("giaoHang",  "Giao hàng")}
        ${starGroup("nhanSu",    "Nhân sự hỗ trợ")}

        <div style="margin:8px 0 12px 0">
          <div style="font-weight:600;margin-bottom:6px">Nhận xét chung (không bắt buộc)</div>
          <textarea name="ykien" rows="4" style="width:100%;box-sizing:border-box"></textarea>
        </div>

        <div style="margin-top:10px;text-align:center">
          <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer">
            Gửi đánh giá
          </button>
        </div>
      </form>
    </div>
  `;

  return HtmlService.createHtmlOutput(form).setTitle("Đánh giá đơn hàng");
}

function handleDanhGiaSubmit(e){
  const p = e?.parameter || {};
  const ma      = (p.ma || "").trim();
  const tenDuAn = p.tenDuAn || "";
  const email   = getActorEmail_(); // người bấm gửi
  const time    = new Date();

  // lấy điểm từng tiêu chí (mặc định 0 nếu thiếu)
  const chatLuong = parseInt(p.chatLuong, 10) || 0;
  const giaCa     = parseInt(p.giaCa, 10)     || 0;
  const giaoHang  = parseInt(p.giaoHang, 10)  || 0;
  const nhanSu    = parseInt(p.nhanSu, 10)    || 0;
  const ykien     = p.ykien || "";

  if (!ma) return HtmlService.createHtmlOutput("❌ Thiếu mã đơn hàng.");

  // xác nhận nếu gửi trùng nhiều lần (tái dùng cơ chế cũ)
  const confirmed = String(p.confirm||"") === '1';
  const {count,lastTime} = _getHistoryCount_(ma, REPLY_TYPES.DANH_GIA);
  if (!confirmed && count >= 1){
    const msg = `Đơn <b>${escapeHtml_(ma)}</b> đã có <b>${count}</b> phản hồi "Đánh giá"${lastTime?` (gần nhất: <i>${new Date(lastTime).toLocaleString()}</i>)`:''}.<br/>Bạn có muốn tiếp tục gửi lần nữa?`;
    return _renderConfirmPage_({
      method: 'post', action: 'danhgia', title: 'Phản hồi lần 2', message: msg,
      hidden: { action:'danhgia', ma: ma, tenDuAn: tenDuAn,
                chatLuong:String(chatLuong), giaCa:String(giaCa),
                giaoHang:String(giaoHang), nhanSu:String(nhanSu),
                ykien: ykien, confirm:'1' }
    });
  }

  // 1) Ghi vào sheet "Điểm đánh giá"
  const sh = ensureRatingSheet_();
  const avg = ((chatLuong + giaCa + giaoHang + nhanSu) / 4);
  sh.appendRow([
    time, ma, email, tenDuAn,
    chatLuong, giaCa, giaoHang, nhanSu,
    Number.isFinite(avg) ? Math.round(avg*100)/100 : 0,
    ykien
  ]);

  // 2) Gửi reply vào đúng luồng email (như cũ)
  try {
    const ccAll = buildCcAll_();
    
    const line = (label, val) => `<li><b>${escapeHtml_(label)}:</b> ${"⭐".repeat(val)} <span style="opacity:.7">${val}/5</span></li>`;
    const htmlBody = buildReplyCard_("PHẢN HỒI ĐÁNH GIÁ", `
      <p>Đã ghi nhận đánh giá cho đơn <strong>${escapeHtml_(ma)}</strong>${tenDuAn?` thuộc dự án <strong>${escapeHtml_(tenDuAn)}</strong>`:""}:</p>
      <ul>
        ${line("Chất lượng", chatLuong)}
        ${line("Giá cả",     giaCa)}
        ${line("Giao hàng",  giaoHang)}
        ${line("Nhân sự hỗ trợ", nhanSu)}
        <li><b>Trung bình:</b> ${avg.toFixed(2)}/5</li>
        <li><b>Thời gian:</b> ${time.toLocaleString()}</li>
        ${ykien ? `<li><b>Nhận xét:</b> ${escapeHtml_(ykien)}</li>` : ""}
      </ul>
    `);

    sendUnifiedThread_(MAIL_TYPES.SURVEY, email, ma, tenDuAn, htmlBody, ccAll);

  } catch (err) {
    Logger.log("Email reply error (rating): " + err);
  }

  // 3) Ghi “lịch sử gửi đơn” (giữ cơ chế cũ) → trạng thái hiển thị trung bình
  try {
    logHistorySafe_(ma, "", email, tenDuAn, REPLY_TYPES.DANH_GIA, `⭐ TB ${avg.toFixed(2)}/5`, ykien || "");
  } catch(_) {}

  // 4) Trả trang cảm ơn
  return garenaFrame_("Hoàn tất đánh giá", "", `
    <h3 style="color:green;margin:0 0 8px 0">✅ Cảm ơn bạn!</h3>
    <p>Đã ghi nhận đánh giá cho đơn <strong>${escapeHtml_(ma)}</strong>${tenDuAn?` – <strong>${escapeHtml_(tenDuAn)}</strong>`:""}.</p>
    <ul>
      <li><b>Chất lượng:</b> ${chatLuong}/5</li>
      <li><b>Giá cả:</b> ${giaCa}/5</li>
      <li><b>Giao hàng:</b> ${giaoHang}/5</li>
      <li><b>Nhân sự hỗ trợ:</b> ${nhanSu}/5</li>
      <li><b>Trung bình:</b> ${avg.toFixed(2)}/5</li>
      ${ykien ? `<li><b>Nhận xét:</b> ${escapeHtml_(ykien)}</li>` : ""}
    </ul>
  `);
}

/******************** 3) TỪ CHỐI (GET + POST) ********************/
function handleTuChoiForm(e){
  const ma = e?.parameter?.ma || "";
  const email = e?.parameter?.email || "";
  const tenDuAn = e?.parameter?.tenDuAn || "";

  const urlSelf = ScriptApp.getService().getUrl();
  const esc = s => String(s||"").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:720px;margin:28px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px">
    <h2 style="margin:0 0 12px 0">Từ chối đơn hàng</h2>
    <p>Mã đơn: <b>${esc(ma)}</b></p>
    ${tenDuAn ? `<p>Dự án: <b>${esc(tenDuAn)}</b></p>` : ""}
    <form method="post" action="${urlSelf}" target="_top" style="margin-top:12px">
      <input type="hidden" name="action" value="tuchoi"/>
      <input type="hidden" name="ma" value="${esc(ma)}"/>
      <input type="hidden" name="email" value="${esc(email)}"/>
      <input type="hidden" name="tenDuAn" value="${esc(tenDuAn)}"/>

      <label for="reason"><b>Lý do từ chối (bắt buộc)</b></label><br/>
      <textarea id="reason" name="reason" rows="6" style="width:100%;box-sizing:border-box;margin:8px 0" required></textarea>

      <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#ef4444;color:#fff;font-weight:700;cursor:pointer">
        Gửi lý do từ chối
      </button>
    </form>
  </div>`;
  return HtmlService.createHtmlOutput(html).setTitle("Từ chối đơn hàng");
}

function handleTuChoiSubmit(e){
  const p = e?.parameter || {};
  const ma      = (p.ma || "").trim();
  const email   = getActorEmail_();
  const tenDuAn = (p.tenDuAn || "").trim();
  const reason  = (p.reason || "").trim();
  const confirmed = String(p.confirm||"") === '1';

  if (!ma || !email || !reason) {
    return HtmlService.createHtmlOutput("❌ Thiếu mã đơn, email hoặc lý do từ chối.");
  }

  const {count,lastTime} = _getHistoryCount_(ma, REPLY_TYPES.TU_CHOI);
  if (!confirmed && count >= 1){
    const msg = `Đơn <b>${escapeHtml_(ma)}</b> đã có <b>${count}</b> phản hồi "Từ chối"${lastTime?` (gần nhất: <i>${new Date(lastTime).toLocaleString()}</i>)`:''}.<br/>Bạn có muốn tiếp tục gửi lần nữa?`;
    return _renderConfirmPage_({
      method:'post', action:'tuchoi', title:'Phản hồi lần 2', message: msg,
      hidden:{ action:'tuchoi', ma:ma, tenDuAn:tenDuAn, reason:reason, confirm:'1' }
    });
  }

  const subject = getSubjectFor_(ma, tenDuAn);
  const ccAll   = buildCcAll_();
  const th      = findThread_(email, subject, ma);

  const esc = escapeHtml_;
  const htmlBody = buildReplyCard_("TỪ CHỐI", `
    <p>Đơn <b>${esc(ma)}</b>${tenDuAn?` – <b>${esc(tenDuAn)}</b>`:""} đã <b>TỪ CHỐI</b>.</p>
    <p><b>Lý do:</b></p>
    <blockquote style="border-left:3px solid #ddd;padding-left:12px;color:#555;">${esc(reason)}</blockquote>
  `);

  sendInSameThread_(email, subject, htmlBody, ccAll, th);


  const ten = resolveRecipientName_(ma, email);
logHistorySafe_(ma, ten, email, tenDuAn, REPLY_TYPES.TU_CHOI, "ĐÃ TỪ CHỐI", reason || "");

  return garenaFrame_("ĐÃ GHI NHẬN TỪ CHỐI", "", `
  <p>Đơn <b>${esc(ma)}</b>${tenDuAn?` – <b>${esc(tenDuAn)}</b>`:""} đã <b>TỪ CHỐI</b>.</p>
  <p><b>Lý do:</b></p>
  <blockquote style="border-left:3px solid #ddd;padding-left:12px;color:#555;">${esc(reason)}</blockquote>
`);

}

/******************** 4) BÀN GIAO (GET + POST) ********************/
function handleBanGiaoForm(e){
  const ma = e?.parameter?.ma || "";
  const email = e?.parameter?.email || "";
  const tenDuAn = e?.parameter?.tenDuAn || "";

  const urlSelf = ScriptApp.getService().getUrl();
  const esc = s => String(s||"").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  let tableBG = buildHandoverTableForWeb_(ma);
  if (!tableBG) { try { if (typeof buildOrderTableHTML_BG_ === "function" && ma) { tableBG = buildOrderTableHTML_BG_(ma) || ""; } } catch(_) {} }

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:${CONFIG.EMAIL_MAX_WIDTH}px;margin:28px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px">
    <h2 style="margin:0 0 12px 0">Xác nhận bàn giao</h2>
    <p>Mã đơn: <b>${esc(ma)}</b></p>
    ${tenDuAn ? `<p>Dự án: <b>${esc(tenDuAn)}</b></p>` : ""}
    ${tableBG ? `<div style="margin:12px 0">${tableBG}</div>` : ""}
    <form method="post" action="${urlSelf}" target="_top" style="margin-top:12px">
      <input type="hidden" name="action" value="bangiao"/>
      <input type="hidden" name="ma" value="${esc(ma)}"/>
      <input type="hidden" name="email" value="${esc(email)}"/>
      <input type="hidden" name="tenDuAn" value="${esc(tenDuAn)}"/>

      <div style="margin:8px 0">
        <label><b>Trạng thái</b></label><br/>
        <label><input type="radio" name="status" value="full" checked> Đã nhận đầy đủ</label>&nbsp;&nbsp;
        <label><input type="radio" name="status" value="partial"> Nhận thiếu / có vấn đề</label>
      </div>

      <label for="note"><b>Ghi chú (không bắt buộc)</b></label><br/>
      <textarea id="note" name="note" rows="4" style="width:100%;box-sizing:border-box;margin:8px 0"></textarea>

      <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer">
        Xác nhận bàn giao
      </button>
    </form>
  </div>`;
  return HtmlService.createHtmlOutput(html).setTitle("Xác nhận bàn giao");
}

function handleBanGiaoSubmit(e){
  requireExecuteAsUser_();

  const p = e?.parameter || {};
  const ma      = (p.ma || "").trim();
  const email   = getActorEmail_();
  const tenDuAn = (p.tenDuAn || "").trim();
  const status  = (p.status || "full").trim(); // full | partial
  const note    = (p.note || "").trim();
  const confirmed = String(p.confirm || "") === '1';
  const time    = new Date();

  if (!ma || !email) {
    return HtmlService.createHtmlOutput("❌ Thiếu mã đơn hoặc email.");
  }

  const { count, lastTime } = _getHistoryCount_(ma, REPLY_TYPES.BAN_GIAO);
  if (!confirmed && count >= 1) {
    const msg =
      `Đơn <b>${escapeHtml_(ma)}</b> đã có <b>${count}</b> phản hồi "Bàn giao"` +
      `${lastTime ? ` (gần nhất: <i>${new Date(lastTime).toLocaleString()}</i>)` : ''}.<br/>` +
      `Bạn có muốn tiếp tục gửi lần nữa?`;

    return _renderConfirmPage_({
      method: 'post',
      action: 'bangiao',
      title: 'Phản hồi lần 2',
      message: msg,
      hidden: {
        action: 'bangiao',
        ma: ma,
        tenDuAn: tenDuAn,
        status: status,
        note: note,
        confirm: '1'
      }
    });
  }

  const esc = escapeHtml_;
  const ccAll = buildCcAll_();
  const statusText = status === "partial" ? "Nhận THIẾU / có vấn đề" : "Đã nhận ĐẦY ĐỦ";

  // Bảng chi tiết bàn giao
  const tableHTML = buildSafeHandoverReplyHTML_(ma);

  // Summary block riêng cho email phản hồi bàn giao:
  // - dùng "Ngày bàn giao"
  // - ưu tiên NGAY_THUC_NHAN, fallback NGAY_NHAN
  // - hiển thị thêm Người xác nhận cùng hàng
  const summaryBlock = buildHandoverReplyHeroStrip_(ma, email);

  const htmlBody = buildEmailCard({
    title: "BÀN GIAO ĐÃ HOÀN TẤT",
    lead: tenDuAn ? `Dự án: <b>${esc(tenDuAn)}</b>` : '',
    innerHTML: `
      <div style="font-size:14px;line-height:1.7;color:#111827;">
        <p>Đơn <b>${esc(ma)}</b> đã được xác nhận bàn giao.</p>

        ${summaryBlock}

        <div style="
          margin:0 0 14px 0;
          padding:10px 12px;
          border:1px solid #d1fae5;
          background:#ecfdf5;
          border-radius:12px;
          font-size:13px;
          color:#065f46;
          line-height:1.6;
        ">
          <b>Trạng thái:</b> ${esc(statusText)}
        </div>

        ${tableHTML}

        ${note ? `
          <div style="
            margin-top:14px;
            padding:10px 12px;
            border:1px solid #e5e7eb;
            background:#f8fafc;
            border-radius:12px;
            font-size:13px;
            color:#334155;
            line-height:1.65;
          ">
            <b>Ghi chú:</b> ${esc(note)}
          </div>
        ` : ``}
      </div>
    `
  });

  // Gửi phản hồi vào đúng luồng HANDOVER
  sendUnifiedThread_(MAIL_TYPES.HANDOVER, email, ma, tenDuAn, htmlBody, ccAll);

  // Ghi lịch sử
  // ✅ Khi user xác nhận bàn giao, cũng ghi nhận lại vào DATA
  try {
    const markRes = markDaBanGiaoByMa_(ma, time);
    if (!markRes.success) {
      Logger.log("markDaBanGiaoByMa_ warning in handleBanGiaoSubmit: " + markRes.message);
    }
  } catch (err) {
    Logger.log("markDaBanGiaoByMa_ error in handleBanGiaoSubmit: " + err);
  }

  const ten = resolveRecipientName_(ma, email);
  logHistorySafe_(ma, ten, email, tenDuAn, REPLY_TYPES.BAN_GIAO, statusText, note || "");

  // Cập nhật sheet lịch sử nếu có các cột mở rộng
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(CONFIG.SHEET_HISTORY);
    if (sh) {
      const data = sh.getDataRange().getValues();
      const idx = data.findIndex((row, i) => i > 0 && normalize(row[1]) === normalize(ma));
      if (idx > -1) {
        const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
          .map(h => String(h || "").trim().toLowerCase());

        const colBy = (names) => {
          const set = names.map(s => s.toLowerCase());
          const i = headers.findIndex(h => set.includes(h));
          return i >= 0 ? i + 1 : null;
        };

        const cEmail = colBy(["email bàn giao", "email xác nhận bàn giao", "email xác nhận bg"]);
        const cTime  = colBy(["thời gian bàn giao", "thời gian xác nhận bàn giao", "time bg"]);
        const cNote  = colBy(["ghi chú bàn giao", "note bàn giao", "ghi chú bg", "note bg"]);
        const cStat  = colBy(["trạng thái bàn giao", "status bàn giao", "trang thai bg", "trạng thái"]);

        if (cEmail) sh.getRange(idx + 1, cEmail).setValue(email);
        if (cTime)  sh.getRange(idx + 1, cTime).setValue(time);
        if (cNote && note) sh.getRange(idx + 1, cNote).setValue(note);
        if (cStat)  sh.getRange(idx + 1, cStat).setValue(statusText);
      }
    }
  } catch (_) {}

  // Trang phản hồi sau submit trên web
  return garenaFrame_("Hoàn tất bàn giao", "", `
    <p>Đơn <b>${esc(ma)}</b>${tenDuAn ? ` – <b>${esc(tenDuAn)}</b>` : ""}: <b>${esc(statusText)}</b>.</p>
    ${summaryBlock}
    ${tableHTML}
    ${note ? `
      <div style="
        margin-top:14px;
        padding:10px 12px;
        border:1px solid #e5e7eb;
        background:#f8fafc;
        border-radius:12px;
        font-size:13px;
        color:#334155;
        line-height:1.65;
      ">
        <b>Ghi chú:</b> ${esc(note)}
      </div>
    ` : ``}
  `);
}

/************************************************************
 * MAINMERGED.GS — PHẦN 4: SEATALK BOT + AUTOFILL PM
 * Nguồn gốc: Botseatalk.txt & autofillPM.txt (giữ nguyên behavior)
 ************************************************************/

/* ===================== SEATALK BOT — GỘP & NÂNG CẤP ===================== */
/** Sheet dữ liệu BOT sẽ quét: dùng sheet "LỊCH SỬ GỬI ĐƠN" */
const ST_SHEET_DATA = (typeof CONFIG==='object' && CONFIG.SHEET_HISTORY)
  ? CONFIG.SHEET_HISTORY : 'LỊCH SỬ GỬI ĐƠN';

const ST_SHEET_BOT          = 'BOT';                 // Bảng cấu hình BOT (B1..B4)
const ST_CACHE_TOKEN_TTL_SEC= 600;                   // cache token 10'
const ST_TRIGGER_PHRASES_F  = ['GỬI XÁC NHẬN','GỬI ĐÁNH GIÁ','GỬI BÀN GIAO']; // F phải CHỨA 1 cụm
const ST_CURSOR_KEY         = 'LSGD_LAST_ROW';       // con trỏ hàng đã xử lý

// Cột đánh dấu & theo dõi nhắc lại (tự tạo nếu chưa có)
const ST_MARK_COL_NAME   = 'BOT_NOTI';    // đánh dấu đã noti
const ST_COUNT_COL_NAME  = 'BOT_LAN';     // số lần đã noti
const ST_LAST_AT_COL_NAME= 'BOT_LAST_AT'; // timestamp noti gần nhất
const ST_MARK_TEXT       = 'đã NOTI';

// Nhắc lại tối đa N lần, cách nhau H giờ
const ST_MAX_REPEAT      = 3;
const ST_REPEAT_EVERY_HRS= 24;

/** Đọc cấu hình BOT từ sheet BOT
 *  B1: appId, B2: appSecret, B3: Email Column Letter (ví dụ D), B4: template có [A],[B]...
 */
function getBotConfig_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const bot= ss.getSheetByName(ST_SHEET_BOT);
  if (!bot) throw new Error('Không thấy sheet BOT');
  const appId          = String(bot.getRange('B1').getValue()||'').trim();
  const appSecret      = String(bot.getRange('B2').getValue()||'').trim();
  const emailColLetter = String(bot.getRange('B3').getValue()||'').trim().toUpperCase();
  const messageTpl     = String(bot.getRange('B4').getValue()||'').trim();
  if (!appId || !appSecret || !emailColLetter || !messageTpl)
    throw new Error('Thiếu cấu hình BOT (B1..B4)');
  return { appId, appSecret, emailColLetter, messageTpl };
}

/** "D" -> index 0-based */
function columnLettersToIndex(letters){
  letters = String(letters||'').toUpperCase().trim();
  let n=0; for (let i=0;i<letters.length;i++) n=n*26+(letters.charCodeAt(i)-64);
  return n-1;
}

/** Render template tin nhắn từ 1 dòng dữ liệu sheet */
function renderMessage(template, row){
  return String(template).replace(/\[([A-Z]{1,3})\]/g, (_, col) => {
    const idx = columnLettersToIndex(col);
    return row[idx] != null ? String(row[idx]) : '';
  });
}

/** Đảm bảo tồn tại các cột BOT_NOTI / BOT_LAN / BOT_LAST_AT; trả về chỉ số cột (1-based) */
function ensureBotColumns_(){
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ST_SHEET_DATA);
  const headers = sh.getRange(1,1,1, sh.getLastColumn()).getValues()[0]
                   .map(h=>String(h||'').trim());
  const need = name => headers.indexOf(name) < 0;

  if (need(ST_MARK_COL_NAME))   { sh.insertColumnAfter(headers.length); headers.push(''); sh.getRange(1, headers.length+0).setValue(ST_MARK_COL_NAME); }
  if (need(ST_COUNT_COL_NAME))  { sh.insertColumnAfter(sh.getLastColumn()); sh.getRange(1, sh.getLastColumn()).setValue(ST_COUNT_COL_NAME); }
  if (need(ST_LAST_AT_COL_NAME)){ sh.insertColumnAfter(sh.getLastColumn()); sh.getRange(1, sh.getLastColumn()).setValue(ST_LAST_AT_COL_NAME); }

  const heads = sh.getRange(1,1,1, sh.getLastColumn()).getValues()[0].map(h=>String(h||'').trim());
  return {
    cMark:  heads.indexOf(ST_MARK_COL_NAME)+1,
    cCount: heads.indexOf(ST_COUNT_COL_NAME)+1,
    cLast:  heads.indexOf(ST_LAST_AT_COL_NAME)+1
  };
}

/** SeaTalk API */
function getAccessToken(appId, appSecret){
  const cache = CacheService.getScriptCache();
  const key = 'SEATALK_APP_TOKEN';
  const cached = cache.get(key);
  if (cached) return cached;
  const res = UrlFetchApp.fetch('https://openapi.seatalk.io/auth/app_access_token', {
    method:'post', contentType:'application/json',
    payload: JSON.stringify({ app_id: appId, app_secret: appSecret }),
    muteHttpExceptions:true
  });
  const obj = JSON.parse(res.getContentText()||'{}');
  if (obj.code!==0 || !obj.app_access_token)
    throw new Error('Không lấy được app_access_token: '+res.getContentText());
  cache.put(key, obj.app_access_token, ST_CACHE_TOKEN_TTL_SEC);
  return obj.app_access_token;
}
function getEmployeeCode(email, token){
  const res = UrlFetchApp.fetch('https://openapi.seatalk.io/contacts/v2/get_employee_code_with_email', {
    method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+token },
    payload: JSON.stringify({ emails:[email] }), muteHttpExceptions:true
  });
  const obj = JSON.parse(res.getContentText()||'{}');
  return (obj.employees && obj.employees[0] && obj.employees[0].employee_code) || null;
}
function sendMessageToEmployee(employeeCode, content, token){
  const body = { employee_code: employeeCode, message:{ tag:'text', text:{ format:1, content } } };
  const res = UrlFetchApp.fetch('https://openapi.seatalk.io/messaging/v2/single_chat', {
    method:'post', contentType:'application/json', headers:{ Authorization:'Bearer '+token },
    payload: JSON.stringify(body), muteHttpExceptions:true
  });
  return res.getContentText();
}

/** CORE: xử lý 1 dòng => nếu hợp lệ thì gửi DM + đánh dấu + tăng đếm */
function processRowForSend_(rowData, rowIndex){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(ST_SHEET_DATA);
  const { cMark, cCount, cLast } = ensureBotColumns_();

  // Kiểm tra loại email (cột F = index 5, 0-based)
  const fRaw = String(rowData[5]||'').toUpperCase().trim();
  const okF  = ST_TRIGGER_PHRASES_F.some(p => fRaw.includes(p));
  if (!okF) return { skipped:'F không chứa cụm kích hoạt' };

  // Nếu đã NOTI và có đếm > 0 thì lần quét tức thời bỏ qua; lần nhắc lại dùng job riêng
  const markVal  = String(sh.getRange(rowIndex, cMark).getValue()||'').trim().toLowerCase();
  const countVal = Number(sh.getRange(rowIndex, cCount).getValue()||0);
  if (markVal === ST_MARK_TEXT.toLowerCase() && countVal >= 1) {
    return { skipped:'Đã NOTI' };
  }

  // Lấy email đích theo BOT!B3 (ví dụ "D")
  const cfg = getBotConfig_();
  const emailIdx0 = columnLettersToIndex(cfg.emailColLetter);
  const email = String(rowData[emailIdx0]||'').trim();
  if (!email || !email.includes('@')) return { skipped:'Email không hợp lệ' };

  // Gửi DM
  const token = getAccessToken(cfg.appId, cfg.appSecret);
  const emp   = getEmployeeCode(email, token);
  if (!emp) return { error:'Không tìm thấy employee code: '+email };

  const msg = renderMessage(cfg.messageTpl, rowData);
  const result = sendMessageToEmployee(emp, msg, token);

  // Đánh dấu / tăng đếm / lưu thời điểm
  sh.getRange(rowIndex, cMark ).setValue(ST_MARK_TEXT);
  sh.getRange(rowIndex, cCount).setValue(countVal + 1);
  sh.getRange(rowIndex, cLast ).setValue(new Date());

  return { ok:true, email, result };
}

/** CRON: quét các hàng mới (cursor -> cuối) và gửi ngay */
function processNewRowsCron(){
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(5000)) return;
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(ST_SHEET_DATA);
    if (!sh) throw new Error(`Không thấy sheet ${ST_SHEET_DATA}`);
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2) return;

    const props = PropertiesService.getScriptProperties();
    let cursor = parseInt(props.getProperty(ST_CURSOR_KEY) || '1', 10);
    if (isNaN(cursor) || cursor < 1) cursor = 1;
    if (cursor >= lastRow) return;

    // ── Build header map + PM map 1 lần cho toàn batch ──
    const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    const Hcron = {};
    headers.forEach(function(h, i) { Hcron[String(h || '').trim().toUpperCase()] = i + 1; });
    let _cronTeamPmMap_ = null; // lazy load khi cần

    for (let r = cursor + 1; r <= lastRow; r++){
      // Auto-fill DAI_DIEN_CTY_KY, CHUC_VU_DAI_DIEN_CTY, PM tức thì cho dòng mới
      autoFillDaiDienRange_(sh, r, 1, Hcron);
      // Fill PM
      try {
        const teamVal2 = String(sh.getRange(r, Hcron['TEAM'] || 1).getValue() || '').trim();
        const cPMcron  = Hcron['PM'];
        if (teamVal2 && cPMcron && !String(sh.getRange(r, cPMcron).getValue() || '').trim()) {
          if (!_cronTeamPmMap_) {
            const shDmT = ss.getSheetByName('DM_TEAM');
            _cronTeamPmMap_ = shDmT ? getTeamMap_(shDmT) : {};
          }
          const pmv = _cronTeamPmMap_[teamVal2] || '';
          if (pmv) sh.getRange(r, cPMcron).setValue(pmv);
        }
      } catch(_) {}

      const rowData = sh.getRange(r, 1, 1, lastCol).getValues()[0];
      const res = processRowForSend_(rowData, r);
      if (!res.ok) log_({event:'cron', row:r, note:res.skipped||'', email:res.email||'', error:res.error||''});
      else         log_({event:'cron', row:r, email:res.email, result:res.result});
      props.setProperty(ST_CURSOR_KEY, String(r));
      Utilities.sleep(60); // tránh throttle
    }

  } catch (err) {
    log_({event:'cron', error:String(err)});
  } finally { lock.releaseLock(); }
}

/**
 * onChange: chạy khi sheet có bất kỳ thay đổi nào (import, paste, script ghi, xóa dòng...).
 * Fill TẤT CẢ dòng còn thiếu DAI_DIEN_CTY_KY, CHUC_VU_DAI_DIEN_CTY, PM — không giới hạn 5 dòng.
 */
function onChange(e){
  try{
    const ss = (typeof _ss === 'function') ? _ss() : SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(ST_SHEET_DATA);
    if (!sh) return;
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2) return;

    // ── Header map 1 lần ──
    const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    const H = {};
    headers.forEach(function(h, i) { H[String(h||'').trim().toUpperCase()] = i + 1; });

    const cTeam    = H['TEAM'];
    const cDaiDien = H['DAI_DIEN_CTY_KY'];
    const cChucVu  = H['CHUC_VU_DAI_DIEN_CTY'];
    const cPM      = H['PM'];

    if (!cTeam) return; // Không có cột TEAM → bỏ qua

    // ── Đọc toàn bộ 3 cột cần fill + cột TEAM 1 lần (batch read) ──
    const numRows = lastRow - 1;
    const teamData    = sh.getRange(2, cTeam, numRows, 1).getValues();
    const daiDienData = cDaiDien ? sh.getRange(2, cDaiDien, numRows, 1).getValues() : null;
    const chucVuData  = cChucVu  ? sh.getRange(2, cChucVu,  numRows, 1).getValues() : null;
    const pmData      = cPM      ? sh.getRange(2, cPM,      numRows, 1).getValues() : null;

    // ── Lấy PM map từ sheet DM_TEAM ──
    let teamPmMap = {};
    try {
      const shTeam = ss.getSheetByName('DM_TEAM');
      if (shTeam) teamPmMap = getTeamMap_(shTeam);
    } catch(_) {}

    // ── Duyệt từng dòng, chỉ ghi khi TEAM có giá trị ──
    for (let i = 0; i < numRows; i++) {
      const team = String(teamData[i][0] || '').trim();
      if (!team) continue; // Bỏ qua dòng TEAM trống

      const row = i + 2;
      const ddVal = getDaiDienByTeam_(team);

      // Fill DAI_DIEN_CTY_KY nếu trống HOẶC không khớp TEAM hiện tại
      if (cDaiDien) {
        const cur = String(daiDienData[i][0] || '').trim();
        if (!cur || cur !== ddVal.daiDien) {
          sh.getRange(row, cDaiDien).setValue(ddVal.daiDien);
        }
      }

      // Fill CHUC_VU_DAI_DIEN_CTY nếu trống HOẶC không khớp
      if (cChucVu) {
        const cur = String(chucVuData[i][0] || '').trim();
        if (!cur || cur !== ddVal.chucVu) {
          sh.getRange(row, cChucVu).setValue(ddVal.chucVu);
        }
      }

      // Fill PM nếu trống (PM lấy từ DM_TEAM)
      if (cPM) {
        const cur = String(pmData[i][0] || '').trim();
        const pmVal = teamPmMap[team] || '';
        if (!cur && pmVal) {
          sh.getRange(row, cPM).setValue(pmVal);
        }
      }
    }

    // ── Gửi thông báo Seatalk (chỉ 5 dòng cuối để không chậm) ──
    const start = Math.max(2, lastRow - 4);
    for (let r = start; r <= lastRow; r++){
      try {
        const rowData = sh.getRange(r, 1, 1, lastCol).getValues()[0];
        const res = processRowForSend_(rowData, r);
        if (!res.ok) log_({event:'change', row:r, note:res.skipped||'', email:res.email||'', error:res.error||''});
        else         log_({event:'change', row:r, email:res.email, result:res.result});
      } catch(_) {}
    }

  }catch(err){ log_({event:'change', error:String(err)}); }
}

/** Nhắc lại tự động: nếu chưa có "PHẢN HỒI ..." cùng Mã+Email thì re-noti mỗi N giờ, tối đa 3 lần */
function resendPendingNoti_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(ST_SHEET_DATA);
  const lastRow = sh.getLastRow(); if (lastRow < 2) return;

  const { cMark, cCount, cLast } = ensureBotColumns_();
  const headers = sh.getRange(1,1,1, sh.getLastColumn()).getValues()[0].map(h=>String(h||'').trim());
  const data = sh.getRange(2,1,lastRow-1, sh.getLastColumn()).getValues();
  const now = new Date();

  // index các cột cố định theo sheet LSGD: A..H = 1..8, F=6: "Loại email", B=2: "Mã đơn hàng", D=4: "Email"
  const IDX = { MA:2, EMAIL:4, LOAI:6 };

  // Map đã có phản hồi cho (Mã|Email)
  const replied = new Set();
  data.forEach(r=>{
    const lo = String(r[IDX.LOAI-1]||'').toUpperCase();
    if (lo.startsWith('PHẢN HỒI')) {
      const key = String(r[IDX.MA-1]||'').trim() + '|' + String(r[IDX.EMAIL-1]||'').trim().toLowerCase();
      replied.add(key);
    }
  });

  for (let i=0;i<data.length;i++){
    const row = data[i];
    const ma  = String(row[IDX.MA-1]||'').trim();
    const em  = String(row[IDX.EMAIL-1]||'').trim().toLowerCase();
    const lo  = String(row[IDX.LOAI-1]||'').toUpperCase();
    if (!ma || !em) continue;
    if (!lo.startsWith('GỬI ')) continue;          // chỉ nhắc cho các dòng "GỬI …"
    if (replied.has(ma+'|'+em)) continue;          // đã có phản hồi -> dừng nhắc

    const count = Number(sh.getRange(i+2, cCount).getValue()||0);
    if (count >= ST_MAX_REPEAT) continue;

    const lastAt = sh.getRange(i+2, cLast).getValue();
    const due = !lastAt || ((now - new Date(lastAt))/3600000) >= ST_REPEAT_EVERY_HRS;
    if (!due) continue;

    const rowData = sh.getRange(i+2,1,1, sh.getLastColumn()).getValues()[0];
    const res = processRowForSend_(rowData, i+2);
    if (res.ok){
      sh.getRange(i+2, cLast).setValue(now);
      log_({event:'resend', row:i+2, email:res.email, result:res.result});
    } else {
      log_({event:'resend', row:i+2, note:res.skipped||'', error:res.error||''});
    }
  }
}

/** BẮT EDIT: chạy khi ai đó nhập tay vào LỊCH SỬ GỬI ĐƠN */
function onEditSeatalk_(e){
  try{
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ST_SHEET_DATA);
    if (!sh || !e || !e.range) return;
    if (e.range.getSheet().getName() !== ST_SHEET_DATA) return;

    // Chỉ xử lý vùng 10 dòng cuối để nhẹ
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    const start = Math.max(2, lastRow - 9);
    for (let r = start; r <= lastRow; r++){
      const rowData = sh.getRange(r, 1, 1, lastCol).getValues()[0];
      const res = processRowForSend_(rowData, r);
      if (!res.ok) log_({event:'onEdit', row:r, note:res.skipped||'', email:res.email||'', error:res.error||''});
      else         log_({event:'onEdit', row:r, email:res.email, result:res.result});
    }
  }catch(err){ log_({event:'onEdit', error:String(err)}); }
}
function syncTrackingRowFromData_(sh, H, row) {
  if (!sh || !H || !row || row <= 1) return;

  const lastCol = sh.getLastColumn();
  const rowVals = sh.getRange(row, 1, 1, lastCol).getValues()[0];

  const cMa        = CONFIG.COL_MA || H["MA_DH"];
  const cTienTrinh = CONFIG.COL_TIEN_TRINH || H["TIEN_TRINH"];
  const cLoaiHH    = CONFIG.COL_HANG_MUC || H["LOAI_HH"] || H["HANG_MUC"];
  const cTenHang   = H["TEN_HANG"];
  const cMoTaNgan  = H["MO_TA_NGAN"];
  const cNcc       = CONFIG.COL_NCC || H["NCC"];
  const cNgayNhan  = CONFIG.COL_NGAY_NHAN || H["NGAY_NHAN"];
  const cDonGia    = CONFIG.COL_DON_GIA || H["DON_GIA"];
  const cVat       = CONFIG.COL_VAT || H["VAT"];
  const cTongTien  = CONFIG.COL_TONG_TIEN || H["TONG_TIEN"];
  const cSoPr      = CONFIG.COL_SO_PR || H["SO_PR"];
  const cImageUrl  = H["IMAGE_URL"];
  const cDriveFile = H["DRIVE_FILE_ID"];
  const cNote      = H["GHI_CHU_MUA_HANG"] || H["NOTE"] || H["GHI_CHU"];

  const cEmailHeader   = CONFIG.COL_EMAIL || H["EMAIL"];
  const cTenHeader     = CONFIG.COL_TEN_NGUOI_NHAN || H["TEN"];
  const cTenDuAnHeader = CONFIG.COL_TEN_DU_AN || H["TEN_DU_AN"];

  const maDh = cMa ? String(rowVals[cMa - 1] || "").trim() : "";

  if (!maDh) {
    deleteItemProgressByRow_(row);
    return;
  }

  upsertTrackOrderHeader_({
    maDh: maDh,
    email: cEmailHeader ? String(rowVals[cEmailHeader - 1] || "").trim() : "",
    ten: cTenHeader ? String(rowVals[cTenHeader - 1] || "").trim() : "",
    tenDuAn: cTenDuAnHeader ? String(rowVals[cTenDuAnHeader - 1] || "").trim() : ""
  });

  upsertItemProgress_({
    maDh: maDh,
    itemKey: v4_makeItemKey_(maDh, row),
    sttDong: row,
    tenHang: cTenHang ? String(rowVals[cTenHang - 1] || "").trim() : "",
    moTaNgan: cMoTaNgan ? String(rowVals[cMoTaNgan - 1] || "").trim() : "",
    loaiHH: cLoaiHH ? String(rowVals[cLoaiHH - 1] || "").trim() : "",
    ncc: cNcc ? String(rowVals[cNcc - 1] || "").trim() : "",
    status: cTienTrinh ? String(rowVals[cTienTrinh - 1] || "").trim() : "",
    eta: cNgayNhan ? rowVals[cNgayNhan - 1] : "",
    donGia: cDonGia ? rowVals[cDonGia - 1] : "",
    vat: cVat ? rowVals[cVat - 1] : "",
    tongTien: cTongTien ? rowVals[cTongTien - 1] : "",
    soPr: cSoPr ? String(rowVals[cSoPr - 1] || "").trim() : "",
    imageUrl: cImageUrl ? String(rowVals[cImageUrl - 1] || "").trim() : "",
    driveFileId: cDriveFile ? String(rowVals[cDriveFile - 1] || "").trim() : "",
    note: cNote ? String(rowVals[cNote - 1] || "").trim() : ""
  });

  rebuildTrackIndexForOrder_(maDh);
  clearTrackingCache_(maDh);
}

function syncTrackingRowsFromDataRange_(sheet, startRow, numRows) {
  const sh = sheet || _getSheet_(CONFIG.SHEET_DATA);
  if (!sh || !startRow || !numRows) return;

  const headers = _headers_(sh);
  const H = {};
  headers.forEach((h, i) => H[String(h || "").trim().toUpperCase()] = i + 1);

  const endRow = startRow + numRows - 1;
  const maSet = {};

  for (let row = startRow; row <= endRow; row++) {
    syncTrackingRowFromData_(sh, H, row);

    const cMa = CONFIG.COL_MA || H["MA_DH"];
    if (cMa) {
      const maDh = String(sh.getRange(row, cMa).getValue() || "").trim();
      if (maDh) maSet[maDh] = true;
    }
  }

  Object.keys(maSet).forEach(maDh => {
    try {
      syncOrderProgressFromData_(maDh);
    } catch (err) {
      Logger.log("syncTrackingRowsFromDataRange_ reconcile error for " + maDh + ": " + err);
    }
  });
}
function onEdit(e) {
  try {
    if (!e || !e.range) return;

    const sh = e.range.getSheet();
    const sheetName = sh.getName();

    if (sheetName === "VIEWDATA") {
      onEditViewFilter_(e);
      return;
    }

    if (sheetName !== CONFIG.SHEET_DATA) return;

    const startRow = e.range.getRow();
    const startCol = e.range.getColumn();
    const numRows  = e.range.getNumRows();
    const numCols  = e.range.getNumColumns();

    if (startRow <= 1) return;

    const headers = _headers_(sh);
    const H = {};
    headers.forEach((h, i) => H[String(h || "").trim().toUpperCase()] = i + 1);

    const colMaHang  = CONFIG.COL_MA_HANG;
    const colNhapKho = CONFIG.COL_NHAP_KHO;

    if (numRows === 1 && numCols === 1 && startCol === colMaHang) {
      const maHangVal = e.range.getValue();
      const cellNhapKho = sh.getRange(startRow, colNhapKho);
      if (maHangVal && String(maHangVal).trim() !== "") {
        cellNhapKho.setValue("Đã nhập kho");
      } else {
        cellNhapKho.clearContent();
      }
    }

    const cMa        = CONFIG.COL_MA || H["MA_DH"];
    const cTienTrinh = CONFIG.COL_TIEN_TRINH || H["TIEN_TRINH"];
    const cLoaiHH    = CONFIG.COL_HANG_MUC || H["LOAI_HH"] || H["HANG_MUC"];
    const cTenHang   = H["TEN_HANG"];
    const cMoTaNgan  = H["MO_TA_NGAN"];
    const cNcc       = CONFIG.COL_NCC || H["NCC"];
    const cNgayNhan  = CONFIG.COL_NGAY_NHAN || H["NGAY_NHAN"];
    const cDonGia    = CONFIG.COL_DON_GIA || H["DON_GIA"];
    const cVat       = CONFIG.COL_VAT || H["VAT"];
    const cTongTien  = CONFIG.COL_TONG_TIEN || H["TONG_TIEN"];
    const cSoPr      = CONFIG.COL_SO_PR || H["SO_PR"];
    const cImageUrl  = H["IMAGE_URL"];
    const cDriveFile = H["DRIVE_FILE_ID"];
    const cNote      = H["GHI_CHU_MUA_HANG"] || H["NOTE"] || H["GHI_CHU"];
    const cEmailHeader   = CONFIG.COL_EMAIL || H["EMAIL"];
    const cTenHeader     = CONFIG.COL_TEN_NGUOI_NHAN || H["TEN"];
    const cTenDuAnHeader = CONFIG.COL_TEN_DU_AN || H["TEN_DU_AN"];

    const watchCols = [
      cMa,
      cTienTrinh, cLoaiHH, cTenHang, cMoTaNgan, cNcc, cNgayNhan,
      cDonGia, cVat, cTongTien, cSoPr, cImageUrl, cDriveFile, cNote,
      cEmailHeader, cTenHeader, cTenDuAnHeader
    ].filter(Boolean);

    const editedColStart = startCol;
    const editedColEnd   = startCol + numCols - 1;
    const intersectsWatchCols = watchCols.some(c => c >= editedColStart && c <= editedColEnd);

    if (!intersectsWatchCols) return;

    syncTrackingRowsFromDataRange_(sh, startRow, numRows);

    // ── AUTO-FILL 3 cột theo TEAM khi user sửa ô TEAM ──────────────
    const cTeam2    = H['TEAM'];
    const cDaiDien2 = H['DAI_DIEN_CTY_KY'];
    const cChucVu2  = H['CHUC_VU_DAI_DIEN_CTY'];
    const cPM2      = H['PM'];

    if (cTeam2) {
      const teamInRange = (cTeam2 >= startCol && cTeam2 <= startCol + numCols - 1);
      if (teamInRange) {
        // Lấy PM map
        let teamPmMap2 = {};
        try {
          const shDmTeam = sh.getParent().getSheetByName('DM_TEAM');
          if (shDmTeam) teamPmMap2 = getTeamMap_(shDmTeam);
        } catch(_) {}

        for (let r = startRow; r < startRow + numRows; r++) {
          const team = String(sh.getRange(r, cTeam2).getValue() || '').trim();
          if (!team) continue;

          const ddVal = getDaiDienByTeam_(team);
          if (cDaiDien2) sh.getRange(r, cDaiDien2).setValue(ddVal.daiDien);
          if (cChucVu2)  sh.getRange(r, cChucVu2).setValue(ddVal.chucVu);
          if (cPM2) {
            const curPM = String(sh.getRange(r, cPM2).getValue() || '').trim();
            const pmVal = teamPmMap2[team] || '';
            if (pmVal) sh.getRange(r, cPM2).setValue(pmVal); // Luôn cập nhật PM theo TEAM
          }
        }
      }
    }

  } catch (err) {
    Logger.log("onEdit error: " + err);
  }
}

/**
 * Tính tên đại diện + chức vụ theo TEAM (pure function, không ghi sheet).
 */
function getDaiDienByTeam_(team) {
  const AOV_TEAMS = ['AOV', 'FCO', 'PPT'];
  const t = String(team || '').trim().toUpperCase();
  if (AOV_TEAMS.indexOf(t) >= 0) {
    return { daiDien: 'Nguyễn Đắc Bá Nhật', chucVu: 'Giám đốc vận hành game' };
  }
  return { daiDien: 'Vũ Chí Công', chucVu: 'Tổng giám đốc' };
}

/**
 * Auto-fill DAI_DIEN_CTY_KY và CHUC_VU_DAI_DIEN_CTY cho 1 dòng.
 * Ghi đè ngay cả khi đã có giá trị (để đảm bảo đúng theo TEAM hiện tại).
 */
function autoFillDaiDienCty_(sh, row, colTeam, colDaiDien, colChucVu) {
  try {
    const teamVal = String(sh.getRange(row, colTeam).getValue() || '').trim();
    if (teamVal === '') return; // Bỏ qua nếu TEAM trống
    const val = getDaiDienByTeam_(teamVal);
    sh.getRange(row, colDaiDien).setValue(val.daiDien);
    sh.getRange(row, colChucVu).setValue(val.chucVu);
  } catch (e) {
    Logger.log('autoFillDaiDienCty_ error row ' + row + ': ' + e.message);
  }
}

/**
 * Fill DAI_DIEN_CTY_KY + CHUC_VU_DAI_DIEN_CTY cho một dải dòng (batch).
 * Dùng getValues/setValues để giảm số lần gọi API (nhanh hơn loop từng ô).
 * @param {Sheet}  sh          - Sheet DATA
 * @param {number} startRow    - Dòng bắt đầu (1-indexed)
 * @param {number} numRows     - Số dòng cần fill
 * @param {Object} H           - Header map {TEN_COT: col_index}
 */
function autoFillDaiDienRange_(sh, startRow, numRows, H) {
  try {
    const colTeam    = H['TEAM'];
    const colDaiDien = H['DAI_DIEN_CTY_KY'];
    const colChucVu  = H['CHUC_VU_DAI_DIEN_CTY'];
    if (!colTeam || !colDaiDien || !colChucVu) return; // Cột chưa tồn tại → bỏ qua

    const lastCol = sh.getLastColumn();
    const data    = sh.getRange(startRow, 1, numRows, lastCol).getValues();

    const daiDienUpdates = [];
    const chucVuUpdates  = [];

    data.forEach(function(row) {
      const team = String(row[colTeam - 1] || '').trim();
      if (team === '') {
        daiDienUpdates.push(['']);  // Giữ trống nếu TEAM trống
        chucVuUpdates.push(['']);
      } else {
        const val = getDaiDienByTeam_(team);
        daiDienUpdates.push([val.daiDien]);
        chucVuUpdates.push([val.chucVu]);
      }
    });

    // Chỉ ghi các ô có giá trị (bỏ qua dòng TEAM trống)
    for (let i = 0; i < numRows; i++) {
      if (daiDienUpdates[i][0] !== '') {
        sh.getRange(startRow + i, colDaiDien).setValue(daiDienUpdates[i][0]);
        sh.getRange(startRow + i, colChucVu).setValue(chucVuUpdates[i][0]);
      }
    }
  } catch (e) {
    Logger.log('autoFillDaiDienRange_ error: ' + e.message);
  }
}

/**
 * Chạy 1 lần để backfill toàn bộ sheet DATA (với các row đã có TEAM nhưng chưa có DAI_DIEN).
 * Gọi thủ công từ Apps Script Editor khi cần: Menu → Run → backfillDaiDienCty
 */
function backfillDaiDienCty() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);
  const H = {};
  headers.forEach((h, i) => H[String(h || '').trim().toUpperCase()] = i + 1);

  const colTeam    = H['TEAM'];
  const colDaiDien = H['DAI_DIEN_CTY_KY'];
  const colChucVu  = H['CHUC_VU_DAI_DIEN_CTY'];

  if (!colTeam || !colDaiDien || !colChucVu) {
    SpreadsheetApp.getUi().alert(
      'Không tìm thấy cột TEAM, DAI_DIEN_CTY_KY hoặc CHUC_VU_DAI_DIEN_CTY.\nHãy kiểm tra tiêu đề cột.'
    );
    return;
  }

  const lastRow = sh.getLastRow();
  if (lastRow < 2) return;

  let count = 0;
  for (let r = 2; r <= lastRow; r++) {
    const team = String(sh.getRange(r, colTeam).getValue() || '').trim();
    if (!team) continue; // Bỏ qua dòng không có TEAM
    autoFillDaiDienCty_(sh, r, colTeam, colDaiDien, colChucVu);
    count++;
  }
  SpreadsheetApp.getUi().alert('Backfill hoàn tất: đã xử lý ' + count + ' dòng.');
}

/** CÀI TRIGGER: thêm onEdit + rút cron xuống 1 phút */
function setupSeatalkTriggers(){
  // Xoá các trigger cũ
  ScriptApp.getProjectTriggers().forEach(t=>{
    const fn = t.getHandlerFunction();
    if (['onChange','onEditSeatalk_','processNewRowsCron','resendPendingNoti_'].includes(fn)) {
      ScriptApp.deleteTrigger(t);
    }
  });

  // onEdit (khi ai đó gõ tay vào sheet)
  ScriptApp.newTrigger('onEditSeatalk_')
    .forSpreadsheet(SpreadsheetApp.getActive().getId())
    .onEdit()
    .create();

  // onChange (dự phòng khi thêm hàng bằng import/copy…)
  ScriptApp.newTrigger('onChange')
    .forSpreadsheet(SpreadsheetApp.getActive().getId())
    .onChange()
    .create();

  // Cron quét các dòng mới (phục vụ TH thêm dòng bằng script) — 1 phút/lần
  ScriptApp.newTrigger('processNewRowsCron')
    .timeBased().everyMinutes(1).create();

  // Cron nhắc lại (re-noti) theo cấu hình giờ
  ScriptApp.newTrigger('resendPendingNoti_')
    .timeBased().everyHours(ST_REPEAT_EVERY_HRS).create();
}

/** KICK NGAY: xử lý 5 dòng cuối cùng (dùng khi bạn muốn bắn tức thì) */
function seatalkKickTailNow(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(ST_SHEET_DATA);
  if (!sh) return;
  const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  const start = Math.max(2, lastRow - 4);
  for (let r = start; r <= lastRow; r++){
    const rowData = sh.getRange(r, 1, 1, lastCol).getValues()[0];
    processRowForSend_(rowData, r);
  }
}

/** Tiện ích kiểm thử nhanh: xử lý dòng cuối cùng */
function diagnose_(){
  try{
    const { appId } = getBotConfig_(); void(appId); // verify cấu hình
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(ST_SHEET_DATA);
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2) throw new Error('Sheet rỗng');
    const r = lastRow;
    const rowData = sh.getRange(r,1,1,lastCol).getValues()[0];
    const kq = processRowForSend_(rowData, r);
    log_({event:'diagnose', row:r, note:kq.skipped||'', email:kq.email||'', result:kq.result||'', error:kq.error||''});
    SpreadsheetApp.getUi().alert('Diagnose xong. Xem sheet LOG.');
  }catch(err){
    SpreadsheetApp.getUi().alert('Diagnose lỗi: '+err);
  }
}


/* ===================== AUTOFILL PM ===================== */
/** Quy tắc (y như bản gốc):
 *  - Chỉ cập nhật PM khi (PM đang trống) HOẶC (TEAM khác lần đã sync trước).
 *  - Thay đổi DM_TEAM sẽ không làm đổi lịch sử PM nếu TEAM không đổi. :contentReference[oaicite:33]{index=33}】
 */
const AF_SPREADSHEET_ID = ''; // Để trống → autoFillPM tự dùng getActiveSpreadsheet() (an toàn hơn trong WebApp context)
const AF_SHEET_NAME     = 'DATA';
const AF_DM_TEAM_SHEET  = 'DM_TEAM';
const AF_KEY_HEADER     = 'MA_DH';     // fallback nhận diện dòng
const AF_TEAM_HEADER    = 'TEAM';
const AF_PM_HEADER      = 'PM';

function autoFillPM() {
  // Dùng _ss() nếu có (đã fix OAuth scope), fallback về getActiveSpreadsheet
  let ss;
  try {
    ss = (typeof _ss === 'function') ? _ss() : SpreadsheetApp.getActiveSpreadsheet();
  } catch(_) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }

  const shData = ss.getSheetByName(AF_SHEET_NAME);
  const shTeam = ss.getSheetByName(AF_DM_TEAM_SHEET);

  if (!shData) throw new Error(`Không thấy sheet '${AF_SHEET_NAME}'`);
  if (!shTeam) throw new Error(`Không thấy sheet '${AF_DM_TEAM_SHEET}'`);

  const teamMap = getTeamMap_(shTeam);

  // Chuẩn hóa header để tránh lỗi do space / case / ký tự lạ
  const headers = shData.getRange(1, 1, 1, shData.getLastColumn()).getValues()[0];
  const norm = s => String(s || '').trim().toUpperCase();

  const findCol = (name) => {
    const idx = headers.findIndex(h => norm(h) === norm(name));
    return idx >= 0 ? idx + 1 : 0; // 1-based
  };

  const col = {
    key:  findCol(AF_KEY_HEADER),   // MA_DH
    team: findCol(AF_TEAM_HEADER),  // TEAM
    pm:   findCol(AF_PM_HEADER)     // PM
  };

  if (col.team < 1 || col.pm < 1) {
    throw new Error("Thiếu cột 'TEAM' hoặc 'PM'");
  }

  const lastRow = shData.getLastRow();
  if (lastRow < 2) return;

  const numRows = lastRow - 1;

  const keyVals = col.key > 0
    ? shData.getRange(2, col.key, numRows, 1).getValues()
    : null;

  const teamVals = shData.getRange(2, col.team, numRows, 1).getValues();
  const pmVals   = shData.getRange(2, col.pm,   numRows, 1).getValues();

  const store = PropertiesService.getScriptProperties();
  const storePrefix = `${ss.getId()}::teamSync::`;

  const updates = [];
  const newStore = {};
  let updated = 0;

  for (let i = 0; i < numRows; i++) {
    const rowNo = i + 2;
    const key = (keyVals && keyVals[i] && keyVals[i][0])
      ? String(keyVals[i][0]).trim()
      : `ROW_${rowNo}`;

    const teamCur = String(teamVals[i][0] || '').trim();
    const pmCur   = String(pmVals[i][0] || '').trim();
    const teamSaved = store.getProperty(storePrefix + key) || '';

    const pmFromDM = teamMap[teamCur] || '';
    const needFillPM = (!pmCur && pmFromDM);
    const teamChanged = !!(teamSaved && teamCur && teamCur !== teamSaved);

    if (needFillPM || teamChanged) {
      updates.push({
        row: rowNo,
        value: pmFromDM
      });
      newStore[storePrefix + key] = teamCur;
      updated++;
    } else if (!teamSaved && teamCur) {
      newStore[storePrefix + key] = teamCur;
    }
  }

  // Chỉ ghi đúng từng ô PM cần cập nhật, không quét ghi cả cột
  updates.forEach(u => {
    shData.getRange(u.row, col.pm).setValue(u.value);
  });

  if (Object.keys(newStore).length > 0) {
    store.setProperties(newStore, false);
  }

  Logger.log(`AutoFillPM: cập nhật ${updated} dòng.`);
}
function resetAutoFillPMTrigger_() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'autoFillPM') {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('autoFillPM')
    .timeBased()
    .everyHours(1)
    .create();
}
/** Map TEAM -> PM từ DM_TEAM (A: TEAM, B: PM) */
function getTeamMap_(shTeam) {                                          // giữ nguyên
  const last = shTeam.getLastRow(); const map = {};
  if (last >= 2) {
    const vals = shTeam.getRange(2, 1, last - 1, 2).getValues();
    vals.forEach(([team, pm]) => { if (team) map[String(team).trim()] = String(pm || '').trim(); });
  }
  return map;
}

/** Tạo/cập nhật trigger theo giờ (khuyến nghị) */
function createHourlyTriggerAutoFillPM() {                              // như gốc
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'autoFillPM') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('autoFillPM').timeBased().everyHours(1).create();
}
/** CÀI TRIGGER HẰNG NGÀY LÚC 10H */
/************************************************************
 * MAINMERGED.GS — PHẦN 5: KHO MODULE (Mã hàng & Nhập kho)
 * Gốc: createItemCode / pushToWarehouse / seedLoaiDictionary
 * Giữ nguyên API công khai: createItemCode, pushToWarehouse,
 * seedLoaiDictionary, getActiveRowData, getConfig.
 ************************************************************/

/* ===================== CẤU HÌNH (KHO) ===================== */
// (Giữ đúng nghĩa, đổi prefix để tránh trùng toàn dự án) :contentReference[oaicite:2]{index=2}:contentReference[oaicite:3]{index=3}】
const KHO_SOURCE_SHEET_NAME   = 'DATA';
const KHO_TARGET_FILE_ID      = '15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc';
const KHO_TARGET_SHEET_NAME   = 'HANG_NHAP';
const KHO_DICT_SHEET_NAME     = 'DM_TU_DIEN_LOAI';  // từ điển duy nhất để tra ABBR2
const KHO_MA_HANG_COL_NAME = 'MA_HANG';
const KHO_TEAM_COL_NAME    = 'TEAM';

// field logic dùng để tạo mã: ưu tiên LOAI_HH, fallback TEN_HANG
const KHO_SOURCE_ALIASES = {
  MA_HANG:   ['MA_HANG', 'MÃ HÀNG'],
  TEAM:      ['TEAM'],
  TEN_HANG_MA: ['TEN_HANG'],   // dùng để tạo mã
  NHAP_KHO:  ['NHAP_KHO', 'NHẬP KHO', 'TRANG_THAI_NHAP_KHO'],

  SO_LUONG:        ['SO_LUONG', 'SỐ LƯỢNG', 'SL'],
  DON_GIA:         ['DON_GIA', 'ĐƠN GIÁ'],
  VAT:             ['VAT', 'THUẾ SUẤT'],
  TIEN_THUE:       ['TIEN_THUE', 'TIỀN THUẾ'],
  THANH_TIEN:      ['THANH_TIEN', 'THÀNH_TIỀN'],
  TONG_TIEN:       ['TONG_TIEN', 'TỔNG TIỀN', 'TONG'],
  DVT:             ['DVT'],
  THIET_KE:        ['THIET_KE', 'THIẾT_KẾ'],
  EMAIL:           ['EMAIL'],
  TEN:             ['TEN', 'TÊN'],
  PM:              ['PM'],
  GHI_CHU:         ['GHI_CHU', 'GHI CHÚ'],
  SO_PR:           ['SO_PR', 'SỐ PR'],
  TEN_DU_AN:       ['TEN_DU_AN', 'TÊN DỰ ÁN'],
  NCC:             ['NCC', 'NHÀ CUNG CẤP'],
  QDNB_TBKM:       ['QDNB_TBKM'],
  MA_DH:           ['MA_DH', 'MÃ ĐƠN HÀNG'],
  IMAGE_URL:       ['IMAGE_URL', 'HINH_ANH', 'HÌNH ẢNH', 'LINK_ANH', 'IMAGE', 'IMG_URL']
};

// Header chuẩn của sổ kho đích giữ nguyên
const KHO_TARGET_HEADERS = [
  'MA_HANG','LOAI_HH','SO_LUONG','DON_GIA','VAT','TIEN_THUE','THANH_TIEN','TONG_TIEN',
  'DVT','THIET_KE','EMAIL','TEN','TEAM','PM','GHI_CHU','SO_PR','TEN_DU_AN','NCC','QDNB_TBKM','MA_DH',
  'IMAGE_URL'
];

const KHO_DATE_TZ = 'Asia/Ho_Chi_Minh';

/* ===================== MENU (đã có trong PHẦN 1) ===================== */
/* PHẦN 1 đã tạo launcher UI (showKhoSidebar). Các thao tác chính ở đây
   được gọi từ UI hoặc menu tuỳ bạn thêm. */

/* ===================== CHÍNH: TẠO MÃ HÀNG (đa chọn) ===================== */
// Nguồn gốc & thuật toán giữ nguyên; chỉ đổi tên hằng. :contentReference[oaicite:4]{index=4}:contentReference[oaicite:5]{index=5}】
function createItemCode() {
  const ss = SpreadsheetApp.getActive();
  const sh = kho_getSheetByName_(ss, KHO_SOURCE_SHEET_NAME);
  if (!sh) return kho_toast_(`Không tìm thấy sheet ${KHO_SOURCE_SHEET_NAME}.`);

  const headerMap = kho_getHeaderMap_(sh);
  const R = kho_getSourceResolvedMap_(headerMap);

  const maMeta = R.MA_HANG;
  const teamMeta = R.TEAM;
  const tenHangMeta = R.TEN_HANG_MA;
  const nhapKhoMeta = R.NHAP_KHO;

  if (!maMeta) return kho_toast_(`Thiếu cột MA_HANG.`);
  if (!teamMeta) return kho_toast_(`Thiếu cột TEAM.`);
  if (!tenHangMeta) return kho_toast_(`Thiếu cột TEN_HANG.`);

  const maCol = maMeta.col;
  const selRows = kho_pickRowsInMaHangColumn_(ss, sh, maCol);
  if (selRows.length === 0) return kho_toast_('Hãy chọn một hoặc nhiều ô trong cột MA_HANG.');

  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  const values  = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  const maIdx = maMeta.idx;
  const teamIdx = teamMeta.idx;
  const tenHangIdx = tenHangMeta.idx;

  const maExisting = values.map(r => String(r[maIdx] || '').trim());
  const yyMM = kho_toYYMM_(new Date());

  const prefixMaxMap = {};
  maExisting.forEach(code => {
    const m = String(code || '').match(/^(.+?-\w{2}-)(\d{4})-(\d{4})$/);
    if (!m) return;
    const preYY = m[1] + m[2] + '-';
    const n = parseInt(m[3], 10);
    if (!isNaN(n)) prefixMaxMap[preYY] = Math.max(prefixMaxMap[preYY] || 0, n);
  });

  const writePairs = [];
  const nhapKhoRows = [];
  const results = [];

  selRows.forEach(row => {
    if (row <= 1 || row > lastRow) {
      results.push(`Dòng ${row}: bỏ qua (ngoài phạm vi).`);
      return;
    }

    const data = values[row - 2];
    const team = kho_normalizeText_(data[teamIdx] || '');
    const tenHang = String(data[tenHangIdx] || '').trim();

    if (!team) {
      results.push(`Dòng ${row}: thiếu TEAM → bỏ qua.`);
      return;
    }
    if (!tenHang) {
      results.push(`Dòng ${row}: thiếu TEN_HANG → bỏ qua.`);
      return;
    }

    const ab = kho_resolveLoaiAbbr2_(tenHang);
    if (!ab) {
      results.push(`Dòng ${row}: không tìm được ABBR2 cho "${tenHang}" → bỏ qua.`);
      return;
    }

    const prefix = `${team}-${ab}-`;
    const fullPrefix = prefix + yyMM + '-';

    let curMax = prefixMaxMap[fullPrefix] || 0;
    let candidate = '';
    let guard = 0;

    do {
      curMax++;
      candidate = `${fullPrefix}${('0000' + curMax).slice(-4)}`;
      guard++;
      if (guard > 10000) throw new Error('Guard overflow while generating codes.');
    } while (maExisting.includes(candidate) || writePairs.some(p => p.value === candidate));

    prefixMaxMap[fullPrefix] = curMax;
    writePairs.push({ row, col: maCol, value: candidate });
    nhapKhoRows.push(row);
    results.push(`Dòng ${row}: ${candidate}`);
  });

  if (writePairs.length > 0) {
    writePairs.forEach(p => sh.getRange(p.row, p.col).setValue(p.value));

    if (nhapKhoMeta && nhapKhoMeta.col) {
      const uniqueRows = Array.from(new Set(nhapKhoRows));
      uniqueRows.forEach(r => sh.getRange(r, nhapKhoMeta.col).setValue("Đã nhập kho"));
    }

    kho_toast_(`✅ Đã tạo ${writePairs.length} mã. (${results.length} dòng xử lý)`);
  } else {
    kho_toast_('Không có dòng hợp lệ để tạo mã.');
  }

  console.log('[createItemCode] Result:\n' + results.join('\n'));
}
// Thuật toán gốc. 【26†/mnt/data/code.txt:contentReference[oaicite:6]{index=6}*/

/* ===================== ĐẨY SANG HÀNG NHẬP ===================== */
// Giữ nguyên logic: đọc dòng chọn theo MA_HANG, map sang HANG_NHAP. :contentReference[oaicite:7]{index=7}:contentReference[oaicite:8]{index=8}】
function pushToWarehouse() {
  const ss = SpreadsheetApp.getActive();
  const sh = kho_getSheetByName_(ss, KHO_SOURCE_SHEET_NAME);
  if (!sh) return kho_toast_(`Không tìm thấy sheet ${KHO_SOURCE_SHEET_NAME}.`);

  const headerMap = kho_getHeaderMap_(sh);
  const R = kho_getSourceResolvedMap_(headerMap);

  const maMeta = R.MA_HANG;
  if (!maMeta) return kho_toast_(`Thiếu cột MA_HANG.`);

  const selRows = kho_pickRowsInMaHangColumn_(ss, sh, maMeta.col);
  if (selRows.length === 0) return kho_toast_('Hãy chọn một hoặc nhiều ô trong cột MA_HANG.');

  const targetSS = SpreadsheetApp.openById(KHO_TARGET_FILE_ID);
  const fullHeaders = KHO_TARGET_HEADERS.concat(['NGAY_CHUYEN', 'NGUON_FILE_URL', 'ROW_SOURCE']);
  const targetSheet = kho_ensureTargetSheetAndHeaders_(targetSS, KHO_TARGET_SHEET_NAME, fullHeaders);

  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const values = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  const nowStr = Utilities.formatDate(new Date(), KHO_DATE_TZ, 'yyyy-MM-dd HH:mm:ss');
  const urlSrc = ss.getUrl();

  const sourceToTargetMap = {
    MA_HANG: 'MA_HANG',
    LOAI_HH: 'TEN_HANG_MA',     // đích là LOAI_HH nhưng nguồn có thể LOAI_HH hoặc TEN_HANG
    SO_LUONG: 'SO_LUONG',
    DON_GIA: 'DON_GIA',
    VAT: 'VAT',
    TIEN_THUE: 'TIEN_THUE',
    THANH_TIEN: 'THANH_TIEN',
    TONG_TIEN: 'TONG_TIEN',
    DVT: 'DVT',
    THIET_KE: 'THIET_KE',
    EMAIL: 'EMAIL',
    TEN: 'TEN',
    TEAM: 'TEAM',
    PM: 'PM',
    GHI_CHU: 'GHI_CHU',
    SO_PR: 'SO_PR',
    TEN_DU_AN: 'TEN_DU_AN',
    NCC: 'NCC',
    QDNB_TBKM: 'QDNB_TBKM',
    MA_DH: 'MA_DH',
    IMAGE_URL: 'IMAGE_URL'
  };

  const rowsOut = [];

  selRows.forEach(row => {
    if (row <= 1 || row > lastRow) return;
    const rowVals = values[row - 2];

    const payload = KHO_TARGET_HEADERS.map(targetHeader => {
      const sourceKey = sourceToTargetMap[targetHeader];
      const meta = sourceKey ? R[sourceKey] : null;
      return meta ? (rowVals[meta.idx] ?? '') : '';
    });

    payload.push(nowStr, urlSrc, String(row));
    rowsOut.push(payload);
  });

  if (rowsOut.length === 0) return kho_toast_('Không có dòng hợp lệ để đẩy.');

  const start = Math.max(2, targetSheet.getLastRow() + 1);
  targetSheet.getRange(start, 1, rowsOut.length, fullHeaders.length).setValues(rowsOut);

  kho_toast_(`📤 Đã đẩy ${rowsOut.length} dòng sang ${KHO_TARGET_SHEET_NAME}.`);
}
// Mapping theo gốc. 【26†/mnt/data/code.txt:contentReference[oaicite:9]{index=9}*/

/* ===================== KHỞI TẠO DM_TU_DIEN_LOAI ===================== */
// Bổ sung từ điển loại (không đè dữ liệu cũ). :contentReference[oaicite:10]{index=10}:contentReference[oaicite:11]{index=11}】
function seedLoaiDictionary() {
  const ss = SpreadsheetApp.getActive();
  let sh = kho_getSheetByName_(ss, KHO_DICT_SHEET_NAME);
  const headers = ['LOAI_HH','ABBR2','MO_TA','NHOM'];

  if (!sh) {
    sh = ss.insertSheet(KHO_DICT_SHEET_NAME);
    sh.getRange(1,1,1,headers.length).setValues([headers]);
  } else {
    const curLastCol = sh.getLastColumn();
    if (curLastCol < headers.length) sh.insertColumnsAfter(curLastCol, headers.length-curLastCol);
    sh.getRange(1,1,1,headers.length).setValues([headers]);
  }

  const data = kho_getLoaiDictionarySeed_();
  const existing = new Set();
  const lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    const vals = sh.getRange(2,1,lastRow-1, headers.length).getValues();
    vals.forEach(r => {
      const loai = String(r[0]||'').trim().toLowerCase();
      if (loai) existing.add(loai);
    });
  }

  const addRows = [];
  data.forEach(it => {
    const key = String(it.LOAI_HH||'').trim().toLowerCase();
    if (!key || existing.has(key)) return;
    addRows.push([it.LOAI_HH, it.ABBR2, it.MO_TA || '', it.NHOM || '']);
    existing.add(key);
  });

  if (addRows.length) {
    sh.getRange(sh.getLastRow()+1, 1, addRows.length, headers.length).setValues(addRows);
    kho_toast_(`📚 Đã thêm ${addRows.length} dòng vào ${KHO_DICT_SHEET_NAME}.`);
  } else {
    kho_toast_(`📚 ${KHO_DICT_SHEET_NAME} đã đầy đủ hoặc không có mục mới để thêm.`);
  }
}
/**
 * Tạo mã & đẩy sang HANG_NHAP cho dòng/các dòng đang chọn trong DATA.
 * Dùng cho menu onOpen (không cần mở Sidebar).
 */
function createItemCode() {
  const ss = SpreadsheetApp.getActive();
  const sh = kho_getSheetByName_(ss, KHO_SOURCE_SHEET_NAME);
  if (!sh) return kho_toast_(`Không tìm thấy sheet ${KHO_SOURCE_SHEET_NAME}.`);

  const headerMap = kho_getHeaderMap_(sh);
  const R = kho_getSourceResolvedMap_(headerMap);

  const maMeta = R.MA_HANG;
  const teamMeta = R.TEAM;
  const tenHangMeta = R.TEN_HANG_MA;
  const nhapKhoMeta = R.NHAP_KHO;

  if (!maMeta) return kho_toast_(`Thiếu cột MA_HANG.`);
  if (!teamMeta) return kho_toast_(`Thiếu cột TEAM.`);
  if (!tenHangMeta) return kho_toast_(`Thiếu cột TEN_HANG.`);

  const maCol = maMeta.col;
  const selRows = kho_pickRowsInMaHangColumn_(ss, sh, maCol);
  if (selRows.length === 0) return kho_toast_('Hãy chọn một hoặc nhiều ô trong cột MA_HANG.');

  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  const values  = lastRow >= 2 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  const maIdx = maMeta.idx;
  const teamIdx = teamMeta.idx;
  const tenHangIdx = tenHangMeta.idx;

  const maExisting = values.map(r => String(r[maIdx] || '').trim());
  const yyMM = kho_toYYMM_(new Date());

  const prefixMaxMap = {};
  maExisting.forEach(code => {
    const m = String(code || '').match(/^(.+?-\w{2}-)(\d{4})-(\d{4})$/);
    if (!m) return;
    const preYY = m[1] + m[2] + '-';
    const n = parseInt(m[3], 10);
    if (!isNaN(n)) prefixMaxMap[preYY] = Math.max(prefixMaxMap[preYY] || 0, n);
  });

  const writePairs = [];
  const nhapKhoRows = [];
  const results = [];

  selRows.forEach(row => {
    if (row <= 1 || row > lastRow) {
      results.push(`Dòng ${row}: bỏ qua (ngoài phạm vi).`);
      return;
    }

    const data = values[row - 2];
    const team = kho_normalizeText_(data[teamIdx] || '');
    const tenHang = String(data[tenHangIdx] || '').trim();

    if (!team) {
      results.push(`Dòng ${row}: thiếu TEAM → bỏ qua.`);
      return;
    }
    if (!tenHang) {
      results.push(`Dòng ${row}: thiếu TEN_HANG → bỏ qua.`);
      return;
    }

    const ab = kho_resolveLoaiAbbr2_(tenHang);
    if (!ab) {
      results.push(`Dòng ${row}: không tìm được ABBR2 cho "${tenHang}" → bỏ qua.`);
      return;
    }

    const prefix = `${team}-${ab}-`;
    const fullPrefix = prefix + yyMM + '-';

    let curMax = prefixMaxMap[fullPrefix] || 0;
    let candidate = '';
    let guard = 0;

    do {
      curMax++;
      candidate = `${fullPrefix}${('0000' + curMax).slice(-4)}`;
      guard++;
      if (guard > 10000) throw new Error('Guard overflow while generating codes.');
    } while (maExisting.includes(candidate) || writePairs.some(p => p.value === candidate));

    prefixMaxMap[fullPrefix] = curMax;
    writePairs.push({ row, col: maCol, value: candidate });
    nhapKhoRows.push(row);
    results.push(`Dòng ${row}: ${candidate}`);
  });

  if (writePairs.length > 0) {
    writePairs.forEach(p => sh.getRange(p.row, p.col).setValue(p.value));

    if (nhapKhoMeta && nhapKhoMeta.col) {
      const uniqueRows = Array.from(new Set(nhapKhoRows));
      uniqueRows.forEach(r => sh.getRange(r, nhapKhoMeta.col).setValue("Đã nhập kho"));
    }

    kho_toast_(`✅ Đã tạo ${writePairs.length} mã. (${results.length} dòng xử lý)`);
  } else {
    kho_toast_('Không có dòng hợp lệ để tạo mã.');
  }

  console.log('[createItemCode] Result:\n' + results.join('\n'));
}

/* ===================== PUBLIC GIỮ TƯƠNG THÍCH ===================== */
/**
 * Tạo mã & đẩy sang HANG_NHAP cho dòng/các dòng đang chọn trong DATA.
 * Dùng cho menu onOpen (không cần mở Sidebar).
 */
function createItemCodeAndPush_FromMenu() {
  createItemCode();
  pushToWarehouse();
}
function markHandover_FromMenu() {
  const ss = SpreadsheetApp.getActive();
  const sh = kho_getSheetByName_(ss, KHO_SOURCE_SHEET_NAME);
  if (!sh) return kho_toast_(`Không tìm thấy sheet ${KHO_SOURCE_SHEET_NAME}.`);

  const rng = ss.getActiveRange();
  if (!rng || rng.getRow() <= 1) {
    return kho_toast_('Hãy chọn một ô dữ liệu.');
  }

  const row = rng.getRow();
  const res = procureMarkHandoverByRow({ rowIndex: row });

  if (!res || !res.success) {
    return kho_toast_('❌ ' + ((res && res.message) || 'Không ghi nhận được bàn giao.'));
  }

  kho_toast_('✅ Đã ghi nhận bàn giao');
}
function getActiveRowData() {
  const ss = SpreadsheetApp.getActive();
  const sh = kho_getSheetByName_(ss, KHO_SOURCE_SHEET_NAME);
  if (!sh) return { success:false, message:`Không tìm thấy sheet ${KHO_SOURCE_SHEET_NAME}.` };
  const rng = ss.getActiveRange();
  if (!rng || rng.getRow() <= 1) return { success:false, message:`Hãy chọn một ô dữ liệu.` };

  const lastCol = sh.getLastColumn();
  const header = sh.getRange(1,1,1,lastCol).getValues()[0];
  const rowVals = sh.getRange(rng.getRow(), 1, 1, lastCol).getValues()[0];
  const obj = {};
  header.forEach((h,i)=>{ if(h) obj[String(h).trim()] = rowVals[i]; });
  return { success:true, data:{ row:rng.getRow(), rowData: obj } };
}

function getConfig() {
  return {
    success: true,
    data: {
      SOURCE_SHEET_NAME: KHO_SOURCE_SHEET_NAME,
      TARGET_FILE_ID: KHO_TARGET_FILE_ID,
      TARGET_SHEET_NAME: KHO_TARGET_SHEET_NAME,
      DICT_SHEET_NAME: KHO_DICT_SHEET_NAME,
      MA_HANG_COLUMN_NAME: KHO_MA_HANG_COL_NAME,
      TEAM_COLUMN_NAME: KHO_TEAM_COL_NAME,
      TEN_HANG_COLUMN_NAME: 'TEN_HANG',
      LOAI_HH_COLUMN_NAME: 'LOAI_HH',
      TARGET_HEADERS: KHO_TARGET_HEADERS,
      DATE_TZ: KHO_DATE_TZ
    }
  };
}

/* ===================== HELPERS (KHO) ===================== */
// Bản gốc: getSheetByName_, getHeaderMap_, normalizeText_, toYYMM_, resolveLoaiAbbr2_...
// (đổi tiền tố kho_ để tránh đụng tên hàm khác module) 【26†/mnt/data/code.txt:contentReference[oaicite:12]{index=12}*/
function kho_getSheetByName_(ss, name) {
  try { return ss.getSheetByName(name) || null; } catch(_) { return null; }
}
function kho_getHeaderMap_(sheet) {
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) return {};
  const header = sheet.getRange(1,1,1,lastCol).getValues()[0];
  const map = {};
  header.forEach((h,i)=>{ if(h){ map[String(h).trim()] = {col:i+1, idx:i}; } });
  return map;
}
function kho_findHeaderByAliases_(headerMap, aliases) {
  if (!headerMap || !aliases || !aliases.length) return null;

  const keys = Object.keys(headerMap);
  const norm = s => String(s || '').trim().toUpperCase();

  for (const alias of aliases) {
    const found = keys.find(k => norm(k) === norm(alias));
    if (found) {
      return {
        name: found,
        col: headerMap[found].col,
        idx: headerMap[found].idx
      };
    }
  }
  return null;
}

function kho_getSourceResolvedMap_(headerMap) {
  const out = {};
  Object.keys(KHO_SOURCE_ALIASES).forEach(key => {
    out[key] = kho_findHeaderByAliases_(headerMap, KHO_SOURCE_ALIASES[key]);
  });
  return out;
}
function kho_normalizeText_(s) {
  return String(s||'').trim().replace(/\s+/g,' ').toUpperCase();
}
function kho_toYYMM_(date) {
  const y = date.getFullYear();
  const m = date.getMonth()+1;
  return String(y).slice(-2)+('0'+m).slice(-2);
}
/**
 * Tra ABBR2 chỉ từ DM_TU_DIEN_LOAI.
 * - Hỗ trợ alias trong ô LOAI_HH (ngăn cách ; , | / ).
 * - So khớp không phân biệt hoa/thường và tự bỏ dấu tiếng Việt.
 * - Nếu không tìm thấy → fallback sinh 2 ký tự đầu của chữ cái đầu các từ.
 */
function kho_resolveLoaiAbbr2_(loai) {
  const ss = SpreadsheetApp.getActive();
  const src = String(loai||'').trim();
  if (!src) return 'XX';

  const norm = s => String(s||'')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'') // bỏ dấu tiếng Việt
    .replace(/\s+/g,' ')
    .trim().toUpperCase();

  const srcKey = norm(src);

  const sh = kho_getSheetByName_(ss, KHO_DICT_SHEET_NAME);
  if (sh) {
    const map = kho_getHeaderMap_(sh);
    const colLoai = map['LOAI_HH']?.col;
    const colAbbr = map['ABBR2']?.col;
    if (colLoai && colAbbr) {
      const last = sh.getLastRow();
      if (last >= 2) {
        const vals = sh.getRange(2,1,last-1, sh.getLastColumn()).getValues();
        const loIdx = colLoai-1, abIdx = colAbbr-1;
        let bestMatch = null;

        for (let i=0; i<vals.length; i++) {
          const aliasesRaw = String(vals[i][loIdx] || '');
          const ab = String(vals[i][abIdx] || '').trim();
          if (!ab) continue;
          const aliases = aliasesRaw.split(/[;,|/]/).map(t => norm(t)).filter(Boolean);

          for (const alias of aliases) {
            // Ưu tiên alias chứa trong srcKey hoặc srcKey chứa alias
            if (srcKey.includes(alias) || alias.includes(srcKey)) {
              if (!bestMatch || alias.length > bestMatch.alias.length) {
                bestMatch = { ab, alias };
              }
            }
          }
        }

        if (bestMatch) return bestMatch.ab.toUpperCase().slice(0,2);
      }
    }
  }

  // fallback — nếu không match alias nào
  const initials = srcKey.split(/[^A-Z0-9]+/).filter(Boolean).map(w => w[0]).join('');
  let two = (initials || srcKey.replace(/[^A-Z]/g,'')).slice(0,2);
  if (two.length===1) two = two+two;
  if (!two) two = 'XX';
  return two;
}
function kho_ensureTargetSheetAndHeaders_(ss, sheetName, headers) {
  let sh = kho_getSheetByName_(ss, sheetName);
  if (!sh) sh = ss.insertSheet(sheetName);
  if (sh.getLastRow() < 1) {
    sh.getRange(1,1,1,headers.length).setValues([headers]);
  } else {
    const cur = sh.getRange(1,1,1,Math.max(headers.length, sh.getLastColumn())).getValues()[0];
    let changed = false;
    const finalH = headers.slice();
    for (let i=0;i<headers.length;i++) if (cur[i] !== headers[i]) changed = true;
    if (changed) {
      sh.getRange(1,1,1,headers.length).setValues([finalH]);
      if (sh.getLastColumn() > headers.length) {
        sh.deleteColumns(headers.length+1, sh.getLastColumn()-headers.length);
      }
    }
  }
  return sh;
}
function kho_toast_(msg) {
  try { SpreadsheetApp.getActive()?.toast(String(msg||''), 'Thông báo', 4); } catch(_){}
}
function kho_pickRowsInMaHangColumn_(ss, sh, maCol) {
  const rows = new Set();
  const rangeList = ss.getActiveRangeList();
  if (rangeList) {
    rangeList.getRanges().forEach(r => {
      const r1 = r.getRow(); const r2 = r1 + r.getNumRows() - 1;
      const c1 = r.getColumn(); const c2 = c1 + r.getNumColumns() - 1;
      if (maCol < c1 || maCol > c2) return;
      for (let row=r1; row<=r2; row++) if (row>1) rows.add(row);
    });
  } else {
    const r = ss.getActiveRange();
    if (!r) return [];
    if (r.getColumn() !== maCol) return [];
    for (let i=0;i<r.getNumRows();i++) {
      const row = r.getRow()+i;
      if (row>1) rows.add(row);
    }
  }
  return Array.from(rows).sort((a,b)=>a-b);
}

/* ===================== DỮ LIỆU TỪ ĐIỂN MẪU ===================== */
// Seed list như file gốc (rút gọn chú thích, giữ nội dung). 【26†/mnt/data/code.txt:contentReference[oaicite:13]{index=13}*/
function kho_getLoaiDictionarySeed_() {
  const rows = [
    {LOAI_HH:'Áo thun; Tshirt; TEE; T-SHIRT; ÁO THUN', ABBR2:'TS', MO_TA:'Áo thun in/thêu logo', NHOM:'May mặc'},
    {LOAI_HH:'Đồng phục', ABBR2:'DP', MO_TA:'Đồng phục công ty/đội nhóm', NHOM:'May mặc'},
    {LOAI_HH:'Áo sơ mi', ABBR2:'SM', MO_TA:'Sơ mi đồng phục/đặt may', NHOM:'May mặc'},
    {LOAI_HH:'Quần tây', ABBR2:'QT', MO_TA:'Quần tây đồng phục', NHOM:'May mặc'},
    {LOAI_HH:'Mũ nón', ABBR2:'MN', MO_TA:'Nón lưỡi trai, bucket', NHOM:'May mặc'},

    {LOAI_HH:'Gia công kim loại', ABBR2:'KL', MO_TA:'CNC, cắt laser, chấn, hàn', NHOM:'Gia công'},
    {LOAI_HH:'Gia công gỗ', ABBR2:'GO', MO_TA:'CNC gỗ, sơn PU', NHOM:'Gia công'},
    {LOAI_HH:'Gia công nhựa', ABBR2:'NH', MO_TA:'Ép nhựa, in-mold', NHOM:'Gia công'},
    {LOAI_HH:'Cơ khí chính xác', ABBR2:'CK', MO_TA:'Tiện, phay, mài, khuôn', NHOM:'Gia công'},

    {LOAI_HH:'In ấn', ABBR2:'IN', MO_TA:'In offset, kỹ thuật số', NHOM:'Chế tác/In ấn'},
    {LOAI_HH:'In UV', ABBR2:'UV', MO_TA:'In UV vật liệu phẳng', NHOM:'Chế tác/In ấn'},
    {LOAI_HH:'Khắc laser', ABBR2:'LS', MO_TA:'Khắc laser gỗ/kim loại', NHOM:'Chế tác/In ấn'},
    {LOAI_HH:'Ép kim', ABBR2:'EK', MO_TA:'Hot-stamp foil', NHOM:'Chế tác/In ấn'},

    {LOAI_HH:'Bao bì hộp giấy', ABBR2:'BB', MO_TA:'Hộp giấy, kraft, duplex', NHOM:'Bao bì'},
    {LOAI_HH:'Túi giấy', ABBR2:'TG', MO_TA:'Túi giấy in logo', NHOM:'Bao bì'},
    {LOAI_HH:'Tem nhãn', ABBR2:'TN', MO_TA:'Tem decal, tem bảo hành', NHOM:'Bao bì'},

    {LOAI_HH:'Vật tư văn phòng', ABBR2:'VP', MO_TA:'Giấy in, mực, bút...', NHOM:'Vật tư'},
    {LOAI_HH:'Công cụ dụng cụ', ABBR2:'CC', MO_TA:'Dụng cụ thi công, sửa chữa', NHOM:'Vật tư'},
    {LOAI_HH:'PPE an toàn', ABBR2:'PE', MO_TA:'Găng tay, giày, nón bảo hộ', NHOM:'Vật tư'},

    {LOAI_HH:'Thiết bị CNTT', ABBR2:'IT', MO_TA:'Laptop, màn hình, router', NHOM:'Thiết bị'},
    {LOAI_HH:'Phần mềm', ABBR2:'PM', MO_TA:'Bản quyền phần mềm, SaaS', NHOM:'Thiết bị'},

    {LOAI_HH:'Dịch vụ bảo trì', ABBR2:'BT', MO_TA:'Bảo trì/sửa chữa thiết bị', NHOM:'Dịch vụ'},
    {LOAI_HH:'Dịch vụ vận chuyển', ABBR2:'VC', MO_TA:'Logistics, giao nhận', NHOM:'Dịch vụ'},
    {LOAI_HH:'Hội nghị - Sự kiện', ABBR2:'SE', MO_TA:'Tổ chức sự kiện', NHOM:'Dịch vụ'},
    {LOAI_HH:'Quảng cáo Digital', ABBR2:'QC', MO_TA:'Ads, KOL/KOC', NHOM:'Dịch vụ'},
    {LOAI_HH:'Sản xuất nội dung', ABBR2:'ND', MO_TA:'Photo/Video/Thiết kế', NHOM:'Dịch vụ'},
    {LOAI_HH:'Quà tặng doanh nghiệp', ABBR2:'QT', MO_TA:'Giftset, vật phẩm branding', NHOM:'Quà tặng'},

    {LOAI_HH:'PCB/SMT', ABBR2:'PB', MO_TA:'Mạch in, lắp linh kiện SMT', NHOM:'Điện tử'},
    {LOAI_HH:'In 3D', ABBR2:'I3', MO_TA:'In 3D FDM/SLA/SLS', NHOM:'Tạo mẫu'},
    {LOAI_HH:'Sơn tĩnh điện', ABBR2:'SD', MO_TA:'Powder coating', NHOM:'Gia công hoàn thiện'},
    {LOAI_HH:'Mạ kim loại', ABBR2:'MK', MO_TA:'Mạ Niken/Crôm/Kẽm', NHOM:'Gia công hoàn thiện'}
  ];
  return rows;
}
// ==========================================================
// MAINMERGED.GS — PHẦN 6: PURCHASING WEBAPP BACKEND
// Gốc: WebApp.gs.txt (Garena Purchasing System)
// Bao gồm: doGet(), getInitData(), createOrder(), searchRecords(),
// updateRowInline(), deleteOrder()...
// ==========================================================

/******************** HELPERS ********************/
function _ss(){
  // Ưu tiên getActiveSpreadsheet() để tránh lỗi scope oauth khi dùng openById() trong WebApp context
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) {
      var activeId = active.getId();
      var configId = String((PUR_BACKEND && PUR_BACKEND.SPREADSHEET_ID) || '').trim();
      // Nếu SPREADSHEET_ID trống hoặc khớp với file hiện tại → dùng active (an toàn nhất)
      if (!configId || configId === activeId) return active;
      // Nếu khác → thử openById nhưng fallback về active nếu lỗi
      try { return SpreadsheetApp.openById(configId); } catch(_) { return active; }
    }
  } catch(_) {}
  // Last resort
  return SpreadsheetApp.openById(PUR_BACKEND.SPREADSHEET_ID);
}
function _sheet(){return _ss().getSheetByName(PUR_BACKEND.SHEET_NAME);}
function _startCol_(){
  const sh=_sheet();
  const header=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const idx=header.indexOf('MA_DH');
  return idx>=0?idx+1:1;
}
function pur_formatDateForDisplay(d) {
  try {
    if (d === null || d === undefined) return '';
    if (Object.prototype.toString.call(d) === '[object Date]') {
      if (isNaN(d.getTime())) return '';
      if (d.getTime() === 0) return '';
      return Utilities.formatDate(d, PUR_BACKEND.DATE_TZ, PUR_BACKEND.DATE_DISPLAY);
    }
    if (typeof d === 'number') {
      if (d <= 0 || d < 10000) return '';
      return Utilities.formatDate(new Date(d), PUR_BACKEND.DATE_TZ, PUR_BACKEND.DATE_DISPLAY);
    }
    const s = String(d).trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, day] = s.split('-');
      const dt = new Date(+y, +m - 1, +day);
      if (isNaN(dt)) return '';
      return Utilities.formatDate(dt, PUR_BACKEND.DATE_TZ, PUR_BACKEND.DATE_DISPLAY);
    }
    if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) return s;
    const dt2 = new Date(s);
    if (isNaN(dt2)) return '';
    return Utilities.formatDate(dt2, PUR_BACKEND.DATE_TZ, PUR_BACKEND.DATE_DISPLAY);
  } catch (e) {
    return '';
  }
}
function pur_parseDate(str) {
  if (!str) return '';
  if (Object.prototype.toString.call(str) === '[object Date]') return str;
  const s = String(str).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.split('T')[0].split('-');
    const dt = new Date(+y, +m - 1, +d);
    return isNaN(dt) ? '' : dt;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) {
    let [d, m, y] = s.split('/');
    if (y.length === 2) y = '20' + y;
    const dt = new Date(+y, +m - 1, +d);
    return isNaN(dt) ? '' : dt;
  }
  const dt = new Date(s);
  return isNaN(dt) ? '' : dt;
}
function pur_checkDomain(){
  const email=Session.getActiveUser().getEmail()||'';const domain=email.split('@').pop();
  return{email,domain,allowed:domain===PUR_BACKEND.ALLOWED_DOMAIN};
}
function include(name){return HtmlService.createHtmlOutputFromFile(name).getContent();}
function pur_toDriveUrl(id){return `https://drive.google.com/file/d/${id}/view`;}
// === AUDIT COLUMNS (tự tạo nếu thiếu) =======================
const AUDIT_HEADERS = ['CREATED_BY','CREATED_AT'];

function ensureAuditHeaders_() {
  const sh = _sheet();                        // dùng helper phần 6
  const lastCol = sh.getLastColumn();
  const header  = sh.getRange(1,1,1,lastCol).getValues()[0].map(v=>String(v||'').trim());

  let needWrite = false;
  AUDIT_HEADERS.forEach(h => {
    if (!header.includes(h)) {
      sh.insertColumnAfter(sh.getLastColumn());
      sh.getRange(1, sh.getLastColumn()).setValue(h);
      needWrite = true;
    }
  });

  // Trả về chỉ số cột (1-based) sau khi đảm bảo tồn tại
  const finalHeader = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(v=>String(v||'').trim());
  return {
    cBy:  finalHeader.indexOf('CREATED_BY')  + 1,
    cAt:  finalHeader.indexOf('CREATED_AT')  + 1
  };
}

// Email người thực thi – đã có getActorEmail_ ở phần 3, fallback nếu chưa load
function _actorEmail_() {
  try { return (typeof getActorEmail_ === 'function') ? getActorEmail_() : (Session.getActiveUser().getEmail() || ''); }
  catch(_) { return ''; }
}
// Mã hoá header UTF-8 theo RFC 2047 để Subject không bị vỡ dấu
function _encodeHeaderUTF8_(s) {
  var bytes = Utilities.newBlob(String(s || "")).getBytes();
  var b64   = Utilities.base64Encode(bytes);
  return "=?UTF-8?B?" + b64 + "?=";
}

/******************** MÃ ĐƠN HÀNG ********************/
function nextMaDh(team){
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const sh=_sheet();const start=_startCol_();
    const vals=sh.getRange(2,start,Math.max(0,sh.getLastRow()-1),1).getValues().flat();
    const year=String(new Date().getFullYear()).slice(-2);
    const prefix=`RQ-${team}-${year}-`;
    let max=0;
    vals.forEach(v=>{
      const s=String(v||'').trim();
      if(s.startsWith(prefix)){
        const num=parseInt(s.split('-').pop());
        if(!isNaN(num)&&num>max)max=num;
      }
    });
    const next=('0000'+(max+1)).slice(-4);
    return prefix+next;
  }finally{lock.releaseLock();}
}

/**
 * Sinh ID_ITEM duy nhất cho 1 dòng hàng hóa — độc lập với vị trí dòng trong sheet.
 * Format giống ID sẵn có của V4_TRACK (TH_...) để đồng nhất quy ước đặt tên.
 */
function generateIdItem_(){
  const now = new Date();
  const ts = Utilities.formatDate(now, (CONFIG && CONFIG.DATE_TZ) || "Asia/Ho_Chi_Minh", "yyyyMMddHHmmss");
  const rand = Math.floor(Math.random() * 1000);
  return "IT_" + ts + "_" + ("00" + rand).slice(-3);
}

/**
 * Tìm rowIndex hiện tại của 1 dòng theo ID_ITEM (không phụ thuộc vị trí vật lý).
 * Dùng để các action nhận idItem thay vì rowIndex, phòng trường hợp rowIndex
 * bị lệch do thao tác thủ công ngoài ý muốn trên Google Sheet.
 */
function _findRowByIdItem_(idItem){
  idItem = String(idItem || '').trim();
  if (!idItem) return 0;

  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);
  const H = {};
  headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i + 1; });
  if (!H['ID_ITEM']) return 0;

  const lastRow = sh.getLastRow();
  if (lastRow < 2) return 0;

  const vals = sh.getRange(2, H['ID_ITEM'], lastRow - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === idItem) return i + 2;
  }
  return 0;
}

/**
 * Backfill ID_ITEM cho các dòng cũ chưa có (chạy 1 lần từ Apps Script editor).
 * An toàn: chỉ ghi vào các dòng đang trống ID_ITEM, không đụng dữ liệu khác.
 */
function procureBackfillIdItem_(){
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);
  const H = {};
  headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i + 1; });

  const colIdItem = ensureColByName_('ID_ITEM');
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return { success: true, message: 'Không có dòng nào cần backfill.', count: 0 };

  const idVals = sh.getRange(2, colIdItem, lastRow - 1, 1).getValues();
  const colMaDh = H['MA_DH'];
  let count = 0;

  for (let i = 0; i < idVals.length; i++) {
    const cur = String(idVals[i][0] || '').trim();
    if (cur) continue; // đã có ID_ITEM rồi, bỏ qua

    // Bỏ qua dòng hoàn toàn rỗng (không có MA_DH) để tránh sinh ID rác
    if (colMaDh) {
      const ma = String(sh.getRange(i + 2, colMaDh).getValue() || '').trim();
      if (!ma) continue;
    }

    sh.getRange(i + 2, colIdItem).setValue(generateIdItem_());
    count++;
  }

  return { success: true, message: 'Đã backfill ID_ITEM cho ' + count + ' dòng.', count: count };
}

/******************** doGet + Init ********************/
function doGetPurchasing(){
  const {allowed,email,domain}=pur_checkDomain();
  if(!allowed){
    return HtmlService.createHtmlOutput(
      `<html><body style="font-family:sans-serif;padding:40px"><h2>Truy cập bị từ chối</h2><p>Chỉ người dùng @${PUR_BACKEND.ALLOWED_DOMAIN} được phép.</p><p>Email: ${email}</p></body></html>`
    );
  }
  const t=HtmlService.createTemplateFromFile('Index');
  t.APP_TITLE='Garena Purchasing System';
  return t.evaluate().setTitle('Garena Purchasing').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getInitData(){
  try{
    const {allowed,email,domain}=pur_checkDomain();
    if(!allowed) return {success:false,message:'Không có quyền truy cập'};

    const ss = _ss();

    // ====== NCC từ DM_NCC (giữ nguyên) ======
    let nccList=[];
    const shNcc = ss.getSheetByName('DM_NCC');
    if (shNcc) {
      const lastRow = shNcc.getLastRow();
      if (lastRow >= 2) {
        const pairs = shNcc.getRange(2,1,lastRow-1,2).getValues();
        nccList = pairs
          .filter(r => (r[0]||'').toString().trim() !== '')
          .map(r => ({ ncc: String(r[0]).trim(), master: String(r[1]||'').trim() }));
      }
    }

    // ====== TEAM từ DM_TEAM (MỚI) ======
    // Lấy cột A = TEAM (bắt buộc). Nếu có cột B = PM thì cũng gửi kèm (không bắt buộc).
    let teamList=[];
    const shTeam = ss.getSheetByName('DM_TEAM');
    if (shTeam) {
      const lastRow = shTeam.getLastRow();
      const lastCol = shTeam.getLastColumn();
      if (lastRow >= 2) {
        const vals = shTeam.getRange(2,1,lastRow-1, Math.max(2,lastCol)).getValues();
        teamList = vals
          .map(r => ({ team: String(r[0]||'').trim(), pm: String(r[1]||'').trim() }))
          .filter(x => x.team);
      }
    }

    return {success:true,data:{email,domain, nccList, teamList}};
  }catch(err){
    return {success:false,message:err.message};
  }
}

/******************** Upload File ********************/
function saveBase64File_(base64, name, mime, maDh) {
  const res = pur_saveBase64FileToOrderFolder_({
    maDh: maDh,
    base64: base64,
    name: name,
    mime: mime,
    subfolderName: PUR_DRIVE_SUBFOLDERS.QUOTATION
  });
  return res.fileUrl;
}
function saveDeliveryDocumentBase64_(base64, name, mime, maDh) {
  return pur_saveBase64FileToOrderFolder_({
    maDh: maDh,
    base64: base64,
    name: name,
    mime: mime,
    subfolderName: PUR_DRIVE_SUBFOLDERS.DELIVERY_DOCS
  });
}
function pur_parseVatPercent_(v) {
  var s = String(v || '').trim();
  if (!s) return 0;

  s = s.replace('%', '').replace(',', '.').trim();
  var n = Number(s);
  if (!isFinite(n)) return 0;

  // dữ liệu cũ: 0.08 -> 8
  if (n > 0 && n <= 1) return n * 100;

  return n;
}

function pur_formatVatPercent_(v) {
  var n = pur_parseVatPercent_(v);
  return n + '%';
}

function pur_vatPercentToRate_(v) {
  return pur_parseVatPercent_(v) / 100;
}
/******************** CRUD MAIN ********************/
function createOrder(header, lines){
  try{
    const {allowed} = pur_checkDomain();
    if (!allowed) return {success:false, message:'Không có quyền'};

    const sh = _sheet();

    if (!Array.isArray(lines) || !lines.length) {
      return {success:false, message:'Chưa có dòng hàng hóa để lưu'};
    }

    const { cBy, cAt } = ensureAuditHeaders_();
    ensureColByName_('ID_ITEM'); // đảm bảo cột tồn tại để setCellByHeader_ ghi được ngay từ dòng đầu

    if (!header.MA_DH) header.MA_DH = nextMaDh(header.TEAM);
    const maDh = header.MA_DH;
    const now = new Date();
    const createdBy = _actorEmail_();

    const headers = _headers_(sh);
    const headerMap = {};
    headers.forEach((h, i) => {
      const key = String(h || '').trim();
      if (key) headerMap[key] = i;
    });

    function setCellByHeader_(rowArr, headerName, value) {
      if (headerMap.hasOwnProperty(headerName)) {
        rowArr[headerMap[headerName]] = value;
      }
    }

    const lastRowBefore = sh.getLastRow();
    const startWriteRow = lastRowBefore + 1;
    const startStt = Math.max(1, lastRowBefore);

    // ── Load PM map 1 lần trước khi loop ──
    let _pmMap = {};
    try {
      const _shDmTeam = sh.getParent().getSheetByName('DM_TEAM');
      if (_shDmTeam) _pmMap = getTeamMap_(_shDmTeam);
    } catch(_) {}

    const rowsToWrite = [];

    lines.forEach((l, idx) => {
      if (l._file && l._file.base64) {
        try {
          l.FILE_BG = saveBase64File_(l._file.base64, l._file.name, l._file.mimeType, maDh);
        } catch(eFile) {
          // Lưu file thất bại nhưng vẫn tiếp tục lưu đơn
          Logger.log('saveBase64File_ warning (row ' + (idx+1) + '): ' + eFile.message);
          l.FILE_BG = '';
          // Ghi lại lỗi vào GHI_CHU để user biết
          l.GHI_CHU = (l.GHI_CHU ? l.GHI_CHU + ' | ' : '') + '[File đính kèm chưa lưu được: ' + eFile.message + ']';
        }
      }

      const sl = Number(l.SO_LUONG || 0);
      const dg = Number(l.DON_GIA || 0);
      const vatPercent = pur_parseVatPercent_(l.VAT || 0);
      const vatRate = vatPercent / 100;

      const tt = sl * dg;
      const thue = tt * vatRate;
      const tong = tt + thue;

      const row = new Array(headers.length).fill('');

      setCellByHeader_(row, 'STT', startStt + idx);
      setCellByHeader_(row, 'ID_ITEM', generateIdItem_());
      setCellByHeader_(row, 'MA_DH', maDh);
      setCellByHeader_(row, 'TIEN_TRINH', header.TIEN_TRINH || 'Mới');
      setCellByHeader_(row, 'DIEM_NHAN', header.DIEM_NHAN || '');
      setCellByHeader_(row, 'NGAY_YC', pur_parseDate(header.NGAY_YC) || now);
      setCellByHeader_(row, 'NGAY_NHAN', pur_parseDate(header.NGAY_NHAN) || '');
      setCellByHeader_(row, 'EMAIL', header.EMAIL || '');
      setCellByHeader_(row, 'TEN', header.TEN || '');
      setCellByHeader_(row, 'TEAM', header.TEAM || '');

      // ── Fill DAI_DIEN_CTY_KY, CHUC_VU_DAI_DIEN_CTY, PM ngay khi lưu ──
      const _team = String(header.TEAM || '').trim();
      if (_team) {
        const _dd = getDaiDienByTeam_(_team);
        setCellByHeader_(row, 'DAI_DIEN_CTY_KY',      _dd.daiDien);
        setCellByHeader_(row, 'CHUC_VU_DAI_DIEN_CTY', _dd.chucVu);
        const _pm = _pmMap[_team] || '';
        if (_pm) setCellByHeader_(row, 'PM', _pm);
      }
      setCellByHeader_(row, 'TEN_DU_AN', header.TEN_DU_AN || '');
      setCellByHeader_(row, 'HANG_MUC', header.HANG_MUC || '');

      setCellByHeader_(row, 'LOAI_HH', l.LOAI_HH || '');
      setCellByHeader_(row, 'TEN_HANG', l.TEN_HANG || '');
      setCellByHeader_(row, 'MO_TA_NGAN', l.MO_TA_NGAN || '');
      setCellByHeader_(row, 'THIET_KE', l.THIET_KE || '');
      setCellByHeader_(row, 'GHI_CHU', l.GHI_CHU || '');
      setCellByHeader_(row, 'NGAY_THUE', pur_parseDate(l.NGAY_THUE) || '');
      setCellByHeader_(row, 'NGAY_TRA', pur_parseDate(l.NGAY_TRA) || '');

      setCellByHeader_(row, 'SO_LUONG', sl);
      setCellByHeader_(row, 'DON_GIA', dg);
      setCellByHeader_(row, 'VAT', l.VAT || '');
      setCellByHeader_(row, 'TIEN_THUE', thue);
      setCellByHeader_(row, 'THANH_TIEN', tt);
      setCellByHeader_(row, 'TONG_TIEN', tong);

      setCellByHeader_(row, 'DVT', l.DVT || '');
      setCellByHeader_(row, 'FILE_BG', l.FILE_BG || '');
      setCellByHeader_(row, 'SO_PR', l.SO_PR || '');
      setCellByHeader_(row, 'NCC', l.NCC || '');
      setCellByHeader_(row, 'MASTER_CONTRACT', l.MASTER_CONTRACT || '');

      rowsToWrite.push(row);
    });

    // Ghi batch 1 lần
    sh.getRange(startWriteRow, 1, rowsToWrite.length, headers.length).setValues(rowsToWrite);

    // Audit batch
    if (cBy > 0) {
      sh.getRange(startWriteRow, cBy, rowsToWrite.length, 1)
        .setValues(rowsToWrite.map(() => [createdBy]));
    }
    if (cAt > 0) {
      sh.getRange(startWriteRow, cAt, rowsToWrite.length, 1)
        .setValues(rowsToWrite.map(() => [now]));
    }

    // Ghi job hậu xử lý để trigger nền chạy
    enqueuePostSaveJob_(maDh, startWriteRow, rowsToWrite.length);

    return {
      success:true,
      message:`✅ Đã lưu ${maDh}`,
      data:{
        MA_DH: maDh,
        startRow: startWriteRow,
        rowCount: rowsToWrite.length
      }
    };

  } catch(err) {
    return {success:false, message:err.message};
  }
}
/************************************************************
 * THÊM / XÓA DÒNG HÀNG HÓA CHO ĐƠN ĐÃ TỒN TẠI
 * — Thêm dòng: tái dùng nguyên createOrder() (chỉ truyền sẵn MA_DH),
 *   không viết logic ghi sheet mới → thừa hưởng audit, PM map, file
 *   đính kèm, post-save queue sẵn có.
 * — Xóa dòng: LUÔN soft-delete (cờ DA_XOA), không deleteRow() vật lý,
 *   vì rowIndex đang là khóa sống cho ảnh/báo giá/kho/hợp đồng/thanh
 *   toán của TOÀN BỘ sheet — xóa thật sẽ làm lệch rowIndex các dòng
 *   phía dưới thuộc về đơn khác.
 ************************************************************/
function procureGetOrderHeaderByMaDh_(maDh) {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var headers = _headers_(sh);
  var H = {};
  headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i + 1; });

  var lr = sh.getLastRow();
  if (lr < 2 || !H['MA_DH']) return null;

  var lastCol = sh.getLastColumn();
  var vals = sh.getRange(2, 1, lr - 1, lastCol).getValues();

  for (var i = 0; i < vals.length; i++) {
    var row = vals[i];
    var rowMa = String(row[H['MA_DH'] - 1] || '').trim();
    if (rowMa !== String(maDh || '').trim()) continue;

    var rowDaXoa = H['DA_XOA'] ? String(row[H['DA_XOA'] - 1] || '').trim().toUpperCase() : '';
    if (rowDaXoa === 'TRUE') continue; // bỏ qua dòng đã xóa mềm khi lấy mẫu header

    return {
      rowNumber:  i + 2,
      TEN_DU_AN:  H['TEN_DU_AN'] ? row[H['TEN_DU_AN'] - 1] : '',
      TEAM:       H['TEAM']      ? row[H['TEAM']      - 1] : '',
      EMAIL:      H['EMAIL']     ? row[H['EMAIL']     - 1] : '',
      TEN:        H['TEN']       ? row[H['TEN']       - 1] : '',
      DIEM_NHAN:  H['DIEM_NHAN'] ? row[H['DIEM_NHAN'] - 1] : '',
      NGAY_YC:    H['NGAY_YC']   ? row[H['NGAY_YC']   - 1] : '',
      NGAY_NHAN:  H['NGAY_NHAN'] ? row[H['NGAY_NHAN'] - 1] : '',
      HANG_MUC:   H['HANG_MUC']  ? row[H['HANG_MUC']  - 1] : '',
      TIEN_TRINH: H['TIEN_TRINH']? row[H['TIEN_TRINH']- 1] : ''
    };
  }
  return null;
}

function procureAddLineToOrder_(payload) {
  try {
    payload = payload || {};
    var maDh = String(payload.maDh || payload.MA_DH || '').trim();
    if (!maDh) return { success: false, message: 'Thiếu mã đơn hàng (MA_DH).' };

    var tenHang = String(payload.TEN_HANG || '').trim();
    if (!tenHang) return { success: false, message: 'Thiếu tên hàng.' };

    var soLuong = Number(payload.SO_LUONG || 0);
    if (!soLuong || soLuong <= 0) return { success: false, message: 'Số lượng phải lớn hơn 0.' };

    var existingHeader = procureGetOrderHeaderByMaDh_(maDh);
    if (!existingHeader) {
      return { success: false, message: 'Không tìm thấy đơn hàng ' + maDh + ' (hoặc đơn không còn dòng nào hợp lệ).' };
    }

    var header = {
      MA_DH:      maDh,
      TEN_DU_AN:  existingHeader.TEN_DU_AN,
      TEAM:       existingHeader.TEAM,
      EMAIL:      existingHeader.EMAIL,
      TEN:        existingHeader.TEN,
      DIEM_NHAN:  existingHeader.DIEM_NHAN,
      NGAY_YC:    existingHeader.NGAY_YC,
      NGAY_NHAN:  existingHeader.NGAY_NHAN,
      HANG_MUC:   existingHeader.HANG_MUC,
      TIEN_TRINH: existingHeader.TIEN_TRINH || 'Mới'
    };

    var line = {
      LOAI_HH:         payload.LOAI_HH || '',
      TEN_HANG:        tenHang,
      MO_TA_NGAN:      payload.MO_TA_NGAN || '',
      DVT:             payload.DVT || '',
      SO_LUONG:        soLuong,
      DON_GIA:         Number(payload.DON_GIA || 0),
      VAT:             payload.VAT || 0,
      SO_PR:           payload.SO_PR || '',
      NCC:             payload.NCC || '',
      MASTER_CONTRACT: payload.MASTER_CONTRACT || '',
      GHI_CHU:         payload.GHI_CHU || ''
    };

    var result = createOrder(header, [line]);
    if (!result || !result.success) {
      return { success: false, message: (result && result.message) || 'Thêm dòng thất bại.' };
    }

    return {
      success: true,
      message: 'Đã thêm dòng "' + tenHang + '" vào đơn ' + maDh,
      data: result.data
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureDeleteLineFromOrder_(payload) {
  try {
    payload = payload || {};
    var row = parseInt(payload.rowIndex, 10);
    if (!row || row <= 1) return { success: false, message: 'rowIndex không hợp lệ.' };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i + 1; });

    if (!H['MA_DH']) return { success: false, message: 'Thiếu cột MA_DH.' };

    var lastCol = sh.getLastColumn();
    var rowVals = sh.getRange(row, 1, 1, lastCol).getValues()[0];

    function g(name){ return H[name] ? rowVals[H[name] - 1] : ''; }
    function gStr(name){ return String(g(name) || '').trim(); }

    var maDh = gStr('MA_DH');
    if (!maDh) return { success: false, message: 'Dòng chưa có MA_DH.' };

    if (gStr('DA_XOA').toUpperCase() === 'TRUE') {
      return { success: false, message: 'Dòng này đã được xóa trước đó.' };
    }

    // ── Guard rails: chặn xóa nếu dòng đã gắn dữ liệu quan trọng ──
    var nhapKho = gStr('NHAP_KHO');
    if (/đã nhập kho|da nhap kho|đã bàn giao|da ban giao/i.test(nhapKho)) {
      return { success: false, message: 'Không thể xóa: dòng đã "' + nhapKho + '" trong kho. Vui lòng xử lý kho trước khi xóa.' };
    }

    var soHopDong = gStr('SO_HOP_DONG');
    var draftHopDong = gStr('DRAFT_HOP_DONG');
    if (soHopDong || draftHopDong) {
      return { success: false, message: 'Không thể xóa: dòng đã có hợp đồng (' + (soHopDong || draftHopDong) + '). Vui lòng hủy hợp đồng trước.' };
    }

    var pay1 = gStr('PAY_1'), pay2 = gStr('PAY_2'), payFull = gStr('PAY_FULL');
    if (pay1 || pay2 || payFull) {
      return { success: false, message: 'Không thể xóa: dòng đã ghi nhận thanh toán. Vui lòng liên hệ Buyer/Kế toán.' };
    }

    // ── Không cho xóa nếu đây là dòng hợp lệ cuối cùng của đơn ──
    var lastRow = sh.getLastRow();
    var idxMa = H['MA_DH'] - 1;
    var idxDaXoa = H['DA_XOA'] ? H['DA_XOA'] - 1 : -1;
    if (lastRow >= 2) {
      var allVals = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
      var activeCount = 0;
      for (var i = 0; i < allVals.length; i++) {
        var r = allVals[i];
        var rMa = String(r[idxMa] || '').trim();
        if (rMa !== maDh) continue;
        var rDaXoa = idxDaXoa >= 0 ? String(r[idxDaXoa] || '').trim().toUpperCase() : '';
        if (rDaXoa === 'TRUE') continue;
        activeCount++;
      }
      if (activeCount <= 1) {
        return { success: false, message: 'Không thể xóa: đây là dòng hàng cuối cùng của đơn ' + maDh + '. Muốn hủy cả đơn, dùng chức năng hủy đơn.' };
      }
    }

    // ── Soft delete: KHÔNG deleteRow() để không làm lệch rowIndex của các đơn khác ──
    var colDaXoa   = ensureColByName_('DA_XOA');
    var colNgayXoa = ensureColByName_('NGAY_XOA');
    var colXoaBoi  = ensureColByName_('XOA_BOI');

    sh.getRange(row, colDaXoa).setValue('TRUE');
    sh.getRange(row, colNgayXoa).setValue(new Date());
    sh.getRange(row, colXoaBoi).setValue(_actorEmail_());

    // ── Dọn sạch tracking liên quan tới dòng này (tái dùng hàm sẵn có) ──
    try { deleteItemProgressByRow_(row); } catch(_) {}
    try { clearTrackingCache_(maDh); } catch(_) {}
    try { if (typeof syncOrderProgressFromData_ === 'function') syncOrderProgressFromData_(maDh); } catch(_) {}

    return {
      success: true,
      message: 'Đã xóa dòng "' + gStr('TEN_HANG') + '" khỏi đơn ' + maDh,
      data: { rowIndex: row, maDh: maDh }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
function ensurePostSaveQueueSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('POST_SAVE_QUEUE');
  if (!sh) {
    sh = ss.insertSheet('POST_SAVE_QUEUE');
    sh.getRange(1, 1, 1, 7).setValues([[
      'CREATED_AT',
      'MA_DH',
      'START_ROW',
      'ROW_COUNT',
      'STATUS',
      'NOTE',
      'DONE_AT'
    ]]);
  }
  return sh;
}

function enqueuePostSaveJob_(maDh, startRow, rowCount) {
  const sh = ensurePostSaveQueueSheet_();
  sh.appendRow([
    new Date(),
    maDh,
    startRow,
    rowCount,
    'PENDING',
    '',
    ''
  ]);

  schedulePostSaveWorker_();
}

function schedulePostSaveWorker_() {
  const triggers = ScriptApp.getProjectTriggers();
  const exists = triggers.some(t => t.getHandlerFunction() === 'runPostSaveQueue_');

  if (exists) return;

  ScriptApp.newTrigger('runPostSaveQueue_')
    .timeBased()
    .after(10 * 1000) // 10 giây sau
    .create();
}

function runPostSaveQueue_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;

  try {
    const shQueue = ensurePostSaveQueueSheet_();
    const lastRow = shQueue.getLastRow();
    if (lastRow < 2) return;

    const values = shQueue.getRange(2, 1, lastRow - 1, 7).getValues();

    for (let i = 0; i < values.length; i++) {
      const rowIndex = i + 2;
      const status = String(values[i][4] || '').trim();
      if (status !== 'PENDING') continue;

      const maDh = String(values[i][1] || '').trim();
      const startRow = Number(values[i][2] || 0);
      const rowCount = Number(values[i][3] || 0);

      try {
        shQueue.getRange(rowIndex, 5).setValue('RUNNING');

        // 1) clear cache
        if (typeof clearTrackingCache_ === 'function' && maDh) {
          clearTrackingCache_(maDh);
        }

        // 2) sync từng dòng vừa lưu
        if (typeof syncSelectedRowToItemProgress_ === 'function' && startRow > 1 && rowCount > 0) {
          for (let r = startRow; r < startRow + rowCount; r++) {
            syncSelectedRowToItemProgress_(r);
          }
        }

        // 3) nếu vẫn cần sync tổng đơn thì để ở đây, không chặn UI nữa
        if (typeof syncOrderProgressFromData_ === 'function' && maDh) {
          syncOrderProgressFromData_(maDh);
        }

        shQueue.getRange(rowIndex, 5).setValue('DONE');
        shQueue.getRange(rowIndex, 6).setValue('OK');
        shQueue.getRange(rowIndex, 7).setValue(new Date());

      } catch (jobErr) {
        shQueue.getRange(rowIndex, 5).setValue('ERROR');
        shQueue.getRange(rowIndex, 6).setValue(jobErr.message || String(jobErr));
        shQueue.getRange(rowIndex, 7).setValue(new Date());
      }
    }

  } finally {
    lock.releaseLock();

    // Xóa trigger chạy 1 lần để tránh tích tụ
    ScriptApp.getProjectTriggers().forEach(t => {
      if (t.getHandlerFunction() === 'runPostSaveQueue_') {
        ScriptApp.deleteTrigger(t);
      }
    });
  }
}
function pur_reindexStt_(){
  const sh=_sheet();const last=sh.getLastRow();if(last<2)return;
  const col=sh.getRange(2,1,last-1,1).getValues();
  for(let i=0;i<col.length;i++)col[i][0]=i+1;
  sh.getRange(2,1,col.length,1).setValues(col);
}

/******************** Search Records ********************/
function searchRecords(query, page, pageSize) {
  try {
    const sh = _sheet();
    const lastRow = sh.getLastRow();
    const lastCol = sh.getLastColumn();

    if (lastRow < 2) {
      return {
        success: true,
        data: {
          records: [],
          total: 0,
          page: 1,
          pageSize: pageSize || PUR_BACKEND.PAGE_SIZE_DEFAULT || 50
        }
      };
    }

    const headers = _headers_(sh);
    const H = {};
    headers.forEach((h, i) => {
      H[String(h || "").trim().toUpperCase()] = i;
    });

    const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();

    let rows = values.map((r, idx) => ({
      _ROW_INDEX: idx + 2,

      MA_DH: H["MA_DH"] != null ? r[H["MA_DH"]] : "",

      TIEN_TRINH: H["TIEN_TRINH"] != null ? r[H["TIEN_TRINH"]] : "",
      DIEM_NHAN: H["DIEM_NHAN"] != null ? r[H["DIEM_NHAN"]] : "",
      NGAY_YC: H["NGAY_YC"] != null ? pur_formatDateForDisplay(r[H["NGAY_YC"]]) : "",
      NGAY_NHAN: H["NGAY_NHAN"] != null ? pur_formatDateForDisplay(r[H["NGAY_NHAN"]]) : "",
      EMAIL: H["EMAIL"] != null ? r[H["EMAIL"]] : "",
      TEN: H["TEN"] != null ? r[H["TEN"]] : "",
      TEAM: H["TEAM"] != null ? r[H["TEAM"]] : "",
      TEN_DU_AN: H["TEN_DU_AN"] != null ? r[H["TEN_DU_AN"]] : "",
      HANG_MUC: H["HANG_MUC"] != null ? r[H["HANG_MUC"]] : "",

      LOAI_HH: H["LOAI_HH"] != null ? r[H["LOAI_HH"]] : "",
      TEN_HANG: H["TEN_HANG"] != null ? r[H["TEN_HANG"]] : "",
      MO_TA_NGAN: H["MO_TA_NGAN"] != null ? r[H["MO_TA_NGAN"]] : "",
      SO_LUONG: H["SO_LUONG"] != null ? r[H["SO_LUONG"]] : "",
      DON_GIA: H["DON_GIA"] != null ? Number(r[H["DON_GIA"]] || 0) : 0,
      VAT: H["VAT"] != null ? r[H["VAT"]] : "",
      TIEN_THUE: H["TIEN_THUE"] != null ? Number(r[H["TIEN_THUE"]] || 0) : 0,
      THANH_TIEN: H["THANH_TIEN"] != null ? Number(r[H["THANH_TIEN"]] || 0) : 0,
      TONG_TIEN: H["TONG_TIEN"] != null ? Number(r[H["TONG_TIEN"]] || 0) : 0,
      DVT: H["DVT"] != null ? r[H["DVT"]] : "",

      FILE_BG: H["FILE_BG"] != null ? r[H["FILE_BG"]] : "",
      THIET_KE: H["THIET_KE"] != null ? r[H["THIET_KE"]] : "",
      GHI_CHU: H["GHI_CHU"] != null ? r[H["GHI_CHU"]] : "",
      NGAY_THUE: H["NGAY_THUE"] != null ? pur_formatDateForDisplay(r[H["NGAY_THUE"]]) : "",
      NGAY_TRA: H["NGAY_TRA"] != null ? pur_formatDateForDisplay(r[H["NGAY_TRA"]]) : "",
      SO_PR: H["SO_PR"] != null ? r[H["SO_PR"]] : "",
      NCC: H["NCC"] != null ? r[H["NCC"]] : "",
      MASTER_CONTRACT: H["MASTER_CONTRACT"] != null ? r[H["MASTER_CONTRACT"]] : "",

      MA_HANG: H["MA_HANG"] != null ? r[H["MA_HANG"]] : "",
      NHAP_KHO: H["NHAP_KHO"] != null ? r[H["NHAP_KHO"]] : "",
      SO_HOP_DONG: H["SO_HOP_DONG"] != null ? r[H["SO_HOP_DONG"]] : "",
      LY_DO_CHON:   H["LY_DO_CHON"]   != null ? String(r[H["LY_DO_CHON"]]   || "").trim() : "",
      HINH_THUC_TT: H["HINH_THUC_TT"] != null ? String(r[H["HINH_THUC_TT"]] || "").trim() : "",
      THOI_HAN_TT:  H["THOI_HAN_TT"]  != null ? String(r[H["THOI_HAN_TT"]]  || "").trim() : "",
      NGAY_KY_HD:   H["NGAY_KY_HD"]   != null ? pur_formatDateForDisplay(r[H["NGAY_KY_HD"]]) : "",
      VENDOR_NO:    H["VENDOR_NO"]    != null ? String(r[H["VENDOR_NO"]]    || "").trim() : "",
      CHIET_KHAU:   H["CHIET_KHAU"]   != null ? Number(r[H["CHIET_KHAU"]]   || 0) : 0,
      IMAGE_URL: H["IMAGE_URL"] != null ? String(r[H["IMAGE_URL"]] || "").trim() : "",
      DRIVE_FILE_ID: H["DRIVE_FILE_ID"] != null ? String(r[H["DRIVE_FILE_ID"]] || "").trim() : "",
      ID_ITEM: H["ID_ITEM"] != null ? String(r[H["ID_ITEM"]] || "").trim() : "",
      DA_XOA: H["DA_XOA"] != null ? String(r[H["DA_XOA"]] || "").trim().toUpperCase() : ""
    }));

    // Loại trừ các dòng đã xóa mềm (DA_XOA=TRUE) khỏi mọi kết quả trả về app
    rows = rows.filter(r => r.DA_XOA !== "TRUE");

    if (query && typeof query === "object") {
      Object.keys(query).forEach(key => {
        const q = String(query[key] || "").trim().toLowerCase();
        if (!q) return;
        rows = rows.filter(r => String(r[key] || "").toLowerCase().includes(q));
      });
    }

    const total = rows.length;
    const p = Math.max(1, Number(page || 1));
    const sz = Math.max(1, Number(pageSize || PUR_BACKEND.PAGE_SIZE_DEFAULT || 50));
    const start = (p - 1) * sz;

    return {
      success: true,
      data: {
        records: rows.slice(start, start + sz),
        total: total,
        page: p,
        pageSize: sz
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/******************** Inline Update ********************/
function updateRowInline(locator, payload) {
  try {
    const sh = _sheet();
    const rowIndex = parseInt(locator && locator.rowIndex, 10);

    if (!rowIndex || rowIndex <= 1) {
      return { success: false, message: 'rowIndex không hợp lệ' };
    }

    const headers = _headers_(sh);
    if (!headers || !headers.length) {
      return { success: false, message: 'Không đọc được header sheet DATA' };
    }

    const H = {};
    headers.forEach((h, i) => {
      const key = String(h || '').trim().toUpperCase();
      if (key) H[key] = i + 1; // 1-based
    });

    const editableFields = [
      'TEN_HANG',
      'MO_TA_NGAN',
      'SO_LUONG',
      'DON_GIA',
      'VAT',
      'DVT',
      'SO_PR',
      'NCC',
      'MASTER_CONTRACT',
      'TIEN_TRINH' // ✅ THÊM DÒNG NÀY
    ];

    editableFields.forEach(field => {
      if (!(field in payload)) return;
      if (!H[field]) return;

      let value = payload[field];

      if (['NGAY_THUE', 'NGAY_TRA', 'NGAY_YC', 'NGAY_NHAN'].includes(field)) {
        value = value ? pur_parseDate(value) : '';
      }

      // VAT: luôn lưu xuống sheet theo dạng "8%", "10%"
      if (field === 'VAT') {
        value = pur_formatVatPercent_(value);
      }

      sh.getRange(rowIndex, H[field]).setValue(value);
    });

    const sl = Number(
      ('SO_LUONG' in payload
        ? payload.SO_LUONG
        : (H['SO_LUONG'] ? sh.getRange(rowIndex, H['SO_LUONG']).getValue() : 0))
    ) || 0;

    const dg = Number(
      ('DON_GIA' in payload
        ? payload.DON_GIA
        : (H['DON_GIA'] ? sh.getRange(rowIndex, H['DON_GIA']).getValue() : 0))
    ) || 0;

    const vatPercent = pur_parseVatPercent_(
      ('VAT' in payload)
        ? payload.VAT
        : (H['VAT'] ? sh.getRange(rowIndex, H['VAT']).getValue() : 0)
    );

    const vatRate = vatPercent / 100;
    const thanhTien = sl * dg;
    const tienThue = thanhTien * vatRate;
    const tongTien = thanhTien + tienThue;

    if (H['THANH_TIEN']) sh.getRange(rowIndex, H['THANH_TIEN']).setValue(thanhTien);
    if (H['TIEN_THUE']) sh.getRange(rowIndex, H['TIEN_THUE']).setValue(tienThue);
    if (H['TONG_TIEN']) sh.getRange(rowIndex, H['TONG_TIEN']).setValue(tongTien);

    try {
      if (typeof syncSelectedRowToItemProgress_ === 'function') {
        syncSelectedRowToItemProgress_(rowIndex);
      }

      const maDh = H['MA_DH']
        ? String(sh.getRange(rowIndex, H['MA_DH']).getValue() || '').trim()
        : '';

      if (maDh) {
        if (typeof clearTrackingCache_ === 'function') {
          clearTrackingCache_(maDh);
        }
      }
    } catch (syncErr) {
      Logger.log('updateRowInline sync warning: ' + syncErr);
    }

    return { success: true, message: 'Đã cập nhật dòng' };

  } catch (err) {
    return { success: false, message: err.message };
  }
}

/******************** Delete ********************/
function deleteOrder(maDh){
  const sh=_sheet();const start=_startCol_();
  const col=sh.getRange(2,start,sh.getLastRow()-1,1).getValues().flat();
  for(let i=col.length-1;i>=0;i--){if(col[i]===maDh)sh.deleteRow(i+2);}
  pur_reindexStt_();
  return{success:true,message:`Đã xóa ${maDh}`};
}
/************************************************************
 * MAINMERGED.GS — PHẦN 7: UI TEMPLATE (HTML/CSS/JS)
 * Giữ nguyên giao diện gốc, chỉ được nhúng qua template string.
 ************************************************************/

/* ===================== UI MAIL (MailCenter) ===================== */
const TPL_UI_MAIL = `
${HtmlService.createHtmlOutputFromFile('web UI').getContent()}
`;

/* ===================== UI KHO (Mã hàng & Nhập kho) ===================== */
const TPL_UI_KHO = `
${HtmlService.createHtmlOutputFromFile('Sidebar').getContent()}
`;

/* ===================== WEBAPP INDEX (Giao diện nhập liệu) ===================== */
const TPL_WEBAPP_INDEX = `
<!DOCTYPE html>
<html lang="vi" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Garena Purchasing System</title>
  <style>${HtmlService.createHtmlOutputFromFile('styles').getContent()}</style>
</head>
<body>
  ${HtmlService.createHtmlOutputFromFile('index').getContent()}
  <script>${HtmlService.createHtmlOutputFromFile('client').getContent()}</script>
</body>
</html>
`;
/************************************************************
 * MAINMERGED.GS — PHẦN 7: UI TEMPLATE (HTML/CSS/JS)
 * Giữ nguyên giao diện gốc, chỉ được nhúng qua template string.
 * 👉 ĐÃ COMMENT 3 HẰNG TPL_UI_* để tránh lỗi nạp file khi thiếu HTML.
 ************************************************************/

/* ===================== UI MAIL (MailCenter) ===================== */
// const TPL_UI_MAIL = `
// ${HtmlService.createHtmlOutputFromFile('web UI').getContent()}
// `;

/* ===================== UI KHO (Mã hàng & Nhập kho) ===================== */
// const TPL_UI_KHO = `
// ${HtmlService.createHtmlOutputFromFile('Sidebar').getContent()}
// `;

/* ===================== WEBAPP INDEX (Giao diện nhập liệu) ===================== */
// const TPL_WEBAPP_INDEX = `
// <!DOCTYPE html>
// <html lang="vi" data-theme="dark">
// <head>
//   <meta charset="UTF-8">
//   <meta name="viewport" content="width=device-width,initial-scale=1.0">
//   <title>Garena Purchasing System</title>
//   <style>${HtmlService.createHtmlOutputFromFile('styles').getContent()}</style>
// </head>
// <body>
//   ${HtmlService.createHtmlOutputFromFile('index').getContent()}
//   <script>${HtmlService.createHtmlOutputFromFile('client').getContent()}</script>
// </body>
// </html>
// `;

/************************************************************
 * Checklist test nhanh (sau khi dán đủ 7 phần)
 ************************************************************
 ✅ Menu “⚙ Purchasing System” xuất hiện trong Spreadsheet.
 ✅ Chọn “📬 Gửi mail xác nhận / đánh giá” → mở MailCenter (TPL_UI_MAIL).
 ✅ Gửi email confirm/handover/survey → hoạt động.
 ✅ WebApp (Deploy as WebApp) mở form nhập đơn, lưu dữ liệu vào sheet DATA.
 ✅ Sidebar “Mã hàng & Nhập kho” hoạt động → tạo mã hàng / đẩy sang HANG_NHAP.
 ✅ AutoFillPM chạy đúng (PM chỉ cập nhật khi trống hoặc TEAM đổi).
 ✅ SeaTalk diagnose_() hoạt động không lỗi.
 ************************************************************/
/************************************************************
 * V4 - GOI 1: ITEM TRACKING + LOG + TRACK WEBAPP
 ************************************************************/

const V4_TRACK = {
  SHEET_PROGRESS: "ITEM_PROGRESS",
  SHEET_LOG: "ACTIVITY_LOG",
  SHEET_HEADER: "TRACK_ORDER_HEADER",
  SHEET_INDEX: "TRACK_INDEX",

  CACHE_TTL_SEC: 600,       // 10 phút
  CACHE_HTML_TTL_SEC: 600,  // 10 phút

  STATUS_LIST: [
    "Đang xử lý",
    "Đang làm mẫu",
    "Đã báo giá",
    "Đã đặt hàng",
    "Đã nhận hàng",
    "Đã thanh toán"
  ],

  STATUS_META: {
    "đang xử lý":   { key: "processing", group: "processing", done: false, sort: 1, bg: "#fef3c7", color: "#92400e" },
    "đang làm mẫu": { key: "sampling",   group: "processing", done: false, sort: 2, bg: "#d1fae5", color: "#065f46" },
    "đã báo giá":   { key: "quoted",     group: "processing", done: false, sort: 3, bg: "#bfdbfe", color: "#1d4ed8" },
    "đã đặt hàng":  { key: "ordered",    group: "processing", done: false, sort: 4, bg: "#ddd6fe", color: "#6d28d9" },
    "đã nhận hàng": { key: "received",   group: "done",       done: true,  sort: 5, bg: "#15803d", color: "#ffffff" },
    "đã thanh toán":{ key: "paid",       group: "done",       done: true,  sort: 6, bg: "#b91c1c", color: "#ffffff" }
  }
};
function normalizeTrackStatus_(status) {
  return String(status || "").trim().toLowerCase();
}

function getTrackStatusMeta_(status) {
  const s = normalizeTrackStatus_(status);
  return V4_TRACK.STATUS_META[s] || {
    key: "unknown",
    group: "processing",
    done: false,
    sort: 0,
    bg: "#e5e7eb",
    color: "#374151"
  };
}
function getOverallOrderStatus_(items) {
  if (!items || !items.length) return "Chưa có dữ liệu";

  const metas = items.map(it => getTrackStatusMeta_(it.status));
  const allDone = metas.every(m => m.done);
  if (allDone) return "Hoàn tất";

  const maxSort = Math.max.apply(null, metas.map(m => m.sort || 0));

  if (maxSort >= 4) return "Đang thực hiện đơn hàng";
  if (maxSort === 3) return "Đã báo giá";
  if (maxSort === 2) return "Đang làm mẫu";
  return "Đang xử lý";
}
function ensureV4Sheets_() {
  // Dùng _ss() để đảm bảo đọc đúng spreadsheet trong WebApp context
  const ss = (typeof _ss === 'function') ? _ss() : SpreadsheetApp.getActiveSpreadsheet();

  let shProgress = ss.getSheetByName(V4_TRACK.SHEET_PROGRESS);
  if (!shProgress) shProgress = ss.insertSheet(V4_TRACK.SHEET_PROGRESS);
  if (shProgress.getLastRow() === 0) {
    shProgress.getRange(1, 1, 1, 18).setValues([[
      "ID", "MA_DH", "ITEM_KEY", "STT_DONG", "TEN_HANG", "MO_TA_NGAN",
      "LOAI_HH", "NCC", "STATUS", "ETA", "DON_GIA", "VAT", "TONG_TIEN",
      "SO_PR", "IMAGE_URL", "DRIVE_FILE_ID", "NOTE", "UPDATED_AT"
    ]]);
  }

  let shLog = ss.getSheetByName(V4_TRACK.SHEET_LOG);
  if (!shLog) shLog = ss.insertSheet(V4_TRACK.SHEET_LOG);
  if (shLog.getLastRow() === 0) {
    shLog.getRange(1, 1, 1, 10).setValues([[
      "LOG_ID", "ENTITY_TYPE", "ENTITY_KEY", "MA_DH", "ACTION",
      "OLD_VALUE", "NEW_VALUE", "NOTE", "ACTOR", "CREATED_AT"
    ]]);
  }

  let shHeader = ss.getSheetByName(V4_TRACK.SHEET_HEADER);
  if (!shHeader) shHeader = ss.insertSheet(V4_TRACK.SHEET_HEADER);
  if (shHeader.getLastRow() === 0) {
    shHeader.getRange(1, 1, 1, 6).setValues([[
      "ID", "MA_DH", "EMAIL", "TEN", "TEN_DU_AN", "UPDATED_AT"
    ]]);
  }

  let shIndex = ss.getSheetByName(V4_TRACK.SHEET_INDEX);
  if (!shIndex) shIndex = ss.insertSheet(V4_TRACK.SHEET_INDEX);
  if (shIndex.getLastRow() === 0) {
    shIndex.getRange(1, 1, 1, 5).setValues([[
      "MA_DH", "START_ROW", "END_ROW", "ITEM_COUNT", "UPDATED_AT"
    ]]);
  }
}
function getOrderHeaderFromData_(maDh) {
  const items = getOrderItemsFromData_(maDh);
  if (!items.length) return null;

  const first = items[0];
  return {
    maDh: String(first.maDh || "").trim(),
    email: String(first.email || "").trim(),
    ten: String(first.ten || "").trim(),
    tenDuAn: String(first.tenDuAn || "").trim()
  };
}
function upsertTrackOrderHeader_(payload) {
  ensureV4Sheets_();

  const sh = _getSheet_(V4_TRACK.SHEET_HEADER);
  const maDh = String(payload.maDh || "").trim();
  if (!maDh) throw new Error("Thiếu maDh.");

  const lastRow = sh.getLastRow();
  let existingRow = 0;

  if (lastRow >= 2) {
    const values = sh.getRange(2, 1, lastRow - 1, 2).getValues(); // ID, MA_DH
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][1] || "").trim() === maDh) {
        existingRow = i + 2;
        break;
      }
    }
  }

  const now = new Date();
  const rowData = [[
    existingRow > 0 ? sh.getRange(existingRow, 1).getValue() :
      "TH_" + Utilities.formatDate(now, CONFIG.DATE_TZ || "Asia/Ho_Chi_Minh", "yyyyMMddHHmmss") + "_" + Math.floor(Math.random() * 1000),
    maDh,
    payload.email || "",
    payload.ten || "",
    payload.tenDuAn || "",
    now
  ]];

  if (existingRow > 0) {
    sh.getRange(existingRow, 1, 1, 6).setValues(rowData);
  } else {
    sh.getRange(sh.getLastRow() + 1, 1, 1, 6).setValues(rowData);
  }
}
function getTrackOrderHeader_(maDh) {
  ensureV4Sheets_();
  const sh = _getSheet_(V4_TRACK.SHEET_HEADER);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return null;

  const values = sh.getRange(2, 1, lastRow - 1, 6).getValues();
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    if (String(r[1] || "").trim() !== String(maDh || "").trim()) continue;

    return {
      id: r[0],
      maDh: r[1],
      email: r[2],
      ten: r[3],
      tenDuAn: r[4],
      updatedAt: r[5]
    };
  }
  return null;
}
function rebuildTrackIndexForOrder_(maDh) {
  ensureV4Sheets_();

  const shProgress = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const shIndex = _getSheet_(V4_TRACK.SHEET_INDEX);

  const lastRow = shProgress.getLastRow();
  if (lastRow < 2) return;

  const values = shProgress.getRange(2, 1, lastRow - 1, 3).getValues(); // ID, MA_DH, ITEM_KEY
  let startRow = 0;
  let endRow = 0;
  let count = 0;

  for (let i = 0; i < values.length; i++) {
    const rowNo = i + 2;
    const rowMa = String(values[i][1] || "").trim();
    if (rowMa !== String(maDh || "").trim()) continue;
    if (!startRow) startRow = rowNo;
    endRow = rowNo;
    count++;
  }

  const idxLastRow = shIndex.getLastRow();
  let existingRow = 0;
  if (idxLastRow >= 2) {
    const idxValues = shIndex.getRange(2, 1, idxLastRow - 1, 1).getValues();
    for (let i = 0; i < idxValues.length; i++) {
      if (String(idxValues[i][0] || "").trim() === String(maDh || "").trim()) {
        existingRow = i + 2;
        break;
      }
    }
  }

  const rowData = [[maDh, startRow || "", endRow || "", count || 0, new Date()]];
  if (existingRow > 0) {
    shIndex.getRange(existingRow, 1, 1, 5).setValues(rowData);
  } else {
    shIndex.getRange(shIndex.getLastRow() + 1, 1, 1, 5).setValues(rowData);
  }
}
function getLatestProgressMapFast_(maDh) {
  ensureV4Sheets_();

  const shIndex = _getSheet_(V4_TRACK.SHEET_INDEX);
  const idxLastRow = shIndex.getLastRow();
  if (idxLastRow < 2) return {};

  const idxValues = shIndex.getRange(2, 1, idxLastRow - 1, 5).getValues();
  let startRow = 0;
  let endRow = 0;

  for (let i = 0; i < idxValues.length; i++) {
    const r = idxValues[i];
    if (String(r[0] || "").trim() !== String(maDh || "").trim()) continue;
    startRow = Number(r[1] || 0);
    endRow = Number(r[2] || 0);
    break;
  }

  if (!startRow || !endRow || endRow < startRow) return {};

  const sh = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const values = sh.getRange(startRow, 1, endRow - startRow + 1, 18).getValues();
  const map = {};

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const rowMa = String(r[1] || "").trim();
    const itemKey = String(r[2] || "").trim();
    if (rowMa !== String(maDh || "").trim() || !itemKey) continue;

    map[itemKey] = {
      id: r[0],
      maDh: r[1],
      itemKey: r[2],
      sttDong: r[3],
      tenHang: r[4],
      moTaNgan: r[5],
      loaiHH: r[6],
      ncc: r[7],
      status: r[8],
      eta: r[9],
      donGia: r[10],
      vat: r[11],
      tongTien: r[12],
      soPr: r[13],
      imageUrl: r[14],
      driveFileId: r[15],
      note: r[16],
      updatedAt: r[17]
    };
  }
  return map;
}
function v4_now_() {
  return new Date();
}

function v4_actor_() {
  try {
    return Session.getActiveUser().getEmail() || "";
  } catch (e) {
    return "";
  }
}

function v4_makeItemKey_(maDh, rowNumber) {
  return String(maDh || "").trim() + "__" + String(rowNumber || "").trim();
}

function v4_getHeaderIdxMap_(headers) {
  const map = {};
  headers.forEach((h, i) => map[String(h || "").trim().toUpperCase()] = i);
  return map;
}

function getOrderItemsFromData_(maDh) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastRow < 2) return [];

  const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const H = v4_getHeaderIdxMap_(headers);
  const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();

  const result = [];
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const rowNumber = i + 2;
    const ma = String(row[CONFIG.COL_MA - 1] || "").trim();
    if (ma !== String(maDh || "").trim()) continue;

    result.push({
      rowNumber: rowNumber,
      itemKey: v4_makeItemKey_(maDh, rowNumber),
      maDh: ma,
      email: CONFIG.COL_EMAIL ? String(row[CONFIG.COL_EMAIL - 1] || "").trim() : "",
      ten: CONFIG.COL_TEN_NGUOI_NHAN ? String(row[CONFIG.COL_TEN_NGUOI_NHAN - 1] || "").trim() : "",
      tenDuAn: CONFIG.COL_TEN_DU_AN ? String(row[CONFIG.COL_TEN_DU_AN - 1] || "").trim() : "",

      tenHang: H["TEN_HANG"] != null ? String(row[H["TEN_HANG"]] || "").trim() : "",
      moTaNgan: H["MO_TA_NGAN"] != null ? String(row[H["MO_TA_NGAN"]] || "").trim() : "",
      loaiHH: H["LOAI_HH"] != null ? String(row[H["LOAI_HH"]] || "").trim() : "",

      ncc: CONFIG.COL_NCC ? String(row[CONFIG.COL_NCC - 1] || "").trim() : "",
      ngayNhan: CONFIG.COL_NGAY_NHAN ? row[CONFIG.COL_NGAY_NHAN - 1] : "",

      donGia: CONFIG.COL_DON_GIA ? row[CONFIG.COL_DON_GIA - 1] : "",
      vat: CONFIG.COL_VAT ? row[CONFIG.COL_VAT - 1] : "",
      tongTien: CONFIG.COL_TONG_TIEN ? row[CONFIG.COL_TONG_TIEN - 1] : "",
      soPr: CONFIG.COL_SO_PR ? String(row[CONFIG.COL_SO_PR - 1] || "").trim() : "",

      imageUrl: H["IMAGE_URL"] != null ? String(row[H["IMAGE_URL"]] || "").trim() : "",
      driveFileId: H["DRIVE_FILE_ID"] != null ? String(row[H["DRIVE_FILE_ID"]] || "").trim() : "",

      note:
        (H["NOTE"] != null ? String(row[H["NOTE"]] || "").trim() : "") ||
        (H["GHI_CHU"] != null ? String(row[H["GHI_CHU"]] || "").trim() : "") ||
        (H["GHI_CHU_MUA_HANG"] != null ? String(row[H["GHI_CHU_MUA_HANG"]] || "").trim() : ""),

      tienTrinhData: CONFIG.COL_TIEN_TRINH ? String(row[CONFIG.COL_TIEN_TRINH - 1] || "").trim() : ""
    });
  }
  return result;
}

function getLatestProgressMap_(maDh) {
  ensureV4Sheets_();
  const sh = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return {};

  const values = sh.getRange(2, 1, lastRow - 1, 18).getValues();
  const map = {};

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const rowMa = String(r[1] || "").trim();
    const itemKey = String(r[2] || "").trim();
    if (rowMa !== String(maDh || "").trim()) continue;

    map[itemKey] = {
      id: r[0],
      maDh: r[1],
      itemKey: r[2],
      sttDong: r[3],
      tenHang: r[4],
      moTaNgan: r[5],
      loaiHH: r[6],
      ncc: r[7],
      status: r[8],
      eta: r[9],
      donGia: r[10],
      vat: r[11],
      tongTien: r[12],
      soPr: r[13],
      imageUrl: r[14],
      driveFileId: r[15],
      note: r[16],
      updatedAt: r[17]
    };
  }
  return map;
}
function getMergedTrackingData_(maDh) {
  ensureV4Sheets_();

  maDh = String(maDh || "").trim();
  if (!maDh) return [];

  const header = getTrackOrderHeader_(maDh);
  const progressMap = getLatestProgressMapFast_(maDh);

  if (!header || !Object.keys(progressMap).length) {
    return [];
  }

  const items = Object.keys(progressMap).map(itemKey => {
    const p = progressMap[itemKey];
    return {
      rowNumber: p.sttDong || "",
      itemKey: p.itemKey,
      maDh: p.maDh,

      ten: header.ten || "",
      email: header.email || "",
      tenDuAn: header.tenDuAn || "",

      tenHang: p.tenHang || "",
      moTaNgan: p.moTaNgan || "",
      loaiHH: p.loaiHH || "",
      ncc: p.ncc || "",
      status: p.status || "Requested",
      eta: p.eta || "",
      donGia: p.donGia,
      vat: p.vat,
      tongTien: p.tongTien,
      soPr: p.soPr || "",
      imageUrl: p.imageUrl || "",
      driveFileId: p.driveFileId || "",
      note: p.note || "",
      updatedAt: p.updatedAt || ""
    };
  });

  items.sort((a, b) => Number(a.rowNumber || 0) - Number(b.rowNumber || 0));
  return items;
}
function appendActivityLog_(entityType, entityKey, maDh, action, oldValue, newValue, note) {
  ensureV4Sheets_();
  const sh = _getSheet_(V4_TRACK.SHEET_LOG);
  const logId = "LOG_" + Utilities.formatDate(new Date(), CONFIG.DATE_TZ || "Asia/Ho_Chi_Minh", "yyyyMMddHHmmss") + "_" + Math.floor(Math.random() * 1000);

  sh.appendRow([
    logId,
    entityType || "",
    entityKey || "",
    maDh || "",
    action || "",
    oldValue || "",
    newValue || "",
    note || "",
    v4_actor_(),
    new Date()
  ]);
}

function upsertItemProgress_(payload) {
  ensureV4Sheets_();

  const sh = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const itemKey = String(payload.itemKey || "").trim();
  const maDh = String(payload.maDh || "").trim();
  if (!itemKey || !maDh) throw new Error("Thiếu itemKey hoặc maDh.");

  const lastRow = sh.getLastRow();
  let existingRow = 0;

  if (lastRow >= 2) {
    const values = sh.getRange(2, 1, lastRow - 1, 3).getValues(); // ID, MA_DH, ITEM_KEY
    for (let i = values.length - 1; i >= 0; i--) {
      if (String(values[i][2] || "").trim() === itemKey) {
        existingRow = i + 2;
        break;
      }
    }
  }

  const now = new Date();
  const rowData = [[
    existingRow > 0 ? sh.getRange(existingRow, 1).getValue() :
      "PG_" + Utilities.formatDate(now, CONFIG.DATE_TZ || "Asia/Ho_Chi_Minh", "yyyyMMddHHmmss") + "_" + Math.floor(Math.random() * 1000),
    maDh,
    itemKey,
    payload.sttDong || "",
    payload.tenHang || "",
    payload.moTaNgan || "",
    payload.loaiHH || "",
    payload.ncc || "",
    payload.status || "",
    payload.eta || "",
    payload.donGia || "",
    payload.vat || "",
    payload.tongTien || "",
    payload.soPr || "",
    payload.imageUrl || "",
    payload.driveFileId || "",
    payload.note || "",
    now
  ]];

  if (existingRow > 0) {
    sh.getRange(existingRow, 1, 1, 18).setValues(rowData);
  } else {
    sh.getRange(sh.getLastRow() + 1, 1, 1, 18).setValues(rowData);
  }

  rebuildTrackIndexForOrder_(maDh);

  appendActivityLog_(
    "ITEM",
    itemKey,
    maDh,
    "UPSERT_PROGRESS",
    "",
    JSON.stringify({
      status: payload.status || "",
      eta: payload.eta || "",
      soPr: payload.soPr || "",
      tongTien: payload.tongTien || ""
    }),
    "Mirror từ DATA sang ITEM_PROGRESS"
  );
}
function deleteItemProgressByRow_(rowNumber) {
  ensureV4Sheets_();

  const sh = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return false;

  const values = sh.getRange(2, 1, lastRow - 1, 4).getValues(); // ID, MA_DH, ITEM_KEY, STT_DONG

  for (let i = values.length - 1; i >= 0; i--) {
    const sttDong = Number(values[i][3] || 0);
    if (sttDong === Number(rowNumber || 0)) {
      const maDh = String(values[i][1] || "").trim();
      const itemKey = String(values[i][2] || "").trim();

      sh.deleteRow(i + 2);

      if (maDh) {
        try { rebuildTrackIndexForOrder_(maDh); } catch (_) {}
        try { clearTrackingCache_(maDh); } catch (_) {}
      }

      appendActivityLog_(
        "ITEM",
        itemKey || ("ROW_" + rowNumber),
        maDh || "",
        "DELETE_PROGRESS_BY_ROW",
        "",
        JSON.stringify({ rowNumber: rowNumber }),
        "Xóa mirror ITEM_PROGRESS do dòng DATA không còn MA_DH hoặc không còn hợp lệ"
      );

      return true;
    }
  }

  return false;
}

function removeOrphanProgressItemsByOrder_(maDh, validItemKeys) {
  ensureV4Sheets_();

  const sh = _getSheet_(V4_TRACK.SHEET_PROGRESS);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return 0;

  const safeValid = validItemKeys || {};
  const values = sh.getRange(2, 1, lastRow - 1, 4).getValues(); // ID, MA_DH, ITEM_KEY, STT_DONG
  let deletedCount = 0;

  for (let i = values.length - 1; i >= 0; i--) {
    const rowMaDh = String(values[i][1] || "").trim();
    const itemKey = String(values[i][2] || "").trim();
    const sttDong = Number(values[i][3] || 0);

    if (rowMaDh !== String(maDh || "").trim()) continue;
    if (safeValid[itemKey]) continue;

    sh.deleteRow(i + 2);
    deletedCount++;

    appendActivityLog_(
      "ITEM",
      itemKey || ("ROW_" + sttDong),
      rowMaDh,
      "DELETE_ORPHAN_PROGRESS",
      "",
      JSON.stringify({ rowNumber: sttDong, itemKey: itemKey }),
      "Xóa item dư trong ITEM_PROGRESS vì không còn tồn tại trong DATA"
    );
  }

  if (deletedCount > 0) {
    rebuildTrackIndexForOrder_(maDh);
    clearTrackingCache_(maDh);
  }

  return deletedCount;
}
function sendItemProgressNotification_(maDh, itemKey) {
  const items = getMergedTrackingData_(maDh);
  const item = items.find(x => x.itemKey === itemKey);
  if (!item) return;

  const toEmail = item.email;
  if (!toEmail) return;

  const subject = "[Garena Purchasing] Cập nhật tiến độ " + maDh + " - " + (item.tenDuAn || "");
  const html = buildEmailCard({
    title: "CẬP NHẬT TIẾN ĐỘ MẶT HÀNG",
    lead: item.tenDuAn ? `Dự án: <b>${escapeHtml_(item.tenDuAn)}</b>` : "",
    innerHTML: `
      <p>Xin chào${item.ten ? ` <b>${escapeHtml_(item.ten)}</b>` : ""},</p>
      <p>Phòng Mua hàng vừa cập nhật tiến độ cho một mặt hàng thuộc đơn <b>${escapeHtml_(maDh)}</b>.</p>

      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <tr><td style="padding:6px 8px;color:#64748b;width:180px;">Loại hàng hóa</td><td style="padding:6px 8px;"><b>${escapeHtml_(item.loaiHH || "-")}</b></td></tr>
        <tr><td style="padding:6px 8px;color:#64748b;">Nhà cung cấp</td><td style="padding:6px 8px;"><b>${escapeHtml_(item.ncc || "-")}</b></td></tr>
        <tr><td style="padding:6px 8px;color:#64748b;">Trạng thái mới</td><td style="padding:6px 8px;"><b>${escapeHtml_(item.status || "-")}</b></td></tr>
        <tr><td style="padding:6px 8px;color:#64748b;">ETA</td><td style="padding:6px 8px;"><b>${escapeHtml_(item.eta ? pur_formatDateForDisplay(item.eta) : "-")}</b></td></tr>
        <tr><td style="padding:6px 8px;color:#64748b;">Ghi chú</td><td style="padding:6px 8px;">${escapeHtml_(item.note || "-")}</td></tr>
      </table>

      <div style="text-align:center;margin-top:18px;">
        <a href="${makeURL_({action:"track", orderId: maDh})}"
           style="display:inline-block;background:#1a73e8;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700;">
          Xem tiến độ đơn hàng
        </a>
      </div>
    `
  });

  GmailApp.sendEmail(toEmail, subject, "", {
    htmlBody: html,
    cc: buildCcAll_ ? buildCcAll_() : "",
    name: FROM_NAME || "Phòng Mua Hàng Garena VN"
  });
}

function seedInitialProgressForOrder_(maDh) {
  syncOrderProgressFromData_(maDh);
}

function handleTrackOrder(e) {
  try {
    const p = e?.parameter || {};
    const orderId = String(p.orderId || p.ma || "").trim();
    if (!orderId) return HtmlService.createHtmlOutput("❌ Thiếu orderId.");
    const htmlCached = getTrackingHtmlCache_(orderId);
    if (htmlCached) {
      return HtmlService.createHtmlOutput(htmlCached)
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

    ensureV4Sheets_();

    let items = getMergedTrackingDataFast_(orderId);

    // Nếu chưa có data → tự động sync từ DATA rồi đọc lại (1 lần)
    if (!items.length) {
      try {
        Logger.log('handleTrackOrder: auto-sync ' + orderId);
        syncOrderProgressFromData_(orderId);
        clearTrackingCache_(orderId);
        items = getMergedTrackingData_(orderId); // đọc thẳng, bỏ qua cache
      } catch(eSyncErr) {
        Logger.log('handleTrackOrder auto-sync error: ' + eSyncErr.message);
      }
    }

    if (!items.length) {
      return garenaFrame_(
        "TRA CỨU TIẾN ĐỘ ĐƠN HÀNG",
        "",
        `<div style="padding:16px;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;color:#9a3412;line-height:1.6;">
            <div><b>Chưa có dữ liệu tracking cho mã:</b> ${escapeHtml_(orderId)}</div>
            <div style="margin-top:6px;">
              Mã đơn không tồn tại trong sheet DATA, hoặc chưa được đồng bộ.<br>
              <a href="${makeURL_({action:'track', orderId: orderId})}" 
                 style="color:#9a3412;text-decoration:underline">🔄 Thử tải lại trang</a>
            </div>
          </div>`
      );
    }

    const first = items[0];
    const totalAmount = items.reduce((sum, it) => sum + Number(_toNumber_(it.tongTien) || 0), 0);
    const completedCount = items.filter(it => getTrackStatusMeta_(it.status).done).length;
    const noPrCount = items.filter(it => !String(it.soPr || "").trim()).length;
    const overallStatus = getOverallOrderStatus_(items);

    function badgeStatus_(status) {
      const meta = getTrackStatusMeta_(status);
      return `<span style="
        display:inline-block;
        padding:6px 10px;
        border-radius:999px;
        background:${meta.bg};
        color:${meta.color};
        font-weight:700;
        font-size:12px;
        white-space:nowrap;
      ">${escapeHtml_(status || "-")}</span>`;
    }

    function renderNoteTooltip_(note) {
      if (!note) return `<span style="color:#94a3b8;">—</span>`;

      return `
        <div class="note-tooltip-wrap" style="position:relative;display:inline-flex;justify-content:center;align-items:center;">
          <span style="
            display:inline-flex;
            align-items:center;
            justify-content:center;
            gap:6px;
            padding:6px 12px;
            border-radius:999px;
            background:#eff6ff;
            color:#1d4ed8;
            font-weight:700;
            font-size:12px;
            cursor:pointer;
            white-space:nowrap;
            border:1px solid #bfdbfe;
            transition:all .18s ease;
            box-shadow:0 1px 2px rgba(29,78,216,.08);
          " class="note-chip">
            <span style="
              width:16px;height:16px;border-radius:50%;
              display:inline-flex;align-items:center;justify-content:center;
              background:#dbeafe;color:#1d4ed8;font-size:11px;font-weight:800;
            ">i</span>
            Xem ghi chú
          </span>

          <div class="note-tooltip-box" style="
            display:none;
            position:absolute;
            left:50%;
            top:calc(100% + 12px);
            transform:translateX(-50%) translateY(4px);
            z-index:99;
            width:300px;
            max-width:300px;
            background:#ffffff;
            color:#1f2937;
            border:1px solid #e5e7eb;
            border-radius:14px;
            padding:12px 14px;
            box-shadow:0 12px 28px rgba(15,23,42,.12);
            white-space:normal;
            word-break:break-word;
            line-height:1.6;
            font-size:13px;
            opacity:0;
            pointer-events:none;
            transition:opacity .18s ease, transform .18s ease;
          ">
            <div style="
              position:absolute;
              top:-7px;
              left:50%;
              width:12px;
              height:12px;
              background:#ffffff;
              border-left:1px solid #e5e7eb;
              border-top:1px solid #e5e7eb;
              transform:translateX(-50%) rotate(45deg);
            "></div>

            <div>${escapeHtml_(note)}</div>
          </div>
        </div>
      `;
    }

    const tableRows = items.map((it, idx) => {
      const imageCell = it.imageUrl
        ? `<a href="${it.imageUrl}" target="_blank">
             <img loading="lazy" src="${it.imageUrl}" alt="image"
               style="width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;">
           </a>`
        : `<div style="
             width:56px;height:56px;border-radius:8px;border:1px dashed #cbd5e1;
             display:flex;align-items:center;justify-content:center;
             color:#94a3b8;font-size:12px;
           ">No Img</div>`;

      const titleMain = it.tenHang || it.loaiHH || "-";
      const titleSub = it.moTaNgan || "";

      return `
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;vertical-align:top;">${idx + 1}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;vertical-align:top;">${imageCell}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;min-width:240px;vertical-align:top;">
            <div style="font-weight:700;color:#111827;line-height:1.45;">${escapeHtml_(titleMain)}</div>
            ${titleSub ? `<div style="margin-top:4px;color:#6b7280;font-size:12px;line-height:1.4;">${escapeHtml_(titleSub)}</div>` : ""}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;min-width:220px;vertical-align:top;">${escapeHtml_(it.ncc || "-")}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;vertical-align:top;">${badgeStatus_(it.status)}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;vertical-align:top;min-width:150px;">${renderNoteTooltip_(it.note)}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;white-space:nowrap;vertical-align:top;">${it.eta ? escapeHtml_(pur_formatDateForDisplay(it.eta)) : "-"}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;vertical-align:top;">${it.donGia !== "" ? _fmtVND_(it.donGia) : "-"}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;white-space:nowrap;vertical-align:top;">${it.vat !== "" ? _fmtPct_(it.vat) : "-"}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;font-weight:700;vertical-align:top;">${it.tongTien !== "" ? _fmtVND_(it.tongTien) : "-"}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:center;white-space:nowrap;vertical-align:top;">${escapeHtml_(it.soPr || "-")}</td>
        </tr>
      `;
    }).join("");

    const html = `
      <style>
        .note-tooltip-wrap:hover .note-tooltip-box{
          display:block !important;
          opacity:1 !important;
          transform:translateX(-50%) translateY(0) !important;
          pointer-events:auto !important;
        }
        .note-tooltip-wrap:hover .note-chip{
          background:#dbeafe !important;
          border-color:#93c5fd !important;
          box-shadow:0 4px 12px rgba(37,99,235,.12) !important;
        }
      </style>

      <div style="display:grid;grid-template-columns:1.4fr .8fr .8fr 1fr;gap:12px;margin-bottom:16px;">
        <div style="padding:16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;line-height:1.55;">
          <div><b>Mã đơn hàng:</b> ${escapeHtml_(orderId)}</div>
          <div><b>Dự án:</b> ${escapeHtml_(first.tenDuAn || "-")}</div>
          <div><b>Người yêu cầu:</b> ${escapeHtml_(first.ten || "-")}</div>
          <div><b>Email:</b> ${escapeHtml_(first.email || "-")}</div>
        </div>

        <div style="padding:16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;text-align:center;">
          <div style="font-size:12px;color:#6b7280;">Số mặt hàng</div>
          <div style="font-size:22px;font-weight:800;margin-top:6px;">${items.length}</div>
        </div>

        <div style="padding:16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;text-align:center;">
          <div style="font-size:12px;color:#6b7280;">Đã hoàn tất</div>
          <div style="font-size:22px;font-weight:800;margin-top:6px;">${completedCount}</div>
        </div>

        <div style="padding:16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;text-align:center;">
          <div style="font-size:12px;color:#6b7280;">Tổng tiền tạm tính</div>
          <div style="font-size:18px;font-weight:800;margin-top:6px;">${_fmtVND_(totalAmount)}</div>
          <div style="font-size:12px;color:${noPrCount > 0 ? "#b45309" : "#15803d"};margin-top:4px;">
            ${noPrCount > 0 ? `${noPrCount} item chưa có PR` : "Đã có PR"}
          </div>
        </div>
      </div>

      <div style="margin:0 0 14px 0;padding:10px 14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;color:#1d4ed8;font-size:13px;">
        <b>Trạng thái đơn:</b> ${escapeHtml_(overallStatus)}
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f8fafc;">
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">STT</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Ảnh</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:left;">Tên hàng</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:left;">NCC</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Trạng thái</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Ghi chú</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">ETA</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Đơn giá</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">VAT</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Tổng tiền</th>
              <th style="padding:12px 8px;border-bottom:1px solid #e5e7eb;">Số PR</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>

      <div style="margin-top:14px;padding:12px 14px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;color:#9a3412;font-size:12px;line-height:1.5;">
        Tiến độ, ETA, ghi chú, PR và giá trị được cập nhật từ hệ thống mua hàng nội bộ. Các thông tin này có thể tiếp tục thay đổi theo tiến trình xử lý thực tế.
      </div>
    `;
      const finalHtml = garenaFrame_(
        "TRA CỨU TIẾN ĐỘ ĐƠN HÀNG",
        first.tenDuAn || "",
        html
      ).getContent();

      setTrackingHtmlCache_(orderId, finalHtml);

      return HtmlService.createHtmlOutput(finalHtml)
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    return HtmlService.createHtmlOutput("❌ Lỗi track: " + escapeHtml_(err.message));
  }
}
function syncOrderProgressFromData_(maDh) {
  ensureV4Sheets_();

  maDh = String(maDh || "").trim();
  if (!maDh) return;

  const header = getOrderHeaderFromData_(maDh);
  if (header) {
    upsertTrackOrderHeader_(header);
  }

  const items = getOrderItemsFromData_(maDh);

  // Nếu đơn không còn item nào trong DATA, dọn toàn bộ progress của đơn
  if (!items.length) {
    removeOrphanProgressItemsByOrder_(maDh, {});
    rebuildTrackIndexForOrder_(maDh);
    clearTrackingCache_(maDh);
    return;
  }

  const validItemKeys = {};

  items.forEach(it => {
    validItemKeys[it.itemKey] = true;

    upsertItemProgress_({
      maDh: maDh,
      itemKey: it.itemKey,
      sttDong: it.rowNumber,
      tenHang: it.tenHang || "",
      moTaNgan: it.moTaNgan || "",
      loaiHH: it.loaiHH || "",
      ncc: it.ncc || "",
      status: it.tienTrinhData || "",
      eta: it.ngayNhan || "",
      donGia: it.donGia || "",
      vat: it.vat || "",
      tongTien: it.tongTien || "",
      soPr: it.soPr || "",
      imageUrl: it.imageUrl || "",
      driveFileId: it.driveFileId || "",
      note: it.note || ""
    });
  });

  removeOrphanProgressItemsByOrder_(maDh, validItemKeys);
  rebuildTrackIndexForOrder_(maDh);
  clearTrackingCache_(maDh);
}
function handleUpdateItemForm(e) {
  try {
    const p = e?.parameter || {};
    const orderId = String(p.orderId || "").trim();
    const itemKey = String(p.itemKey || "").trim();
    if (!orderId || !itemKey) return HtmlService.createHtmlOutput("❌ Thiếu orderId hoặc itemKey.");

    const items = getMergedTrackingData_(orderId);
    const item = items.find(x => x.itemKey === itemKey);
    if (!item) return HtmlService.createHtmlOutput("❌ Không tìm thấy item.");

    const urlSelf = ScriptApp.getService().getUrl();
    const statusOptions = V4_TRACK.STATUS_LIST.map(s =>
      `<option value="${escapeHtml_(s)}" ${item.status === s ? "selected" : ""}>${escapeHtml_(s)}</option>`
    ).join("");

    const html = `
      <form method="post" action="${urlSelf}" target="_top" style="max-width:760px;margin:0 auto;">
        <input type="hidden" name="action" value="updateitem">
        <input type="hidden" name="orderId" value="${escapeHtml_(orderId)}">
        <input type="hidden" name="itemKey" value="${escapeHtml_(itemKey)}">

        <div style="margin-bottom:14px;padding:14px 16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;">
          <div><b>Mã đơn:</b> ${escapeHtml_(orderId)}</div>
          <div><b>Loại HH:</b> ${escapeHtml_(item.loaiHH || "-")}</div>
          <div><b>NCC:</b> ${escapeHtml_(item.ncc || "-")}</div>
        </div>

        <div style="margin-bottom:12px;">
          <label><b>Trạng thái</b></label><br>
          <select name="status" style="width:100%;padding:10px;margin-top:6px;">${statusOptions}</select>
        </div>

        <div style="margin-bottom:12px;">
          <label><b>ETA</b></label><br>
          <input type="date" name="eta" value="${item.eta instanceof Date ? Utilities.formatDate(item.eta, CONFIG.DATE_TZ || "Asia/Ho_Chi_Minh", "yyyy-MM-dd") : ""}"
                 style="width:100%;padding:10px;margin-top:6px;box-sizing:border-box;">
        </div>

        <div style="margin-bottom:12px;">
          <label><b>Ghi chú</b></label><br>
          <textarea name="note" rows="4" style="width:100%;padding:10px;margin-top:6px;box-sizing:border-box;">${escapeHtml_(item.note || "")}</textarea>
        </div>

        <div style="text-align:center;">
          <button type="submit" style="padding:10px 18px;background:#16a34a;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer;">
            Lưu cập nhật
          </button>
        </div>
      </form>
    `;

    return garenaFrame_("CẬP NHẬT TIẾN ĐỘ MẶT HÀNG", item.tenDuAn || "", html);
  } catch (err) {
    return HtmlService.createHtmlOutput("❌ Lỗi form update: " + escapeHtml_(err.message));
  }
}

function handleUpdateItemSubmit(e) {
  try {
    const p = e?.parameter || {};
    const orderId = String(p.orderId || "").trim();
    const itemKey = String(p.itemKey || "").trim();
    const status = String(p.status || "").trim();
    const eta = p.eta ? pur_parseDate(p.eta) : "";
    const note = String(p.note || "").trim();

    if (!orderId || !itemKey || !status) {
      return HtmlService.createHtmlOutput("❌ Thiếu thông tin cập nhật.");
    }

    const items = getMergedTrackingData_(orderId);
    const item = items.find(x => x.itemKey === itemKey);
    if (!item) return HtmlService.createHtmlOutput("❌ Không tìm thấy item cần cập nhật.");

    // 1) Ghi ngược về DATA trước
    updateDataRowTrackingFields_(item.rowNumber, {
      status: status,
      eta: eta,
      ncc: item.ncc,
      note: note
    });

    // 2) Ghi mirror sang ITEM_PROGRESS
    upsertItemProgress_({
      maDh: orderId,
      itemKey: itemKey,
      sttDong: item.rowNumber,
      tenHang: item.tenHang || "",
      moTaNgan: item.moTaNgan || "",
      loaiHH: item.loaiHH || "",
      ncc: item.ncc || "",
      status: status,
      eta: eta,
      donGia: item.donGia || "",
      vat: item.vat || "",
      tongTien: item.tongTien || "",
      soPr: item.soPr || "",
      imageUrl: item.imageUrl || "",
      driveFileId: item.driveFileId || "",
      note: note
    });

    rebuildTrackIndexForOrder_(orderId);
    clearTrackingCache_(orderId);

    // 3) Gửi mail thông báo cho requester
    try {
      sendItemProgressNotification_(orderId, itemKey);
    } catch (mailErr) {
      Logger.log("sendItemProgressNotification_ error: " + mailErr);
    }

    return garenaFrame_("CẬP NHẬT THÀNH CÔNG", item.tenDuAn || "", `
      <p>Đã cập nhật tiến độ cho mặt hàng thuộc đơn <b>${escapeHtml_(orderId)}</b>.</p>
      <div style="margin-top:14px;">
        <a href="${makeURL_({action:"track", orderId: orderId})}"
           target="_top"
           style="display:inline-block;background:#1a73e8;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:700;">
          Quay lại màn hình theo dõi
        </a>
      </div>
    `);
  } catch (err) {
    return HtmlService.createHtmlOutput("❌ Lỗi submit update: " + escapeHtml_(err.message));
  }
}
function updateDataRowTrackingFields_(rowNumber, payload) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const headers = _headers_(sh);
  const H = {};
  headers.forEach((h, i) => H[String(h || "").trim().toUpperCase()] = i + 1);

  const cTienTrinh = CONFIG.COL_TIEN_TRINH || H["TIEN_TRINH"];
  const cNgayNhan  = H["NGAY_NHAN"];
  const cNcc       = H["NCC"];
  const cNote      = H["GHI_CHU_MUA_HANG"] || H["NOTE"] || H["GHI_CHU"];

  if (cTienTrinh && payload.status !== undefined) {
    sh.getRange(rowNumber, cTienTrinh).setValue(payload.status || "");
  }
  if (cNgayNhan && payload.eta !== undefined) {
    sh.getRange(rowNumber, cNgayNhan).setValue(payload.eta || "");
  }
  if (cNcc && payload.ncc !== undefined) {
    sh.getRange(rowNumber, cNcc).setValue(payload.ncc || "");
  }
  if (cNote && payload.note !== undefined) {
    sh.getRange(rowNumber, cNote).setValue(payload.note || "");
  }
}
function test_seedTrackByActiveRow_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const row = sh.getActiveCell().getRow();
  if (row <= 1) throw new Error("Hãy chọn 1 dòng dữ liệu trong DATA.");
  const ma = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  if (!ma) throw new Error("Dòng đang chọn không có MA_DH.");
  seedInitialProgressForOrder_(ma);
}

function test_openTrackByActiveRow_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const row = sh.getActiveCell().getRow();
  if (row <= 1) throw new Error("Hãy chọn 1 dòng dữ liệu trong DATA.");
  const ma = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  if (!ma) throw new Error("Dòng đang chọn không có MA_DH.");
  const url = makeURL_({ action: "track", orderId: ma });
  SpreadsheetApp.getUi().alert("Mở link này để test tracking:\n" + url);
}
function menu_syncTrackByActiveRow_() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const row = sh.getActiveCell().getRow();
  if (row <= 1) throw new Error("Hãy chọn 1 dòng dữ liệu trong DATA.");

  const maDh = String(sh.getRange(row, CONFIG.COL_MA).getValue() || "").trim();
  if (!maDh) throw new Error("Dòng đang chọn không có MA_DH.");

  syncOrderProgressFromData_(maDh);
  SpreadsheetApp.getUi().alert("Đã đồng bộ lại tracking cho đơn: " + maDh);
}

function menu_backfillTrackingStore_() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert(
    "Đồng bộ lại toàn bộ tracking",
    "Hệ thống sẽ quét lại sheet DATA và cập nhật ITEM_PROGRESS / TRACK_ORDER_HEADER / TRACK_INDEX. Tiếp tục?",
    ui.ButtonSet.YES_NO
  );

  if (resp !== ui.Button.YES) return;

  backfillTrackingStore_();
  ui.alert("Đã đồng bộ lại toàn bộ tracking từ DATA.");
}
function backfillTrackingStore_() {
  ensureV4Sheets_();

  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return;

  const maValues = sh.getRange(2, CONFIG.COL_MA, lastRow - 1, 1).getValues();
  const seen = {};

  for (let i = 0; i < maValues.length; i++) {
    const maDh = String(maValues[i][0] || "").trim();
    if (!maDh || seen[maDh]) continue;
    seen[maDh] = true;

    try {
      syncOrderProgressFromData_(maDh);
    } catch (err) {
      Logger.log("backfillTrackingStore_ error for " + maDh + ": " + err);
    }
  }
}
function getMergedTrackingDataFast_(maDh) {
  const cache = CacheService.getScriptCache();
  const key = "track:data:" + String(maDh || "").trim();
  const cached = cache.get(key);

  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (_) {}
  }

  const data = getMergedTrackingData_(maDh);

  try {
    // Chỉ cache nếu có dữ liệu — không cache kết quả rỗng
    // để lần sau vẫn đọc lại sheet (tránh cache kết quả "trống" khi chưa sync xong)
    if (data && data.length > 0) {
      cache.put(key, JSON.stringify(data), V4_TRACK.CACHE_TTL_SEC || 120);
    }
  } catch (_) {}

  return data;
}

function getTrackingHtmlCache_(maDh) {
  try {
    return CacheService.getScriptCache().get("track:html:" + String(maDh || "").trim());
  } catch (_) {
    return null;
  }
}

function setTrackingHtmlCache_(maDh, html) {
  try {
    CacheService.getScriptCache().put(
      "track:html:" + String(maDh || "").trim(),
      html,
      V4_TRACK.CACHE_HTML_TTL_SEC || 600
    );
  } catch (_) {}
}

function clearTrackingCache_(maDh) {
  try {
    const cache = CacheService.getScriptCache();
    const suffix = String(maDh || "").trim();
    cache.remove("track:data:" + suffix);
    cache.remove("track:html:" + suffix);
  } catch (_) {}
}
function fixImageUrlsToLH3() {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const H = pur_getHeaderMapAll_(sh);
  const lastRow = sh.getLastRow();

  for (let r = 2; r <= lastRow; r++) {
    const fileId = String(sh.getRange(r, H["DRIVE_FILE_ID"]).getValue() || "").trim();
    if (!fileId) continue;

    const newUrl = pur_buildPublicImageUrl_(fileId);
    sh.getRange(r, H["IMAGE_URL"]).setValue(newUrl);
  }
}
/************************************************************
 * PO AUTO GENERATOR
 * - Tạo PO theo dòng đang chọn
 * - Gom dữ liệu theo MA_DH + NCC
 * - Copy từ Google Docs template
 * - Xuất Docs + PDF
 * - Ghi link ngược về DATA
 ************************************************************/

const PO_CFG = {
  DATA_SHEET: "DATA",
  SUPPLIER_SHEET: "DM_NCC_PO",
  COMPANY_SHEET: "DM_COMPANY_PO",

  // === BẠN SỬA 3 CHỖ NÀY ===
  PO_TEMPLATE_DOC_ID: "1yuQ8eqPrlF1DUzJvcycriD3Pemo0P6-JVVR9WEXuVOo",
  PO_OUTPUT_FOLDER_ID: "https://drive.google.com/drive/folders/17eYGTda5e2k_0l7QWtDNwLx7auvXXYya",
  PO_PDF_FOLDER_ID: "https://drive.google.com/drive/folders/17eYGTda5e2k_0l7QWtDNwLx7auvXXYya",

  COL_PO_NO: "PO_NO",
  COL_PO_DATE: "PO_DATE",
  COL_PO_STATUS: "PO_STATUS",
  COL_PO_DOC_URL: "PO_DOC_URL",
  COL_PO_PDF_URL: "PO_PDF_URL",
  COL_PO_CREATED_AT: "PO_CREATED_AT",
  COL_PO_CREATED_BY: "PO_CREATED_BY",

  DATE_TZ: "Asia/Ho_Chi_Minh"
};

/******************** MENU ********************/
function addPoMenu_() {
  SpreadsheetApp.getUi()
    .createMenu("📄 PO Tools")
    .addItem("Tạo PO từ dòng chọn", "generatePOFromActiveRow")
    .addToUi();
}

/******************** MAIN ********************/
function generatePOFromActiveRow() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(PO_CFG.DATA_SHEET);
    if (!sh) throw new Error("Không thấy sheet DATA.");

    const rng = ss.getActiveRange();
    if (!rng) throw new Error("Hãy chọn 1 dòng trong DATA.");
    const row = rng.getRow();
    if (row <= 1) throw new Error("Không chọn dòng header.");

    const H = getHeaderMapDynamic_(sh);

    const maDh = getCellByHeader_(sh, row, H, "MA_DH");
    const ncc = getCellByHeader_(sh, row, H, "NCC");

    if (!maDh) throw new Error("Dòng đang chọn chưa có MA_DH.");
    if (!ncc) throw new Error("Dòng đang chọn chưa có NCC.");

    const orderRows = getRowsByMaDhAndNcc_(sh, H, maDh, ncc);
    if (!orderRows.length) throw new Error("Không tìm thấy item theo MA_DH + NCC.");

    const supplier = getSupplierMasterPO_(ncc);
    const buyer = getBuyerMasterPO_();

    ensurePOHeaders_(sh);

    const poNo = buildPoNumber_(maDh, ncc);
    const poDate = new Date();

    const payload = buildPoPayload_(orderRows, supplier, buyer, poNo, poDate);

    const fileInfo = createPODocFromTemplate_(payload);

    writeBackPOResult_(sh, H, orderRows.map(x => x.rowNumber), {
      poNo: poNo,
      poDate: poDate,
      docUrl: fileInfo.docUrl,
      pdfUrl: fileInfo.pdfUrl
    });

    SpreadsheetApp.getUi().alert(
      "Đã tạo PO thành công.\n\n" +
      "PO No: " + poNo + "\n" +
      "Doc: " + fileInfo.docUrl + "\n" +
      "PDF: " + fileInfo.pdfUrl
    );
  } catch (err) {
    SpreadsheetApp.getUi().alert("❌ " + err.message);
  }
}

/******************** HEADER HELPERS ********************/
function getHeaderMapDynamic_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const map = {};
  headers.forEach((h, i) => {
    const key = String(h || "").trim().toUpperCase();
    if (key) map[key] = i + 1;
  });
  return map;
}

function getCellByHeader_(sheet, row, H, headerName) {
  const col = H[String(headerName || "").trim().toUpperCase()];
  if (!col) return "";
  return sheet.getRange(row, col).getValue();
}

function ensureHeaderByName_(sheet, headerName) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(v => String(v || "").trim());
  if (headers.indexOf(headerName) >= 0) return;

  sheet.getRange(1, sheet.getLastColumn() + 1).setValue(headerName);
}

function ensurePOHeaders_(sheet) {
  [
    PO_CFG.COL_PO_NO,
    PO_CFG.COL_PO_DATE,
    PO_CFG.COL_PO_STATUS,
    PO_CFG.COL_PO_DOC_URL,
    PO_CFG.COL_PO_PDF_URL,
    PO_CFG.COL_PO_CREATED_AT,
    PO_CFG.COL_PO_CREATED_BY
  ].forEach(h => ensureHeaderByName_(sheet, h));
}

/******************** DATA READ ********************/
function getRowsByMaDhAndNcc_(sheet, H, maDh, ncc) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const idxMa = (H["MA_DH"] || 0) - 1;
  const idxNcc = (H["NCC"] || 0) - 1;
  const idxDaXoa = (H["DA_XOA"] || 0) - 1;

  return values
    .map((row, i) => ({ rowNumber: i + 2, row }))
    .filter(x =>
      String(x.row[idxMa] || "").trim() === String(maDh || "").trim() &&
      String(x.row[idxNcc] || "").trim() === String(ncc || "").trim() &&
      !(idxDaXoa >= 0 && String(x.row[idxDaXoa] || "").trim().toUpperCase() === "TRUE")
    );
}

/******************** MASTER DATA ********************/
function getSupplierMasterPO_(ncc) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PO_CFG.SUPPLIER_SHEET);
  if (!sh) throw new Error("Không thấy sheet " + PO_CFG.SUPPLIER_SHEET);

  const H = getHeaderMapDynamic_(sh);
  const values = sh.getRange(2, 1, Math.max(0, sh.getLastRow() - 1), sh.getLastColumn()).getValues();

  const idxNcc = (H["NCC"] || 0) - 1;
  const found = values.find(r => String(r[idxNcc] || "").trim() === String(ncc || "").trim());
  if (!found) throw new Error("Không tìm thấy NCC trong DM_NCC_PO: " + ncc);

  return {
    ncc: found[(H["NCC"] || 1) - 1] || "",
    legalName: found[(H["TEN_PHAP_LY_NCC"] || 1) - 1] || "",
    address: found[(H["DIA_CHI_NCC"] || 1) - 1] || "",
    taxCode: found[(H["MST_NCC"] || 1) - 1] || "",
    representative: found[(H["DAI_DIEN_NCC"] || 1) - 1] || "",
    title: found[(H["CHUC_VU_NCC"] || 1) - 1] || "",
    bankAccount: found[(H["TAI_KHOAN_NCC"] || 1) - 1] || "",
    bankName: found[(H["NGAN_HANG_NCC"] || 1) - 1] || "",
    deliveryName: found[(H["NGUOI_GIAO_HANG_NCC"] || 1) - 1] || "",
    deliveryEmail: found[(H["EMAIL_GIAO_HANG_NCC"] || 1) - 1] || "",
    deliveryPhone: found[(H["SDT_GIAO_HANG_NCC"] || 1) - 1] || "",
    warrantyStandard: found[(H["TIEU_CHUAN_BAO_HANH"] || 1) - 1] || "",
    warrantyMonths: found[(H["THOI_GIAN_BAO_HANH_THANG"] || 1) - 1] || "",
    warrantyPlace: found[(H["DIA_DIEM_BAO_HANH"] || 1) - 1] || "",
    defaultPaymentTerm: found[(H["HINH_THUC_TT_MAC_DINH"] || 1) - 1] || "",
    defaultPaymentDays: found[(H["THOI_HAN_TT_MAC_DINH"] || 1) - 1] || "",
    masterContractNo: found[(H["MASTER_CONTRACT_NO"] || 1) - 1] || ""
  };
}

function getBuyerMasterPO_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PO_CFG.COMPANY_SHEET);
  if (!sh) throw new Error("Không thấy sheet " + PO_CFG.COMPANY_SHEET);

  const H = getHeaderMapDynamic_(sh);
  const row = sh.getRange(2, 1, 1, sh.getLastColumn()).getValues()[0];

  return {
    companyName: row[(H["TEN_CONG_TY_MUA"] || 1) - 1] || "",
    address: row[(H["DIA_CHI_CONG_TY_MUA"] || 1) - 1] || "",
    taxCode: row[(H["MST_CONG_TY_MUA"] || 1) - 1] || "",
    rep1: row[(H["DAI_DIEN_1"] || 1) - 1] || "",
    title1: row[(H["CHUC_VU_1"] || 1) - 1] || "",
    rep2: row[(H["DAI_DIEN_2"] || 1) - 1] || "",
    title2: row[(H["CHUC_VU_2"] || 1) - 1] || "",
    receiverName: row[(H["NGUOI_NHAN_HANG"] || 1) - 1] || "",
    receiverEmail: row[(H["EMAIL_NHAN_HANG"] || 1) - 1] || "",
    receiverPhone: row[(H["SDT_NHAN_HANG"] || 1) - 1] || ""
  };
}

/******************** BUILD PO PAYLOAD ********************/
function buildPoPayload_(orderRows, supplier, buyer, poNo, poDate) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PO_CFG.DATA_SHEET);
  const H = getHeaderMapDynamic_(sh);

  let totalBeforeVat = 0;
  let vatAmount = 0;
  let totalAmount = 0;

  const items = orderRows.map((x, i) => {
    const r = x.row;
    const qty = Number(r[(H["SO_LUONG"] || 1) - 1] || 0);
    const price = Number(r[(H["DON_GIA"] || 1) - 1] || 0);
    const vatRaw = r[(H["VAT"] || 1) - 1];
    const vatRate = normalizeVatPO_(vatRaw);

    const lineBeforeVat = qty * price;
    const lineVat = lineBeforeVat * vatRate;
    const lineTotal = lineBeforeVat + lineVat;

    totalBeforeVat += lineBeforeVat;
    vatAmount += lineVat;
    totalAmount += lineTotal;

    const tenHang = H["TEN_HANG"] ? (r[H["TEN_HANG"] - 1] || "") : "";
    const moTa = H["MO_TA_NGAN"] ? (r[H["MO_TA_NGAN"] - 1] || "") : "";
    const desc = [tenHang, moTa].filter(Boolean).join(" - ");

    return {
      no: i + 1,
      desc: desc,
      unit: H["DVT"] ? (r[H["DVT"] - 1] || "") : "",
      qty: qty,
      price: price,
      amount: lineBeforeVat
    };
  });

  const first = orderRows[0].row;

  const paymentTermRaw =
    H["HINH_THUC_TT"] ? first[H["HINH_THUC_TT"] - 1] :
    supplier.defaultPaymentTerm || "";

  const paymentDaysRaw =
    H["THOI_HAN_TT"] ? first[H["THOI_HAN_TT"] - 1] :
    supplier.defaultPaymentDays || "";

  const contractNo = H["SO_HOP_DONG"] ? first[H["SO_HOP_DONG"] - 1] : "";
  const masterContract = H["MASTER_CONTRACT"] ? first[H["MASTER_CONTRACT"] - 1] : "";
  const lyDoChon = H["LY_DO_CHON"] ? first[H["LY_DO_CHON"] - 1] : "";
  const deliveryDate = H["NGAY_NHAN"] ? first[H["NGAY_NHAN"] - 1] : "";
  const deliveryLocation = H["DIEM_NHAN"] ? first[H["DIEM_NHAN"] - 1] : "";

  const paymentMeta = parsePaymentTermPO_(paymentTermRaw, paymentDaysRaw, totalAmount);

  return {
    poNo: poNo,
    poDate: poDate,
    contractNo: contractNo || "",
    masterContract: masterContract || supplier.masterContractNo || "",
    buyer: buyer,
    supplier: supplier,
    items: items,

    totalBeforeVat: totalBeforeVat,
    vatAmount: vatAmount,
    totalAmount: totalAmount,
    vatRateText: inferVatTextPO_(orderRows, H),
    totalAmountText: numberToVietnamesePO_(Math.round(totalAmount)) + " đồng",

    paymentMeta: paymentMeta,
    paymentBlock: buildPaymentBlockPO_(paymentMeta),

    deliveryTimeText: deliveryDate ? formatDateVNPO_(deliveryDate) : "",
    deliveryLocationText: deliveryLocation || "",
    warrantyStandard: supplier.warrantyStandard || "",
    warrantyMonths: supplier.warrantyMonths || "",
    warrantyLocation: supplier.warrantyPlace || "",

    supplierContactName: supplier.deliveryName || "",
    supplierContactEmail: supplier.deliveryEmail || "",
    supplierContactPhone: supplier.deliveryPhone || "",

    tenDuAn: H["TEN_DU_AN"] ? first[H["TEN_DU_AN"] - 1] : "",
    maDh: H["MA_DH"] ? first[H["MA_DH"] - 1] : "",
    lyDoChon: lyDoChon || ""
  };
}

/******************** PAYMENT ********************/
function normalizeVatPO_(v) {
  if (v === null || v === undefined || v === "") return 0;
  let s = String(v).replace(",", ".").trim();
  if (s.indexOf("%") >= 0) s = s.replace("%", "");
  let n = Number(s);
  if (!isFinite(n)) return 0;
  if (n > 1) n = n / 100;
  if (n < 0) n = 0;
  return n;
}

function inferVatTextPO_(orderRows, H) {
  if (!orderRows.length || !H["VAT"]) return "";
  const firstVat = orderRows[0].row[H["VAT"] - 1];
  const rate = normalizeVatPO_(firstVat);
  return Math.round(rate * 100) + "%";
}

function parsePaymentTermPO_(paymentTermRaw, paymentDaysRaw, totalAmount) {
  const raw = String(paymentTermRaw || "").trim();
  const days = Number(paymentDaysRaw || 30) || 30;

  let percent = 0;
  if (raw) {
    if (raw.indexOf("%") >= 0) {
      percent = parseInt(raw.replace("%", "").trim(), 10);
    } else {
      const n = Number(raw);
      if (isFinite(n)) {
        percent = n <= 1 ? Math.round(n * 100) : Math.round(n);
      }
    }
  }

  if (percent > 0 && percent < 100) {
    const depositPercent = percent;
    const balancePercent = 100 - depositPercent;
    const depositAmount = Math.round(totalAmount * depositPercent / 100);
    const balanceAmount = Math.round(totalAmount - depositAmount);

    return {
      mode: "DEPOSIT",
      depositPercent: depositPercent,
      balancePercent: balancePercent,
      depositAmount: depositAmount,
      balanceAmount: balanceAmount,
      depositAmountText: numberToVietnamesePO_(depositAmount) + " đồng",
      balanceAmountText: numberToVietnamesePO_(balanceAmount) + " đồng",
      depositDueDays: 14,
      balanceDueDays: days
    };
  }

  return {
    mode: "FULL",
    fullDueDays: days
  };
}

/**
 * buildPaymentBlockPO_
 * Trả về text cho {{PAYMENT_BLOCK}} — chỉ là 1 dòng tiêu đề của block,
 * KHÔNG nhúng sub-items vào vì template đã có sẵn i) ii) iii)...
 * removeUnusedPaymentBlock_() sẽ xóa block không dùng sau khi replaceText.
 */
function buildPaymentBlockPO_(meta) {
  // Trả về chuỗi rỗng — {{PAYMENT_BLOCK}} sẽ bị xóa khỏi template.
  // Logic xóa/giữ block được xử lý hoàn toàn trong removeUnusedPaymentBlock_().
  return "";
}

/**
 * removeUnusedPaymentBlock_
 * Template có 2 block payment cố định:
 *   Block A (100%):    ☐ Công Ty thanh toán... 100%... + sub-items i→v
 *   Block B (tạm ứng): ☐ Công Ty thanh toán theo từng đợt... + {{DEPOSIT_...}} {{BALANCE_...}}
 *
 * Hàm này:
 *   - FULL mode   → giữ Block A, xóa Block B (và các paragraph có placeholder tạm ứng)
 *   - INSTALLMENT → giữ Block B, xóa Block A (checkbox 100% + sub-items i→v của block A)
 *
 * Nhận dạng block bằng text marker rõ ràng trong template.
 */
function removeUnusedPaymentBlock_(body, meta) {
  try {
    var isFull = (!meta || meta.mode === "FULL");
    var numChildren = body.getNumChildren();
    var toRemove = [];

    if (isFull) {
      // ── FULL mode: xóa toàn bộ Block B (tạm ứng) ─────────────────
      // Chiến lược: tìm paragraph bắt đầu Block B rồi xóa liên tục
      // cho đến khi gặp Section mới (III, IV...) hoặc hết doc.
      // Block B nhận dạng bởi: "thanh toán theo từng đợt" hoặc dòng trắng sau block A.

      var blockBStart = -1;
      for (var i = 0; i < numChildren; i++) {
        var child = body.getChild(i);
        var type  = child.getType();
        var txt   = '';
        try {
          txt = (type === DocumentApp.ElementType.PARAGRAPH || type === DocumentApp.ElementType.LIST_ITEM)
            ? child.getText() : '';
        } catch(e) {}

        // Nhận dạng bắt đầu Block B
        if (/theo\s+từng\s+đợt/i.test(txt) ||
            /DEPOSIT_PERCENT|DEPOSIT_AMOUNT|DEPOSIT_DUE_DAYS|BALANCE_PERCENT|BALANCE_AMOUNT|BALANCE_DUE_DAYS/i.test(txt)) {
          if (blockBStart < 0) blockBStart = i;
          toRemove.push(i);
          continue;
        }

        // Nếu đã vào Block B, tiếp tục xóa cho đến Section mới
        if (blockBStart >= 0) {
          // Dừng khi gặp heading Section mới (III. IV. v.v.)
          var isSectionHeading = /^\s*(III|IV|V|VI|VII|VIII|IX|X)\s*[\.\)]/i.test(txt) ||
                                 /^[A-Z]{2,}\s+THIẾT KẾ/i.test(txt) ||
                                 /^III\./i.test(txt);
          if (isSectionHeading) break; // Dừng, không xóa heading mới
          toRemove.push(i);
        }
      }

    } else {
      // ── INSTALLMENT mode: xóa Block A (100%) ──────────────────────
      // Block A: dòng checkbox "100%" + sub-items i→v ngay sau đó
      var inBlockA = false;

      for (var i = 0; i < numChildren; i++) {
        var child = body.getChild(i);
        var type  = child.getType();
        var txt   = '';
        try {
          txt = (type === DocumentApp.ElementType.PARAGRAPH || type === DocumentApp.ElementType.LIST_ITEM)
            ? child.getText() : '';
        } catch(e) {}

        if (/Công\s+Ty\s+thanh\s+toán\s+cho\s+Nhà\s+Cung\s+Cấp\s+100%/i.test(txt)) {
          toRemove.push(i);
          inBlockA = true;
          continue;
        }
        if (inBlockA) {
          // Dừng khi gặp Block B hoặc Section mới
          if (/theo\s+từng\s+đợt/i.test(txt) ||
              /^\s*(III|IV|V|VI)\s*[\.\)]/i.test(txt) ||
              /DEPOSIT_PERCENT|DEPOSIT_AMOUNT/i.test(txt)) {
            inBlockA = false;
          } else {
            toRemove.push(i); // Sub-items i→v của Block A
          }
        }
      }
    }

    // Xóa từ cuối lên đầu để không làm lệch index
    for (var j = toRemove.length - 1; j >= 0; j--) {
      try { body.getChild(toRemove[j]).removeFromParent(); } catch(e) {}
    }

    Logger.log('[removeUnusedPaymentBlock_] mode=' + (isFull ? 'FULL' : 'INSTALLMENT') +
               ', removed=' + toRemove.length);
  } catch(err) {
    Logger.log('[removeUnusedPaymentBlock_] Error: ' + err.message);
  }
}

/******************** CREATE DOC ********************/
function createPODocFromTemplate_(payload) {
  const templateFile = DriveApp.getFileById(PO_CFG.PO_TEMPLATE_DOC_ID);
  const outFolder = DriveApp.getFolderById(PO_CFG.PO_OUTPUT_FOLDER_ID);
  const pdfFolder = DriveApp.getFolderById(PO_CFG.PO_PDF_FOLDER_ID);

  const safeNcc = sanitizeFileNamePO_(payload.supplier.ncc || "NCC");
  const newName = payload.poNo + " - " + safeNcc;

  const copiedFile = templateFile.makeCopy(newName, outFolder);
  const doc = DocumentApp.openById(copiedFile.getId());
  const body = doc.getBody();

  const replaceMap = {
    "{{PO_NO}}": payload.poNo,
    "{{PO_DATE}}": formatDateVNPO_(payload.poDate),
    "{{MASTER_CONTRACT_NO}}": payload.masterContract || payload.contractNo || "",

    "{{BUYER_COMPANY_NAME}}": payload.buyer.companyName || "",
    "{{BUYER_ADDRESS}}": payload.buyer.address || "",
    "{{BUYER_TAX_CODE}}": payload.buyer.taxCode || "",
    "{{BUYER_REP}}": [payload.buyer.rep1, payload.buyer.rep2].filter(Boolean).join(" / "),
    "{{BUYER_TITLE}}": [payload.buyer.title1, payload.buyer.title2].filter(Boolean).join(" / "),

    "{{SUPPLIER_NAME}}": payload.supplier.legalName || payload.supplier.ncc || "",
    "{{SUPPLIER_LEGAL_NAME}}": payload.supplier.legalName || payload.supplier.ncc || "",
    "{{SUPPLIER_ADDRESS}}": payload.supplier.address || "",
    "{{SUPPLIER_TAX_CODE}}": payload.supplier.taxCode || "",
    "{{SUPPLIER_REP}}": payload.supplier.representative || "",
    "{{SUPPLIER_TITLE}}": payload.supplier.title || "",
    "{{SUPPLIER_BANK_ACCOUNT}}": payload.supplier.bankAccount || "",
    "{{SUPPLIER_BANK_NAME}}": payload.supplier.bankName || "",

    "{{TOTAL_BEFORE_VAT}}": formatMoneyPO_(payload.totalBeforeVat),
    "{{VAT_AMOUNT}}": formatMoneyPO_(payload.vatAmount),
    "{{VAT_RATE}}": payload.vatRateText || "",
    "{{TOTAL_AMOUNT}}": formatMoneyPO_(payload.totalAmount),
    "{{TOTAL_AMOUNT_IN_WORDS}}": payload.totalAmountText || "",
    "{{TOTAL_IN_WORDS}}": payload.totalAmountText || "",

    "{{PAYMENT_BLOCK}}": payload.paymentBlock || "",

    // ── Placeholders riêng cho block tạm ứng (INSTALLMENT mode) ──
    // Template có sẵn {{DEPOSIT_PERCENT}}, {{DEPOSIT_AMOUNT}}, v.v.
    // Nếu thanh toán 100% → các placeholder này được replace thành "" (rỗng)
    "{{DEPOSIT_PERCENT}}":       (payload.paymentMeta && payload.paymentMeta.depositPercent)  ? String(payload.paymentMeta.depositPercent)  : "",
    "{{DEPOSIT_AMOUNT}}":        (payload.paymentMeta && payload.paymentMeta.depositAmount)   ? formatMoneyPO_(payload.paymentMeta.depositAmount)   : "",
    "{{DEPOSIT_AMOUNT_IN_WORDS}}":(payload.paymentMeta && payload.paymentMeta.depositAmountText) ? payload.paymentMeta.depositAmountText : "",
    "{{DEPOSIT_DUE_DAYS}}":      (payload.paymentMeta && payload.paymentMeta.depositDueDays)  ? String(payload.paymentMeta.depositDueDays)  : "",
    "{{BALANCE_PERCENT}}":       (payload.paymentMeta && payload.paymentMeta.balancePercent)  ? String(payload.paymentMeta.balancePercent)  : "",
    "{{BALANCE_AMOUNT}}":        (payload.paymentMeta && payload.paymentMeta.balanceAmount)   ? formatMoneyPO_(payload.paymentMeta.balanceAmount)   : "",
    "{{BALANCE_AMOUNT_IN_WORDS}}":(payload.paymentMeta && payload.paymentMeta.balanceAmountText) ? payload.paymentMeta.balanceAmountText : "",
    "{{BALANCE_DUE_DAYS}}":      (payload.paymentMeta && payload.paymentMeta.balanceDueDays)  ? String(payload.paymentMeta.balanceDueDays)  : "",
    "{{FULL_DUE_DAYS}}":         (payload.paymentMeta && payload.paymentMeta.fullDueDays)     ? String(payload.paymentMeta.fullDueDays)     : "30",
    "{{DELIVERY_TIME}}": payload.deliveryTimeText || "",
    "{{DELIVERY_LOCATION}}": payload.deliveryLocationText || "",

    "{{BUYER_RECEIVER_NAME}}": payload.buyer.receiverName || "",
    "{{BUYER_RECEIVER_EMAIL}}": payload.buyer.receiverEmail || "",
    "{{BUYER_RECEIVER_PHONE}}": payload.buyer.receiverPhone || "",

    "{{SUPPLIER_CONTACT_NAME}}": payload.supplierContactName || "",
    "{{SUPPLIER_CONTACT_EMAIL}}": payload.supplierContactEmail || "",
    "{{SUPPLIER_CONTACT_PHONE}}": payload.supplierContactPhone || "",

    "{{WARRANTY_STANDARD}}": payload.warrantyStandard || "",
    "{{WARRANTY_MONTHS}}": payload.warrantyMonths || "",
    "{{WARRANTY_LOCATION}}": payload.warrantyLocation || ""
  };

  Object.keys(replaceMap).forEach(tag => {
    body.replaceText(escapeRegexPO_(tag), String(replaceMap[tag] || ""));
  });

  // ── Xóa block thanh toán không dùng trong template ─────────────
  // Template có 2 block cố định: block 100% và block tạm ứng.
  // Chỉ giữ lại block phù hợp với mode, xóa block còn lại.
  removeUnusedPaymentBlock_(body, payload.paymentMeta);

  fillItemsIntoPOTable_(body, payload.items);

  doc.saveAndClose();

  const pdfBlob = copiedFile.getBlob().getAs(MimeType.PDF).setName(newName + ".pdf");
  const pdfFile = pdfFolder.createFile(pdfBlob);

  return {
    docId: copiedFile.getId(),
    docUrl: copiedFile.getUrl(),
    pdfId: pdfFile.getId(),
    pdfUrl: pdfFile.getUrl()
  };
}

function fillItemsIntoPOTable_(body, items) {
  const tables = body.getTables();
  if (!tables || !tables.length) return;

  let itemTable = null;
  for (let t = 0; t < tables.length; t++) {
    const txt = tables[t].getText();
    if (txt.indexOf("Mô tả chi tiết Hàng hóa/Dịch vụ đi kèm") >= 0 &&
        txt.indexOf("Đơn Giá") >= 0) {
      itemTable = tables[t];
      break;
    }
  }
  if (!itemTable) return;

  // Giữ row 1/2 là header; cố gắng fill từ row 3 trở đi
  const startRowIdx = 2;
  const maxDataRows = Math.min(items.length, 3); // mẫu hiện tại có 3 dòng chính trong bảng :contentReference[oaicite:2]{index=2}

  for (let i = 0; i < maxDataRows; i++) {
    const rowIdx = startRowIdx + i;
    if (rowIdx >= itemTable.getNumRows()) break;

    const row = itemTable.getRow(rowIdx);
    safeSetCellTextPO_(row, 0, String(i + 1));
    safeSetCellTextPO_(row, 1, items[i].desc || "");
    safeSetCellTextPO_(row, 2, items[i].unit || "");
    safeSetCellTextPO_(row, 3, String(items[i].qty || ""));
    safeSetCellTextPO_(row, 4, formatMoneyPO_(items[i].price || 0));
    safeSetCellTextPO_(row, 5, formatMoneyPO_(items[i].amount || 0));
  }

  // Tổng dòng
  for (let r = 0; r < itemTable.getNumRows(); r++) {
    const rowText = itemTable.getRow(r).getText();

    if (rowText.indexOf("CỘNG THÀNH TIỀN") >= 0) {
      safeSetLastCellPO_(itemTable.getRow(r), formatMoneyPO_(sumItemsAmountPO_(items)));
    }
    if (rowText.indexOf("Thuế GTGT") >= 0) {
      safeSetCellTextPO_(itemTable.getRow(r), 0, "Thuế GTGT (" + inferVatRateFromItemsPO_(items) + ")");
      safeSetLastCellPO_(itemTable.getRow(r), formatMoneyPO_(calcVatAmountFromItemsPO_(items)));
    }
    if (rowText.indexOf("TỔNG GIÁ TRỊ HỢP ĐỒNG") >= 0) {
      safeSetLastCellPO_(itemTable.getRow(r), formatMoneyPO_(calcTotalAmountFromItemsPO_(items)));
    }
  }
}

function safeSetCellTextPO_(row, cellIndex, text) {
  if (cellIndex >= row.getNumCells()) return;
  row.getCell(cellIndex).setText(String(text || ""));
}

function safeSetLastCellPO_(row, text) {
  if (row.getNumCells() < 1) return;
  row.getCell(row.getNumCells() - 1).setText(String(text || ""));
}

/******************** WRITE BACK ********************/
function writeBackPOResult_(sheet, H, rowNumbers, info) {
  const H2 = getHeaderMapDynamic_(sheet);

  const byCol = H2[PO_CFG.COL_PO_CREATED_BY];
  const atCol = H2[PO_CFG.COL_PO_CREATED_AT];
  const noCol = H2[PO_CFG.COL_PO_NO];
  const dateCol = H2[PO_CFG.COL_PO_DATE];
  const statusCol = H2[PO_CFG.COL_PO_STATUS];
  const docCol = H2[PO_CFG.COL_PO_DOC_URL];
  const pdfCol = H2[PO_CFG.COL_PO_PDF_URL];

  rowNumbers.forEach(row => {
    if (noCol) sheet.getRange(row, noCol).setValue(info.poNo || "");
    if (dateCol) sheet.getRange(row, dateCol).setValue(info.poDate || "");
    if (statusCol) sheet.getRange(row, statusCol).setValue("Đã tạo PO");
    if (docCol) sheet.getRange(row, docCol).setValue(info.docUrl || "");
    if (pdfCol) sheet.getRange(row, pdfCol).setValue(info.pdfUrl || "");
    if (atCol) sheet.getRange(row, atCol).setValue(new Date());
    if (byCol) sheet.getRange(row, byCol).setValue(Session.getActiveUser().getEmail() || "");
  });
}

/******************** UTIL ********************/
function buildPoNumber_(maDh, ncc) {
  const d = new Date();
  const y = d.getFullYear();
  const m = ("0" + (d.getMonth() + 1)).slice(-2);
  return "PO-" + y + m + "-" + String(maDh || "").replace(/\s+/g, "");
}

function formatDateVNPO_(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return Utilities.formatDate(dt, PO_CFG.DATE_TZ, "dd/MM/yyyy");
}

function formatMoneyPO_(n) {
  return Number(n || 0).toLocaleString("vi-VN");
}

function sanitizeFileNamePO_(s) {
  return String(s || "").replace(/[\\\/:*?"<>|]/g, "-").trim();
}

function escapeRegexPO_(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sumItemsAmountPO_(items) {
  return items.reduce((s, it) => s + Number(it.amount || 0), 0);
}

function inferVatRateFromItemsPO_(items) {
  return "10%";
}

function calcVatAmountFromItemsPO_(items) {
  const base = sumItemsAmountPO_(items);
  return Math.round(base * 0.1);
}

function calcTotalAmountFromItemsPO_(items) {
  return sumItemsAmountPO_(items) + calcVatAmountFromItemsPO_(items);
}

/******************** NUMBER TO TEXT ********************/
function numberToVietnamesePO_(number) {
  const dv = ["không","một","hai","ba","bốn","năm","sáu","bảy","tám","chín"];

  function readTriple(num, full) {
    let tr = Math.floor(num / 100);
    let ch = Math.floor((num % 100) / 10);
    let dvn = num % 10;
    let str = "";

    if (full || tr > 0) {
      str += dv[tr] + " trăm";
      if (ch === 0 && dvn > 0) str += " lẻ";
    }

    if (ch > 1) {
      str += " " + dv[ch] + " mươi";
      if (dvn === 1) str += " mốt";
    } else if (ch === 1) {
      str += " mười";
      if (dvn === 1) str += " một";
    }

    if (dvn > 0) {
      if (ch !== 0 && ch !== 1) {
        if (dvn === 5) str += " lăm";
        else str += " " + dv[dvn];
      } else if (ch === 0) {
        str += " " + dv[dvn];
      } else if (ch === 1 && dvn !== 5) {
        str += " " + dv[dvn];
      } else if (ch === 1 && dvn === 5) {
        str += " lăm";
      }
    }

    return str.trim();
  }

  if (number === 0) return "Không";

  const units = ["", " nghìn", " triệu", " tỷ"];
  let str = "";
  let i = 0;
  let full = false;

  while (number > 0) {
    let part = number % 1000;
    if (part > 0) {
      str = readTriple(part, full) + units[i] + " " + str;
      full = true;
    }
    number = Math.floor(number / 1000);
    i++;
  }

  str = str.trim().replace(/\s+/g, " ");
  return str.charAt(0).toUpperCase() + str.slice(1);
}
function testProcureOSUrl() {
  Logger.log(ScriptApp.getService().getUrl() + '?action=procureos');
}
/************************************************************
 * PROCUREOS UI ACTION PATCH
 * Additive patch only
 ************************************************************/

function procureGetRowMeta_(rowIndex) {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var row = parseInt(rowIndex, 10);
  if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');

  var headers = _headers_(sh);
  var H = {};
  headers.forEach(function (h, i) {
    H[String(h || '').trim().toUpperCase()] = i + 1;
  });

  var vals = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];

  return {
    rowIndex: row,
    tienTrinh: H["TIEN_TRINH"] ? String(vals[H["TIEN_TRINH"] - 1] || "").trim() : "",
    maDh: H["MA_DH"] ? String(vals[H["MA_DH"] - 1] || "").trim() : "",
    tenHang: H["TEN_HANG"] ? String(vals[H["TEN_HANG"] - 1] || "").trim() : "",
    loaiHH: H["LOAI_HH"] ? String(vals[H["LOAI_HH"] - 1] || "").trim() : "",
    moTaNgan: H["MO_TA_NGAN"] ? String(vals[H["MO_TA_NGAN"] - 1] || "").trim() : "",
    soLuong: H["SO_LUONG"] ? vals[H["SO_LUONG"] - 1] : "",
    donGia: H["DON_GIA"] ? vals[H["DON_GIA"] - 1] : "",
    vat: H["VAT"] ? vals[H["VAT"] - 1] : "",
    thanhTien: H["THANH_TIEN"] ? vals[H["THANH_TIEN"] - 1] : "",
    tienThue: H["TIEN_THUE"] ? vals[H["TIEN_THUE"] - 1] : "",
    tongTien: H["TONG_TIEN"] ? vals[H["TONG_TIEN"] - 1] : "",
    dvt: H["DVT"] ? String(vals[H["DVT"] - 1] || "").trim() : "",
    ncc: H["NCC"] ? String(vals[H["NCC"] - 1] || "").trim() : "",
    soPr: H["SO_PR"] ? String(vals[H["SO_PR"] - 1] || "").trim() : "",
    masterContract: H["MASTER_CONTRACT"] ? String(vals[H["MASTER_CONTRACT"] - 1] || "").trim() : "",
    ghiChu: H["GHI_CHU"] ? String(vals[H["GHI_CHU"] - 1] || "").trim() : "",
    fileBg: H["FILE_BG"] ? String(vals[H["FILE_BG"] - 1] || "").trim() : "",
    imageUrl: H["IMAGE_URL"] ? String(vals[H["IMAGE_URL"] - 1] || "").trim() : "",
    driveFileId: H["DRIVE_FILE_ID"] ? String(vals[H["DRIVE_FILE_ID"] - 1] || "").trim() : "",
    maHang: H["MA_HANG"] ? String(vals[H["MA_HANG"] - 1] || "").trim() : "",
    nhapKho: H["NHAP_KHO"] ? String(vals[H["NHAP_KHO"] - 1] || "").trim() : "",
    lyDoChon:   H["LY_DO_CHON"]   ? String(vals[H["LY_DO_CHON"]   - 1] || "").trim() : "",
    hinhThucTt: H["HINH_THUC_TT"] ? String(vals[H["HINH_THUC_TT"] - 1] || "").trim() : "",
    thoiHanTt:  H["THOI_HAN_TT"]  ? String(vals[H["THOI_HAN_TT"]  - 1] || "").trim() : "",
    soHopDong:  H["SO_HOP_DONG"]  ? String(vals[H["SO_HOP_DONG"]  - 1] || "").trim() : "",
    ngayKyHd:   H["NGAY_KY_HD"]   ? pur_formatDateForDisplay(vals[H["NGAY_KY_HD"] - 1]) : "",
    vendorNo:   H["VENDOR_NO"]    ? String(vals[H["VENDOR_NO"]    - 1] || "").trim() : "",
    chietKhau:  H["CHIET_KHAU"]   ? Number(vals[H["CHIET_KHAU"]   - 1] || 0) : 0
  };
}

function procureUploadImageByRow(payload) {
  if (!payload || !payload.rowIndex) {
    return { success: false, message: "Thiếu rowIndex." };
  }
  return uploadProductImageForSelectedRow({
    row: payload.rowIndex,
    name: payload.name,
    mimeType: payload.mimeType,
    base64: payload.base64
  });
}

function procureClearImageByRow(payload) {
  if (!payload || !payload.rowIndex) {
    return { success: false, message: "Thiếu rowIndex." };
  }
  return clearProductImageForSelectedRow({
    row: payload.rowIndex,
    deleteDrive: !!(payload && payload.deleteDrive)
  });
}

function procureUploadQuotationByRow(payload) {
  if (!payload || !payload.rowIndex) {
    return { success: false, message: "Thiếu rowIndex." };
  }
  return uploadQuotationForSelectedRow({
    row: payload.rowIndex,
    name: payload.name,
    mimeType: payload.mimeType,
    base64: payload.base64,
    deleteOldDrive: !!(payload && payload.deleteOldDrive)
  });
}

function procureClearQuotationByRow(payload) {
  if (!payload || !payload.rowIndex) {
    return { success: false, message: "Thiếu rowIndex." };
  }
  return clearQuotationForSelectedRow({
    row: payload.rowIndex,
    deleteDrive: !!(payload && payload.deleteDrive)
  });
}
function procureEnsureHandoverColumn_() {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var headers = _headers_(sh).map(function(h){ return String(h || '').trim().toUpperCase(); });

  var idx = headers.indexOf("NGAY_BAN_GIAO");
  if (idx >= 0) {
    return idx + 1;
  }

  var newCol = sh.getLastColumn() + 1;
  sh.getRange(1, newCol).setValue("NGAY_BAN_GIAO");
  return newCol;
}
function procureCreateItemCodeByRow(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error("rowIndex không hợp lệ");

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function (h, i) {
      H[String(h || "").trim().toUpperCase()] = i + 1;
    });
    if (!H["MA_HANG"]) throw new Error('Thiếu cột "MA_HANG".');

    ss.setActiveSheet(sh);
    sh.setActiveSelection(sh.getRange(row, H["MA_HANG"]));

    createItemCode();

    var meta = procureGetRowMeta_(row);
    if (!String((meta && meta.maHang) || "").trim()) {
      throw new Error('Không tạo được mã hàng. Hãy kiểm tra TEAM, TEN_HANG và từ điển loại hàng.');
    }
    return {
      success: true,
      message: "Đã tạo mã hàng.",
      data: meta
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procurePushToWarehouseByRow(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error("rowIndex không hợp lệ");

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function (h, i) {
      H[String(h || '').trim().toUpperCase()] = i + 1;
    });

    if (!H["MA_DH"]) throw new Error('Thiếu cột "MA_DH".');
    if (!H["MA_HANG"]) throw new Error('Thiếu cột "MA_HANG".');
    if (!H["NHAP_KHO"]) throw new Error('Thiếu cột "NHAP_KHO".');

    var maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng chưa có MA_DH.");

    var maHang = String(sh.getRange(row, H["MA_HANG"]).getValue() || "").trim();
    if (!maHang) {
      var created = procureCreateItemCodeByRow({ rowIndex: row });
      if (!created.success) return created;
      maHang = String((created.data && created.data.maHang) || "").trim();
    }

    ss.setActiveSheet(sh);
    sh.setActiveSelection(sh.getRange(row, H["MA_HANG"]));

    if (typeof pushToWarehouse !== 'function') {
      throw new Error('Hàm pushToWarehouse không tồn tại.');
    }

    pushToWarehouse();

    sh.getRange(row, H["NHAP_KHO"]).setValue("Đã nhập kho");

    if (typeof syncSelectedRowToItemProgress_ === "function") {
      syncSelectedRowToItemProgress_(row);
    }
    if (typeof clearTrackingCache_ === "function") {
      clearTrackingCache_(maDh);
    }

    return {
      success: true,
      message: "Đã chuyển kho thành công.",
      data: {
        rowIndex: row,
        maDh: maDh,
        maHang: maHang,
        nhapKho: "Đã nhập kho"
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureCreateItemCodeAndPushByRow(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error("rowIndex không hợp lệ");

    var x = procureCreateItemCodeByRow({ rowIndex: row });
    if (!x.success) return x;

    var y = procurePushToWarehouseByRow({ rowIndex: row });
    if (!y.success) return y;

    return {
      success: true,
      message: "Đã tạo mã hàng và chuyển kho.",
      data: y.data
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
function procureMarkHandoverByRow(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error("rowIndex không hợp lệ");

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function (h, i) {
      H[String(h || "").trim().toUpperCase()] = i + 1;
    });

    if (!H["MA_DH"]) throw new Error('Thiếu cột "MA_DH".');
    if (!H["NHAP_KHO"]) throw new Error('Thiếu cột "NHAP_KHO".');

    var maDh = String(sh.getRange(row, H["MA_DH"]).getValue() || "").trim();
    if (!maDh) throw new Error("Dòng chưa có MA_DH.");

    var current = String(sh.getRange(row, H["NHAP_KHO"]).getValue() || "").trim();
    if (/đã bàn giao|da ban giao/i.test(current)) {
      return {
        success: true,
        message: "Dòng này đã ở trạng thái Đã bàn giao.",
        data: {
          rowIndex: row,
          maDh: maDh,
          nhapKho: "Đã bàn giao"
        }
      };
    }

    var when = new Date();
    sh.getRange(row, H["NHAP_KHO"]).setValue("Đã bàn giao");

    var colNgayBanGiao = ensureNgayBanGiaoCol_();
    if (colNgayBanGiao) {
      sh.getRange(row, colNgayBanGiao).setValue(when);
    }

    try {
      if (typeof syncSelectedRowToItemProgress_ === "function") {
        syncSelectedRowToItemProgress_(row);
      }
    } catch (_) {}

    try {
      if (typeof clearTrackingCache_ === "function") {
        clearTrackingCache_(maDh);
      }
    } catch (_) {}

    return {
      success: true,
      message: "Đã ghi nhận bàn giao cho 1 dòng.",
      data: {
        rowIndex: row,
        maDh: maDh,
        nhapKho: "Đã bàn giao",
        ngayBanGiao: when
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/* =========================================================
 * QUICK STATUS: Đã nhận hàng / Đã TT lần 1 / Đã TT lần 2
 * Ghi TIEN_TRINH + timestamp → NGAY_NHAN_HANG / DAY_PAY_1 / DAY_PAY_2
 * ========================================================= */
function ensureColByName_(colName) {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var headers = _headers_(sh);
  var col = _findCol_(headers, [colName]);
  if (col) return col;
  col = sh.getLastColumn() + 1;
  sh.getRange(1, col).setValue(colName);
  return col;
}

function procureMarkQuickStatus_(payload, mode) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i) { H[String(h || '').trim().toUpperCase()] = i + 1; });
    if (!H['MA_DH']) throw new Error('Thiếu cột MA_DH');

    var maDh = String(sh.getRange(row, H['MA_DH']).getValue() || '').trim();
    if (!maDh) throw new Error('Dòng chưa có MA_DH');

    var now = new Date();
    var tienTrinhLabel, dateColName;
    if      (mode === 'received') { tienTrinhLabel = 'Đã nhận hàng';          dateColName = 'NGAY_NHAN_HANG'; }
    else if (mode === 'pay1')     { tienTrinhLabel = 'Đã thanh toán lần 1';   dateColName = 'DAY_PAY_1'; }
    else if (mode === 'pay2')     { tienTrinhLabel = 'Đã thanh toán lần 2';   dateColName = 'DAY_PAY_2'; }
    else if (mode === 'paid')     { tienTrinhLabel = 'Đã thanh toán';         dateColName = null; }
    else throw new Error('mode không hợp lệ: ' + mode);

    var cTienTrinh = H['TIEN_TRINH'] || ensureColByName_('TIEN_TRINH');
    sh.getRange(row, cTienTrinh).setValue(tienTrinhLabel);

    if (dateColName) {
      var cDate = ensureColByName_(dateColName);
      sh.getRange(row, cDate).setValue(now);
    }

    try { if (typeof clearTrackingCache_ === 'function') clearTrackingCache_(maDh); } catch(_) {}
    try { if (typeof syncSelectedRowToItemProgress_ === 'function') syncSelectedRowToItemProgress_(row); } catch(_) {}

    return { success: true, message: 'Đã ghi nhận: ' + tienTrinhLabel, data: { rowIndex: row, maDh: maDh, tienTrinh: tienTrinhLabel } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/* =========================================================
 * RECORD PAYMENT: ghi PAY_1/LINK_PAY_1/DAY_PAY_1 (hoặc _2)
 * Nhận từ frontend: { rowIndex, turn (1|2), amount, link }
 * ========================================================= */
function procureRecordPayment_(payload) {
  try {
    var row    = parseInt(payload && payload.rowIndex, 10);
    var turn   = parseInt(payload && payload.turn, 10) || 1;
    var amount = String(payload && payload.amount || '').trim();
    var link   = String(payload && payload.link   || '').trim();

    if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');
    if (!amount)          throw new Error('Thiếu số tiền thanh toán');
    if (turn !== 1 && turn !== 2) throw new Error('Lần thanh toán không hợp lệ (chỉ nhận 1 hoặc 2)');

    var sh      = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i) { H[String(h || '').trim().toUpperCase()] = i + 1; });
    if (!H['MA_DH']) throw new Error('Thiếu cột MA_DH');

    var maDh = String(sh.getRange(row, H['MA_DH']).getValue() || '').trim();
    if (!maDh) throw new Error('Dòng chưa có MA_DH');

    var suffix   = turn === 1 ? '1' : '2';
    var colPay   = ensureColByName_('PAY_'     + suffix);
    var colLink  = ensureColByName_('LINK_PAY_' + suffix);
    var colDay   = ensureColByName_('DAY_PAY_'  + suffix);
    var colTT    = H['TIEN_TRINH'] || ensureColByName_('TIEN_TRINH');

    var now = new Date();
    sh.getRange(row, colPay ).setValue(Number(amount));
    sh.getRange(row, colLink).setValue(link);
    sh.getRange(row, colDay ).setValue(now);
    sh.getRange(row, colTT  ).setValue('Đã thanh toán lần ' + suffix);

    try { if (typeof clearTrackingCache_          === 'function') clearTrackingCache_(maDh); }          catch(_) {}
    try { if (typeof syncSelectedRowToItemProgress_ === 'function') syncSelectedRowToItemProgress_(row); } catch(_) {}

    return { success: true, message: 'Đã ghi nhận thanh toán lần ' + suffix, data: { rowIndex: row, maDh: maDh } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/* =========================================================
 * UPDATE_TIEN_TRINH: chỉ ghi cột TIEN_TRINH
 * Nhận từ frontend: { rowIndex, tienTrinh }
 * ========================================================= */
function procureUpdateTienTrinh_(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    var tt  = String(payload && payload.tienTrinh || '').trim();
    if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');
    if (!tt) throw new Error('Thiếu tienTrinh');

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i) { H[String(h || '').trim().toUpperCase()] = i + 1; });
    var maDh = String(sh.getRange(row, H['MA_DH']).getValue() || '').trim();

    var cTienTrinh = H['TIEN_TRINH'] || ensureColByName_('TIEN_TRINH');
    sh.getRange(row, cTienTrinh).setValue(tt);

    try { if (typeof clearTrackingCache_          === 'function') clearTrackingCache_(maDh); } catch(_) {}
    try { if (typeof syncSelectedRowToItemProgress_ === 'function') syncSelectedRowToItemProgress_(row); } catch(_) {}

    return { success: true, message: 'Đã cập nhật: ' + tt, data: { rowIndex: row, tienTrinh: tt } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/* =========================================================
 * RECORD_PAYMENT_FULL: ghi PAY_FULL / LINK_PAY_FULL / DAY_PAY_FULL
 * Nhận từ frontend: { rowIndex, amount, link }
 * ========================================================= */
function procureRecordPaymentFull_(payload) {
  try {
    var row    = parseInt(payload && payload.rowIndex, 10);
    var amount = String(payload && payload.amount || '').trim();
    var link   = String(payload && payload.link   || '').trim();
    if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');
    if (!amount) throw new Error('Thiếu số tiền thanh toán');

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i) { H[String(h || '').trim().toUpperCase()] = i + 1; });
    var maDh = String(sh.getRange(row, H['MA_DH']).getValue() || '').trim();
    if (!maDh) throw new Error('Dòng chưa có MA_DH');

    var now = new Date();
    sh.getRange(row, ensureColByName_('PAY_FULL')     ).setValue(Number(amount));
    sh.getRange(row, ensureColByName_('LINK_PAY_FULL')).setValue(link);
    sh.getRange(row, ensureColByName_('DAY_PAY_FULL') ).setValue(now);

    var cTienTrinh = H['TIEN_TRINH'] || ensureColByName_('TIEN_TRINH');
    sh.getRange(row, cTienTrinh).setValue('Đã thanh toán');

    try { if (typeof clearTrackingCache_          === 'function') clearTrackingCache_(maDh); } catch(_) {}
    try { if (typeof syncSelectedRowToItemProgress_ === 'function') syncSelectedRowToItemProgress_(row); } catch(_) {}

    return { success: true, message: 'Đã ghi nhận thanh toán 100%', data: { rowIndex: row, maDh: maDh } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureMarkHandoverByOrder(payload) {
  try {
    var maDh = String(payload && payload.maDh || "").trim();
    if (!maDh) throw new Error("Thiếu MA_DH.");

    return markDaBanGiaoByMa_(maDh, new Date());
  } catch (err) {
    return { success: false, message: err.message };
  }
}
function procureSendWarehouseReminderByRow(payload) {
  try {
    var row = parseInt(payload && payload.rowIndex, 10);
    if (!row || row <= 1) throw new Error("rowIndex không hợp lệ");

    var meta = procureGetRowMeta_(row);
    if (!meta.maDh) throw new Error("Không tìm thấy MA_DH.");
    if (!isDaNhapKho_(meta.nhapKho)) {
      throw new Error('Chỉ gửi nhắc xuất kho khi NHAP_KHO = "Đã nhập kho".');
    }

    var res = sendActionOne("wh_remind", meta.maDh, payload && payload.extraCc || "");
    try { markNhacXuatKho_(meta.maDh); } catch (_) {}

    return {
      success: true,
      message: "Đã gửi nhắc xuất kho.",
      data: res
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureGetLineDetail(rowIndex) {
  try {
    return {
      success: true,
      data: procureGetRowMeta_(rowIndex)
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureRunLineAction(payload) {
  try {
    payload = payload || {};
    var action = String(payload.action || '').trim();

    // ── Cho phép gọi bằng idItem thay vì rowIndex (không phá vỡ code cũ) ──
    // Nếu payload có idItem mà chưa có rowIndex (hoặc rowIndex không hợp lệ),
    // tự resolve ra rowIndex hiện tại trước khi phân phối cho các hàm bên dưới.
    if (payload.idItem && !(parseInt(payload.rowIndex, 10) > 1)) {
      var resolvedRow = _findRowByIdItem_(payload.idItem);
      if (!resolvedRow) {
        return { success: false, message: 'Không tìm thấy dòng với ID_ITEM: ' + payload.idItem };
      }
      payload.rowIndex = resolvedRow;
    }

    if (action === 'upload_image') return procureUploadImageByRow(payload);
    if (action === 'clear_image') return procureClearImageByRow(payload);
    if (action === 'upload_quotation') return procureUploadQuotationByRow(payload);
    if (action === 'clear_quotation') return procureClearQuotationByRow(payload);
    if (action === 'create_code') return procureCreateItemCodeByRow(payload);
    if (action === 'push_warehouse') return procurePushToWarehouseByRow(payload);
    if (action === 'create_code_and_push') return procureCreateItemCodeAndPushByRow(payload);
    if (action === 'mark_handover_line') return procureMarkHandoverByRow(payload);
    if (action === 'mark_handover_order') return procureMarkHandoverByOrder(payload);
    if (action === 'mark_handover') return procureMarkHandoverByRow(payload); // fallback tương thích cũ
    if (action === 'wh_remind') return procureSendWarehouseReminderByRow(payload);
    if (action === 'quick_status_received') return procureMarkQuickStatus_(payload, 'received');
    if (action === 'quick_status_pay1')     return procureMarkQuickStatus_(payload, 'pay1');
    if (action === 'quick_status_pay2')     return procureMarkQuickStatus_(payload, 'pay2');
    if (action === 'quick_status_paid')     return procureMarkQuickStatus_(payload, 'paid');
    if (action === 'record_payment')        return procureRecordPayment_(payload);
    if (action === 'record_payment_full')   return procureRecordPaymentFull_(payload);
    if (action === 'update_tien_trinh')     return procureUpdateTienTrinh_(payload);
    if (action === 'add_line')              return procureAddLineToOrder_(payload);
    if (action === 'delete_line')           return procureDeleteLineFromOrder_(payload);

    return { success: false, message: 'Action không hợp lệ: ' + action };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/************************************************************
 * SUPPLIER DETAIL / SAVE FOR PROCUREOS
 ************************************************************/
function procureGetSupplierDetail_(name){
  try {
    var supplierName = String(name || '').trim();
    if (!supplierName) throw new Error('Thiếu tên NCC');

    var req = procureListRequests({});
    var sup = procureListSuppliers();

    var supItem = ((sup.data && sup.data.records) || []).find(function(x){
      return String(x.name || '').trim() === supplierName;
    }) || null;

    var items = [];
    ((req.data && req.data.records) || []).forEach(function(order){
      (order.lines || []).forEach(function(line){
        if (String(line.ncc || '').trim() === supplierName) {
          items.push({
            maDh: order.id || '',
            project: order.project || order.title || '',
            tenHang: line.tenHang || '',
            amount: Number(line.tongTien || 0),
            soPr: line.soPr || '',
            maHang: line.maHang || ''
          });
        }
      });
    });

    var nccData = procureReadSupplierSheetRow_(supplierName);

    return {
      success: true,
      data: {
        name: supplierName,
        masterContract: (nccData && nccData.masterContract) || (supItem && supItem.masterContract) || '',
        orders: (supItem && supItem.orders) || 0,
        spend: (supItem && supItem.spend) || 0,
        itemCount: (supItem && supItem.itemCount) || 0,
        taxCode: (nccData && nccData.taxCode) || '',
        address: (nccData && nccData.address) || '',
        representative: (nccData && nccData.representative) || '',
        phone: (nccData && nccData.phone) || '',
        email: (nccData && nccData.email) || '',
        bankName: (nccData && nccData.bankName) || '',
        bankAccount: (nccData && nccData.bankAccount) || '',
        bankBranch: (nccData && nccData.bankBranch) || '',
        items: items.sort(function(a,b){ return Number(b.amount||0) - Number(a.amount||0); })
      }
    };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

function procureReadSupplierSheetRow_(supplierName){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('NCC');
  if (!sh) return null;

  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return null;

  var headers = vals[0].map(function(x){ return String(x || '').trim().toUpperCase(); });
  var map = {};
  headers.forEach(function(h, i){ map[h] = i; });

  for (var i = 1; i < vals.length; i++) {
    var row = vals[i];
    var name = String(row[map['NCC']] || row[map['TEN_CONG_TY']] || '').trim();
    if (name === supplierName) {
      return {
        rowIndex: i + 1,
        name: name,
        taxCode: row[map['MA_SO_THUE']] || '',
        address: row[map['DIA_CHI']] || '',
        representative: row[map['NGUOI_DAI_DIEN']] || '',
        phone: row[map['SO_DIEN_THOAI']] || '',
        email: row[map['EMAIL']] || '',
        bankName: row[map['NGAN_HANG']] || '',
        bankAccount: row[map['SO_TAI_KHOAN']] || '',
        bankBranch: row[map['CHI_NHANH_NGAN_HANG']] || '',
        masterContract: row[map['MASTER_CONTRACT']] || ''
      };
    }
  }
  return null;
}

function procureSaveSupplier_(payload){
  try {
    payload = payload || {};
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('DM_NCC');
    if (!sh) throw new Error('Không tìm thấy sheet NCC');

    var headers = _headers_(sh).map(function(x){ return String(x || '').trim().toUpperCase(); });
    var H = {};
    headers.forEach(function(h, i){ H[h] = i + 1; });

    var required = [
      'NCC','MA_SO_THUE','DIA_CHI','NGUOI_DAI_DIEN','SO_DIEN_THOAI',
      'EMAIL','NGAN_HANG','SO_TAI_KHOAN','CHI_NHANH_NGAN_HANG','MASTER_CONTRACT'
    ];

    required.forEach(function(col){
      if (!H[col]) {
        sh.getRange(1, sh.getLastColumn() + 1).setValue(col);
        H[col] = sh.getLastColumn();
      }
    });

    var existing = procureReadSupplierSheetRow_(payload.originalName || payload.name || '');
    var rowIndex = existing ? existing.rowIndex : (sh.getLastRow() + 1);

    sh.getRange(rowIndex, H['NCC']).setValue(payload.name || '');
    sh.getRange(rowIndex, H['MA_SO_THUE']).setValue(payload.taxCode || '');
    sh.getRange(rowIndex, H['DIA_CHI']).setValue(payload.address || '');
    sh.getRange(rowIndex, H['NGUOI_DAI_DIEN']).setValue(payload.representative || '');
    sh.getRange(rowIndex, H['SO_DIEN_THOAI']).setValue(payload.phone || '');
    sh.getRange(rowIndex, H['EMAIL']).setValue(payload.email || '');
    sh.getRange(rowIndex, H['NGAN_HANG']).setValue(payload.bankName || '');
    sh.getRange(rowIndex, H['SO_TAI_KHOAN']).setValue(payload.bankAccount || '');
    sh.getRange(rowIndex, H['CHI_NHANH_NGAN_HANG']).setValue(payload.bankBranch || '');
    sh.getRange(rowIndex, H['MASTER_CONTRACT']).setValue(payload.masterContract || '');

    return {
      success: true,
      message: 'Đã lưu thông tin NCC',
      data: { rowIndex: rowIndex }
    };
  } catch (err) {
    return { success:false, message:err.message };
  }
}
/************************************************************
 * ITEM DETAIL FOR PROCUREOS
 ************************************************************/
function procureGetItemDetail_(rowIndex){
  try {
    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var row = parseInt(rowIndex, 10);
    if (!row || row <= 1) throw new Error('rowIndex không hợp lệ');

    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){
      H[String(h || '').trim().toUpperCase()] = i + 1;
    });

    var vals = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];

    function g(name){
      return H[name] ? vals[H[name] - 1] : '';
    }
        var vatPercent = pur_parseVatPercent_(g('VAT'));
      var sl = Number(g('SO_LUONG') || 0);
      var dg = Number(g('DON_GIA') || 0);
      var thanhTienCalc = sl * dg;
      var tienThueCalc = thanhTienCalc * (vatPercent / 100);
      var tongTienCalc = thanhTienCalc + tienThueCalc;
    return {
      success: true,
      data: {
        rowIndex: row,
        maDh: String(g('MA_DH') || '').trim(),
        loaiHH: String(g('LOAI_HH') || '').trim(),
        tenHang: String(g('TEN_HANG') || '').trim(),
        moTaNgan: String(g('MO_TA_NGAN') || '').trim(),
        soLuong: g('SO_LUONG'),
        donGia: Number(g('DON_GIA') || 0),
        vat: vatPercent,
        thanhTien: thanhTienCalc,
        tienThue: tienThueCalc,
        tongTien: tongTienCalc,
        dvt: String(g('DVT') || '').trim(),
        fileBg: String(g('FILE_BG') || '').trim(),
        thietKe: String(g('THIET_KE') || '').trim(),
        ghiChu: String(g('GHI_CHU') || '').trim(),
        ngayThue: String(g('NGAY_THUE') || '').trim(),
        ngayTra: String(g('NGAY_TRA') || '').trim(),
        soPr: String(g('SO_PR') || '').trim(),
        ncc: String(g('NCC') || '').trim(),
        masterContract: String(g('MASTER_CONTRACT') || '').trim(),
        imageUrl: String(g('IMAGE_URL') || '').trim(),
        driveFileId: String(g('DRIVE_FILE_ID') || '').trim(),
        maHang: String(g('MA_HANG') || '').trim(),
        nhapKho: String(g('NHAP_KHO') || '').trim(),
        tienTrinh: String(g('TIEN_TRINH') || '').trim(),
        diemNhan: String(g('DIEM_NHAN') || '').trim(),
        ngayYc: String(g('NGAY_YC') || '').trim(),
        ngayNhan: String(g('NGAY_NHAN') || '').trim(),
        email: String(g('EMAIL') || '').trim(),
        ten: String(g('TEN') || '').trim(),
        team: String(g('TEAM') || '').trim(),
        tenDuAn: String(g('TEN_DU_AN') || '').trim(),
        hangMuc: String(g('HANG_MUC') || '').trim()
      }
    };
  } catch (err) {
    return { success:false, message:err.message };
  }
}
function procureUpdateRowByIndex(payload) {
  try {
    payload = payload || {};
    var rowIndex = parseInt(payload.rowIndex, 10);
    if (!rowIndex || rowIndex <= 1) {
      throw new Error("rowIndex không hợp lệ");
    }

    var data = payload.data || {};
    return updateRowInline(
      { rowIndex: rowIndex },
      data
    );
  } catch (err) {
    return { success: false, message: err.message };
  }
}
function procureSaveContractMeta(payload) {
  try {
    payload = payload || {};
    var maDh = String(payload.maDh || '').trim();
    var nccGroups = payload.nccGroups || [];
    if (!maDh) throw new Error('Thiếu mã đơn hàng');
    if (!nccGroups.length) throw new Error('Không có dữ liệu');

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    if (!sh) throw new Error('Không tìm thấy sheet DATA');

    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i) {
      var k = String(h || '').trim().toUpperCase();
      if (k) H[k] = i + 1;
    });

    var NCC_COLS = {
      LY_DO_CHON: 'lyDoChon', HINH_THUC_TT: 'hinhThucTt', THOI_HAN_TT: 'thoiHanTt',
      SO_HOP_DONG: 'soHopDong', NGAY_KY_HD: 'ngayKyHd', VENDOR_NO: 'vendorNo'
    };

    var written = 0, warnings = [];
    nccGroups.forEach(function(group) {
      if (!group || !group.ncc) return;
      (group.lines || []).forEach(function(lineData) {
        var row = parseInt(lineData.rowIndex, 10);
        if (!row || row <= 1) { warnings.push('row invalid: ' + lineData.rowIndex); return; }

        Object.keys(NCC_COLS).forEach(function(col) {
          if (!H[col]) return;
          var val = String(group[NCC_COLS[col]] || '').trim();
          if (col === 'NGAY_KY_HD' && val) {
            var m = val.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (m) val = new Date(+m[3], +m[2]-1, +m[1]);
          }
          sh.getRange(row, H[col]).setValue(val);
        });

        var ck = Number(lineData.chietKhau || 0);
        if (H['CHIET_KHAU']) sh.getRange(row, H['CHIET_KHAU']).setValue(ck || '');
        if (H['CHIET_KHAU_PCT'] && ck > 0) {
          var tt = H['TONG_TIEN'] ? Number(sh.getRange(row, H['TONG_TIEN']).getValue() || 0) : 0;
          if (tt > 0) sh.getRange(row, H['CHIET_KHAU_PCT']).setValue(Math.round(ck/tt*10000)/100);
        }
        written++;
      });
    });

    try { if (typeof clearTrackingCache_ === 'function') clearTrackingCache_(maDh); } catch(e) {}
    return { success: true, message: 'Đã lưu HĐ & chiết khấu cho ' + written + ' dòng',
             data: { written: written, warnings: warnings } };
  } catch(err) {
    Logger.log('procureSaveContractMeta ERROR: ' + err);
    return { success: false, message: err.message };
  }
}

function procureGetProgressOptions() {
  return {
    success: true,
    data: [
      "Chờ xử lý",
      "Đang xử lý",
      "Đang làm mẫu",
      "Đã báo giá",
      "Đã đặt hàng",
      "Đã nhận hàng",
      "Đã thanh toán",
      "Hoàn thành"
    ]
  };
}

function procureUpdateLineProgress(payload) {
  try {
    payload = payload || {};
    var rowIndex = parseInt(payload.rowIndex, 10);
    var tienTrinh = String(payload.tienTrinh || "").trim();

    if (!rowIndex || rowIndex <= 1) {
      throw new Error("rowIndex không hợp lệ");
    }
    if (!tienTrinh) {
      throw new Error("Thiếu trạng thái tiến trình");
    }

    var res = updateRowInline(
      { rowIndex: rowIndex },
      { TIEN_TRINH: tienTrinh }
    );

    if (!res || res.success === false) {
      return res || { success: false, message: "Cập nhật trạng thái thất bại" };
    }

    try {
      var meta = procureGetRowMeta_(rowIndex);
      var sh = _getSheet_(CONFIG.SHEET_DATA);
      var headers = _headers_(sh);
      var H = {};
      headers.forEach(function (h, i) {
        H[String(h || "").trim().toUpperCase()] = i + 1;
      });

      if (H["NHAP_KHO"]) {
        if (/đã nhận hàng|da nhan hang/i.test(tienTrinh)) {
          sh.getRange(rowIndex, H["NHAP_KHO"]).setValue("Đã nhập kho");
        }
      }

      if (typeof syncSelectedRowToItemProgress_ === "function") {
        syncSelectedRowToItemProgress_(rowIndex);
      }
      if (typeof clearTrackingCache_ === "function" && meta.maDh) {
        clearTrackingCache_(meta.maDh);
      }
    } catch (_) {}

    return {
      success: true,
      message: "Đã cập nhật tiến trình mặt hàng",
      data: {
        rowIndex: rowIndex,
        tienTrinh: tienTrinh
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/************************************************************
 * MAINMERGED_ADDITIONS.gs
 * COPY PASTE PHẦN NÀY VÀO CUỐI FILE MainMerged.gs
 *
 * Gồm:
 *   1. sendActionForSelectedLines  — gửi email theo rowIndex list
 *   2. procureCreateContractFromTemplate — tạo HĐ từ Google Docs
 *   3. procureGetOrderNccLines     — lấy NCC/lines cho tab Tạo HĐ
 *
 * KHÔNG sửa bất kỳ hàm nào đã có trong MainMerged.gs
 ************************************************************/

// ══════════════════════════════════════════════════════════════
//  PHẦN BỔ SUNG 1: sendActionForSelectedLines (backend wrapper)
//  Alias công khai → gọi từ frontend qua google.script.run
// ══════════════════════════════════════════════════════════════
/**
 * Gửi action email cho danh sách rowIndex.
 * Giữ backward compat: sendActionOne() KHÔNG đổi.
 *
 * @param {string}   action   'confirm'|'handover'|'survey'|'wh_remind'
 * @param {number[]} rows     mảng rowIndex (1-based)
 * @param {string}   extraCc  CC bổ sung
 */
function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action  = String(action  || '').trim();
    rows    = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();

    if (!action)     return { success: false, message: 'Thiếu action' };
    if (!rows.length)return { success: false, message: 'Không có dòng được chọn' };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    var results = [];

    rows.forEach(function(rowIndex) {
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1) {
        results.push({ rowIndex: ri, ok: false, message: 'rowIndex không hợp lệ' });
        return;
      }
      try {
        var vals = sh.getRange(ri, 1, 1, sh.getLastColumn()).getValues()[0];
        var ma = H['MA_DH'] ? String(vals[H['MA_DH'] - 1] || '').trim() : '';
        if (!ma) {
          results.push({ rowIndex: ri, ok: false, message: 'Không xác định được MA_DH' });
          return;
        }
        // Dùng lại sendActionOne để đảm bảo backward compat
        sendActionOne(action, ma, extraCc);
        results.push({ rowIndex: ri, maDh: ma, ok: true, message: 'Đã gửi' });
      } catch(lineErr) {
        results.push({ rowIndex: ri, ok: false, message: lineErr.message });
      }
    });

    var okCount   = results.filter(function(r){ return r.ok;  }).length;
    var failCount = results.filter(function(r){ return !r.ok; }).length;

    return {
      success: true,
      message: 'Xử lý ' + rows.length + ' dòng: ' + okCount + ' OK, ' + failCount + ' lỗi',
      results: results
    };
  } catch(err) {
    return { success: false, message: err.message };
  }
}

// NOTE: procureCreateContractFromTemplate is defined in Procureos_api_bridge.gs
// Do NOT redefine it here to avoid overriding the bridge version.

// ══════════════════════════════════════════════════════════════
//  PHẦN BỔ SUNG 3: procureGetOrderNccLines
//  Lấy danh sách NCC + lines cho 1 đơn hàng (dùng trong tab Tạo HĐ)
// ══════════════════════════════════════════════════════════════
function procureGetOrderNccLines(maDh) {
  try {
    maDh = String(maDh || '').trim();
    if (!maDh) return { success: false, message: 'Thiếu maDh' };

    var sh      = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    var lr = sh.getLastRow();
    if (lr < 2) return { success: true, data: { nccList: [] } };

    var vals = sh.getRange(2, 1, lr - 1, sh.getLastColumn()).getValues();
    var nccMap = {};

    vals.forEach(function(row, i) {
      var rowMa = H['MA_DH'] ? String(row[H['MA_DH'] - 1] || '').trim() : '';
      if (rowMa !== maDh) return;
      var rowDaXoa = H['DA_XOA'] ? String(row[H['DA_XOA'] - 1] || '').trim().toUpperCase() : '';
      if (rowDaXoa === 'TRUE') return;

      var nccName  = H['NCC']       ? String(row[H['NCC']       - 1] || '').trim() : '';
      var tenHang  = H['TEN_HANG']  ? String(row[H['TEN_HANG']  - 1] || '').trim() : '';
      var soLuong  = H['SO_LUONG']  ? Number(row[H['SO_LUONG']  - 1] || 0) : 0;
      var tongTien = H['TONG_TIEN'] ? Number(row[H['TONG_TIEN'] - 1] || 0) : 0;
      var soHd     = H['SO_HOP_DONG'] ? String(row[H['SO_HOP_DONG'] - 1] || '').trim() : '';

      if (!nccName) nccName = '(Chưa có NCC)';

      if (!nccMap[nccName]) {
        nccMap[nccName] = { ncc: nccName, lines: [], total: 0, soHopDong: '' };
      }
      nccMap[nccName].lines.push({
        rowIndex: i + 2,
        tenHang:  tenHang,
        soLuong:  soLuong,
        tongTien: tongTien
      });
      nccMap[nccName].total += tongTien;
      if (!nccMap[nccName].soHopDong && soHd) nccMap[nccName].soHopDong = soHd;
    });

    return {
      success: true,
      data: { nccList: Object.values(nccMap) }
    };
  } catch(err) {
    return { success: false, message: err.message };
  }
}
/************************************************************
 * MAINMERGED_ADDITIONS.gs
 * COPY PASTE PHẦN NÀY VÀO CUỐI FILE MainMerged.gs
 *
 * Gồm:
 *   1. sendActionForSelectedLines  — gửi email theo rowIndex list
 *   2. procureCreateContractFromTemplate — tạo HĐ từ Google Docs
 *   3. procureGetOrderNccLines     — lấy NCC/lines cho tab Tạo HĐ
 *
 * KHÔNG sửa bất kỳ hàm nào đã có trong MainMerged.gs
 ************************************************************/

// ══════════════════════════════════════════════════════════════
//  PHẦN BỔ SUNG 1: sendActionForSelectedLines (backend wrapper)
//  Alias công khai → gọi từ frontend qua google.script.run
// ══════════════════════════════════════════════════════════════
/**
 * Gửi action email cho danh sách rowIndex.
 * Giữ backward compat: sendActionOne() KHÔNG đổi.
 *
 * @param {string}   action   'confirm'|'handover'|'survey'|'wh_remind'
 * @param {number[]} rows     mảng rowIndex (1-based)
 * @param {string}   extraCc  CC bổ sung
 */
function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action  = String(action  || '').trim();
    rows    = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();

    if (!action)     return { success: false, message: 'Thiếu action' };
    if (!rows.length)return { success: false, message: 'Không có dòng được chọn' };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    var results = [];

    rows.forEach(function(rowIndex) {
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1) {
        results.push({ rowIndex: ri, ok: false, message: 'rowIndex không hợp lệ' });
        return;
      }
      try {
        var vals = sh.getRange(ri, 1, 1, sh.getLastColumn()).getValues()[0];
        var ma = H['MA_DH'] ? String(vals[H['MA_DH'] - 1] || '').trim() : '';
        if (!ma) {
          results.push({ rowIndex: ri, ok: false, message: 'Không xác định được MA_DH' });
          return;
        }
        // Dùng lại sendActionOne để đảm bảo backward compat
        sendActionOne(action, ma, extraCc);
        results.push({ rowIndex: ri, maDh: ma, ok: true, message: 'Đã gửi' });
      } catch(lineErr) {
        results.push({ rowIndex: ri, ok: false, message: lineErr.message });
      }
    });

    var okCount   = results.filter(function(r){ return r.ok;  }).length;
    var failCount = results.filter(function(r){ return !r.ok; }).length;

    return {
      success: true,
      message: 'Xử lý ' + rows.length + ' dòng: ' + okCount + ' OK, ' + failCount + ' lỗi',
      results: results
    };
  } catch(err) {
    return { success: false, message: err.message };
  }
}


// ══════════════════════════════════════════════════════════════
//  PHẦN BỔ SUNG 3: procureGetOrderNccLines
//  Lấy danh sách NCC + lines cho 1 đơn hàng (dùng trong tab Tạo HĐ)
// ══════════════════════════════════════════════════════════════
function procureGetOrderNccLines(maDh) {
  try {
    maDh = String(maDh || '').trim();
    if (!maDh) return { success: false, message: 'Thiếu maDh' };

    var sh      = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    var lr = sh.getLastRow();
    if (lr < 2) return { success: true, data: { nccList: [] } };

    var vals = sh.getRange(2, 1, lr - 1, sh.getLastColumn()).getValues();
    var nccMap = {};

    vals.forEach(function(row, i) {
      var rowMa = H['MA_DH'] ? String(row[H['MA_DH'] - 1] || '').trim() : '';
      if (rowMa !== maDh) return;
      var rowDaXoa = H['DA_XOA'] ? String(row[H['DA_XOA'] - 1] || '').trim().toUpperCase() : '';
      if (rowDaXoa === 'TRUE') return;

      var nccName  = H['NCC']       ? String(row[H['NCC']       - 1] || '').trim() : '';
      var tenHang  = H['TEN_HANG']  ? String(row[H['TEN_HANG']  - 1] || '').trim() : '';
      var soLuong  = H['SO_LUONG']  ? Number(row[H['SO_LUONG']  - 1] || 0) : 0;
      var tongTien = H['TONG_TIEN'] ? Number(row[H['TONG_TIEN'] - 1] || 0) : 0;
      var soHd     = H['SO_HOP_DONG'] ? String(row[H['SO_HOP_DONG'] - 1] || '').trim() : '';

      if (!nccName) nccName = '(Chưa có NCC)';

      if (!nccMap[nccName]) {
        nccMap[nccName] = { ncc: nccName, lines: [], total: 0, soHopDong: '' };
      }
      var _donGia = H['DON_GIA']  ? Number(row[H['DON_GIA']  - 1] || 0) : 0;
      var _vatRaw = H['VAT']      ? row[H['VAT'] - 1]                      : '';
      var _vatPct = (function(v){
        var s = String(v||'').replace('%','').trim();
        var n = Number(s);
        if (!isFinite(n)||!n) return 0;
        return n > 1 ? n : n * 100;
      })(_vatRaw);

      nccMap[nccName].lines.push({
        rowIndex: i + 2,
        tenHang:  tenHang,
        soLuong:  soLuong,
        donGia:   _donGia,
        vat:      _vatPct,
        tongTien: tongTien
      });
      nccMap[nccName].total += tongTien;
      if (!nccMap[nccName].soHopDong && soHd) nccMap[nccName].soHopDong = soHd;
    });

    return {
      success: true,
      data: { nccList: Object.values(nccMap) }
    };
  } catch(err) {
    return { success: false, message: err.message };
  }
}

// ══════════════════════════════════════════════════════════════
//  OVERRIDE: procureGetOrderNccLines + procureReadSupplierSheetRow_
//  Đảm bảo trả về đầy đủ field cho tab Tạo HĐ
// ══════════════════════════════════════════════════════════════
/**
 * Wrapper đọc NCC từ sheet NCC — trả về đầy đủ kể cả CHUC_VU_DAI_DIEN_NCC
 * Gọi sau khi procureReadSupplierSheetRow_ đã được định nghĩa trong MainMerged
 */
function procureReadSupplierFull_(supplierName) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    // Thử sheet NCC trước, fallback DM_NCC
    var sh = ss.getSheetByName('NCC') || ss.getSheetByName('DM_NCC');
    if (!sh) return null;

    var vals = sh.getDataRange().getValues();
    if (vals.length < 2) return null;

    var headers = vals[0].map(function(x){ return String(x||'').trim().toUpperCase(); });
    var map = {};
    headers.forEach(function(h,i){ map[h]=i; });

    for (var i = 1; i < vals.length; i++) {
      var row = vals[i];
      var name = String(
        (map['NCC']        != null ? row[map['NCC']]        : '') ||
        (map['TEN_CONG_TY']!= null ? row[map['TEN_CONG_TY']]: '') || ''
      ).trim();

      if (name === String(supplierName||'').trim()) {
        return {
          rowIndex:       i + 1,
          name:           name,
          taxCode:        map['MA_SO_THUE']           != null ? String(row[map['MA_SO_THUE']]           || '') : '',
          address:        map['DIA_CHI']               != null ? String(row[map['DIA_CHI']]               || '') : '',
          representative: map['NGUOI_DAI_DIEN']        != null ? String(row[map['NGUOI_DAI_DIEN']]        || '') : '',
          chucVu:         map['CHUC_VU_DAI_DIEN_NCC']  != null ? String(row[map['CHUC_VU_DAI_DIEN_NCC']]  || '')
                        : map['CHUC_VU']               != null ? String(row[map['CHUC_VU']]               || '') : '',
          phone:          map['SO_DIEN_THOAI']         != null ? String(row[map['SO_DIEN_THOAI']]         || '') : '',
          email:          map['EMAIL']                 != null ? String(row[map['EMAIL']]                 || '') : '',
          bankName:       map['NGAN_HANG']             != null ? String(row[map['NGAN_HANG']]             || '') : '',
          bankAccount:    map['SO_TAI_KHOAN']          != null ? String(row[map['SO_TAI_KHOAN']]          || '') : '',
          bankBranch:     map['CHI_NHANH_NGAN_HANG']   != null ? String(row[map['CHI_NHANH_NGAN_HANG']]   || '') : '',
          masterContract: map['MASTER_CONTRACT']       != null ? String(row[map['MASTER_CONTRACT']]       || '') : ''
        };
      }
    }
    return null;
  } catch(err) {
    Logger.log('procureReadSupplierFull_ error: ' + err.message);
    return null;
  }
}

/**
 * Public wrapper — override procureGetSupplierDetail để trả về chucVu
 */
function procureGetSupplierDetail(name) {
  try {
    // Lấy từ function gốc
    var base = typeof procureGetSupplierDetail_ === 'function'
      ? procureGetSupplierDetail_(name)
      : { success: false, message: 'Missing procureGetSupplierDetail_' };

    if (!base || !base.success) return base;

    // Bổ sung chucVu từ full reader
    var full = procureReadSupplierFull_(name);
    if (full && full.chucVu) {
      base.data.chucVu = full.chucVu;
    }

    return base;
  } catch(err) {
    return { success: false, message: err.message };
  }
}

/************************************************************
 * PROCUREOS MAIL CENTER LINE-BASED PATCH — UI EMAIL 100% GIỮ NGUYÊN
 * Mục tiêu:
 *  - Không thay đổi buildEmailCard / CTA / layout email cũ.
 *  - Chỉ lọc dữ liệu hàng hóa theo rowIndex khi gửi từ ProcureOS Mail Center.
 *  - Nếu không có rowIndex filter thì toàn bộ flow email cũ chạy như trước.
 ************************************************************/
var PROCUREOS_SELECTED_EMAIL_ROWS_ = null;

function procureosSetSelectedEmailRows_(rows) {
  PROCUREOS_SELECTED_EMAIL_ROWS_ = {};
  (Array.isArray(rows) ? rows : []).forEach(function(r) {
    var n = parseInt(r, 10);
    if (n && n > 1) PROCUREOS_SELECTED_EMAIL_ROWS_[n] = true;
  });
}

function procureosClearSelectedEmailRows_() {
  PROCUREOS_SELECTED_EMAIL_ROWS_ = null;
}

function procureosIsRowAllowedForEmail_(sheetRowIndex) {
  if (!PROCUREOS_SELECTED_EMAIL_ROWS_) return true;
  return PROCUREOS_SELECTED_EMAIL_ROWS_[parseInt(sheetRowIndex, 10)] === true;
}

/**
 * OVERRIDE CÓ CHỦ ĐÍCH: giữ nguyên output của buildVendorGroupedCards_ cũ,
 * chỉ thêm điều kiện lọc theo rowIndex khi PROCUREOS_SELECTED_EMAIL_ROWS_ đang được set.
 */
function collectVendorGroups_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return [];

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return [];

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;

  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;
  const idxLoai = H['loai_hh'] ? H['loai_hh'] - 1 : -1;
  const idxTenHang = H['ten_hang'] ? H['ten_hang'] - 1 : -1;
  const idxMoTa = H['mo_ta_ngan'] ? H['mo_ta_ngan'] - 1 : -1;
  const idxSL = H['so_luong'] ? H['so_luong'] - 1 : -1;
  const idxDonGia = H['don_gia'] ? H['don_gia'] - 1 : -1;
  const idxVat = H['vat'] ? H['vat'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxFile = H['file_bg'] ? H['file_bg'] - 1 : -1;
  const idxMc = H['master_contract'] ? H['master_contract'] - 1 : -1;
  const idxSoPr = H['so_pr'] ? H['so_pr'] - 1 : -1;
  const idxLinkPr =
    H['link_pr'] ? H['link_pr'] - 1 :
    H['pr_link'] ? H['pr_link'] - 1 :
    H['link pr'] ? H['link pr'] - 1 :
    -1;
  const idxLyDo = H['ly_do_chon'] ? H['ly_do_chon'] - 1 : -1;

  const idxHttt =
    H['hinh_thuc_tt'] ? H['hinh_thuc_tt'] - 1 :
    H['hinh_thuc_thanh_toan'] ? H['hinh_thuc_thanh_toan'] - 1 :
    H['thanh_toan'] ? H['thanh_toan'] - 1 :
    H['httt'] ? H['httt'] - 1 :
    -1;

  const map = {};

  for (let i = 1; i < all.length; i++) {
    const sheetRowIndex = i + 1;
    if (!procureosIsRowAllowedForEmail_(sheetRowIndex)) continue;

    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    const ncc = (idxNcc >= 0 ? String(row[idxNcc] || '').trim() : '') || 'Chưa cập nhật NCC';

    if (!map[ncc]) {
      map[ncc] = {
        ncc: ncc,
        total: 0,
        paymentText: 'Thanh toán 100% sau khi nhận hàng',
        isAdvance: false,
        fileBg: '',
        masterContract: '',
        soPr: '',
        linkPr: '',
        lyDoChon: '',
        items: []
      };
    }

    const tong = Number(idxTong >= 0 ? (row[idxTong] || 0) : 0);
    map[ncc].total += tong;

    if (!map[ncc].fileBg && idxFile >= 0) map[ncc].fileBg = String(row[idxFile] || '').trim();
    if (!map[ncc].masterContract && idxMc >= 0) map[ncc].masterContract = String(row[idxMc] || '').trim();
    if (!map[ncc].soPr && idxSoPr >= 0) map[ncc].soPr = String(row[idxSoPr] || '').trim();
    if (!map[ncc].linkPr && idxLinkPr >= 0) map[ncc].linkPr = String(row[idxLinkPr] || '').trim();
    if (!map[ncc].lyDoChon && idxLyDo >= 0) map[ncc].lyDoChon = String(row[idxLyDo] || '').trim();

    if (idxHttt >= 0 && row[idxHttt] !== '' && row[idxHttt] !== null && row[idxHttt] !== undefined) {
      const meta = getPaymentTermMeta_(row[idxHttt]);
      map[ncc].paymentText = meta.text || map[ncc].paymentText;
      map[ncc].isAdvance = !!meta.isAdvance;
    }

    map[ncc].items.push({
      loaiHH: idxLoai >= 0 ? String(row[idxLoai] || '').trim() : '',
      tenHang: idxTenHang >= 0 ? String(row[idxTenHang] || '').trim() : '',
      moTaNgan: idxMoTa >= 0 ? String(row[idxMoTa] || '').trim() : '',
      soLuong: idxSL >= 0 ? row[idxSL] : '',
      donGia: idxDonGia >= 0 ? row[idxDonGia] : '',
      vat: idxVat >= 0 ? row[idxVat] : '',
      tongTien: tong
    });
  }

  return Object.keys(map)
    .map(k => map[k])
    .sort((a, b) => (b.total || 0) - (a.total || 0));
}

/**
 * Gửi email theo đúng các dòng DATA đã chọn, nhưng dùng lại 100% UI email cũ.
 * Được Procureos_api_bridge gọi từ sendActionForSelectedLines().
 */
function sendActionOneForRows_(action, ma, selectedRows, extraCc) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) throw new Error('Không có dữ liệu trong DATA.');

  selectedRows = (Array.isArray(selectedRows) ? selectedRows : [])
    .map(function(r){ return parseInt(r, 10); })
    .filter(function(r){ return r && r > 1; });

  if (!selectedRows.length) throw new Error('Không có dòng hàng được chọn.');

  const cMa      = CONFIG.COL_MA;
  const cEmail   = CONFIG.COL_EMAIL;
  const cDuAn    = CONFIG.COL_TEN_DU_AN;
  const cTen     = CONFIG.COL_TEN_NGUOI_NHAN;
  const cNhapKho = CONFIG.COL_NHAP_KHO;
  const lastCol  = sh.getLastColumn();

  var firstRow = null;
  var validRows = [];

  selectedRows.forEach(function(rowIndex){
    if (rowIndex > lastRow) return;
    var vals = sh.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
    var rowMa = cMa ? String(vals[cMa - 1] || '').trim() : '';
    if (rowMa === String(ma || '').trim()) {
      validRows.push(rowIndex);
      if (!firstRow) firstRow = vals;
    }
  });

  if (!firstRow || !validRows.length) {
    throw new Error('Không tìm thấy dòng hợp lệ cho mã đơn ' + ma);
  }

  const email   = firstRow[cEmail - 1] || '';
  const duAn    = firstRow[cDuAn  - 1] || '';
  const toName  = cTen ? (firstRow[cTen - 1] || '') : '';
  const nhapKho = cNhapKho ? (firstRow[cNhapKho - 1] || '') : '';

  if (!email) throw new Error('Thiếu email trong dòng dữ liệu.');

  extraCc = extraCc || '';

  procureosSetSelectedEmailRows_(validRows);
  try {
    if (action === 'confirm') {
      guiEmailMoiXacNhan_(email, ma, duAn, toName, extraCc);
    } else if (action === 'handover') {
      guiEmailBanGiao_(email, ma, duAn, toName, extraCc);
    } else if (action === 'survey') {
      guiEmailDanhGia_(email, ma, duAn, toName, extraCc);
    } else if (action === 'wh_remind') {
      if (!cNhapKho) throw new Error('Thiếu cột NHAP_KHO trong sheet DATA.');
      if (!isDaNhapKho_(nhapKho)) {
        throw new Error('Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". (Giá trị hiện tại: "' + nhapKho + '")');
      }
      guiEmailNhacXuatKho_(email, ma, duAn, toName, nhapKho, extraCc);
    } else {
      throw new Error('Action không hợp lệ: ' + action);
    }
  } finally {
    procureosClearSelectedEmailRows_();
  }

  return {
    ok: true,
    ma: ma,
    email: email,
    duAn: duAn,
    toName: toName,
    rowIndexes: validRows
  };
}

/************************************************************
 * PROCUREOS PATCH 2604 v4 — GIỮ UI EMAIL 100%, CHỈ FIX LOGIC
 * 1) Tổng tiền tạm tính / số NCC / số mặt hàng chỉ tính theo dòng Mail Center đã chọn.
 * 2) Cho phép gửi lại nhiều lần từ ProcureOS Mail Center, không hỏi chặn gửi lại.
 * 3) Mỗi lần gửi xác nhận vẫn tự tăng nhãn Báo giá lần 1/2/3 theo lịch sử gửi.
 * 4) Không thay đổi buildEmailCard / CTA / layout email cũ.
 ************************************************************/

var PROCUREOS_SELECTED_EMAIL_ROWS_ = null;
var PROCUREOS_FORCE_NEW_EMAIL_ = false;

function procureosSetSelectedEmailRows_(rows) {
  PROCUREOS_SELECTED_EMAIL_ROWS_ = {};
  (Array.isArray(rows) ? rows : []).forEach(function(r) {
    var n = parseInt(r, 10);
    if (n && n > 1) PROCUREOS_SELECTED_EMAIL_ROWS_[n] = true;
  });
}

function procureosClearSelectedEmailRows_() {
  PROCUREOS_SELECTED_EMAIL_ROWS_ = null;
}

function procureosIsRowAllowedForEmail_(sheetRowIndex) {
  if (!PROCUREOS_SELECTED_EMAIL_ROWS_) return true;
  return PROCUREOS_SELECTED_EMAIL_ROWS_[parseInt(sheetRowIndex, 10)] === true;
}

function procureosGetSelectedEmailRowList_() {
  if (!PROCUREOS_SELECTED_EMAIL_ROWS_) return [];
  return Object.keys(PROCUREOS_SELECTED_EMAIL_ROWS_)
    .map(function(k){ return parseInt(k, 10); })
    .filter(function(n){ return n && n > 1; });
}

function procureosSafeFormatDate_(v) {
  if (!v) return '';
  try {
    if (typeof pur_formatDateForDisplay === 'function') return pur_formatDateForDisplay(v);
  } catch (_) {}
  try {
    if (v instanceof Date && !isNaN(v)) {
      return Utilities.formatDate(v, CONFIG.DATE_TZ || Session.getScriptTimeZone(), 'dd/MM/yyyy');
    }
  } catch (_) {}
  return String(v || '');
}

/**
 * OVERRIDE: Summary block xác nhận chỉ tính theo dòng đang được Mail Center chọn.
 * Khi không gửi từ ProcureOS Mail Center thì vẫn tính toàn bộ đơn như cũ.
 */
function buildOrderHeroStrip_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayNhanText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const sheetRowIndex = i + 1;
    if (!procureosIsRowAllowedForEmail_(sheetRowIndex)) continue;

    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(idxTong >= 0 ? (row[idxTong] || 0) : 0);

    if (!ngayNhanText && idxNgayNhan >= 0 && row[idxNgayNhan]) {
      ngayNhanText = procureosSafeFormatDate_(row[idxNgayNhan]);
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: 'track', orderId: maDon });

  return `
    <div style="margin:8px 0 14px 0;">
      <div style="
        border:1px solid #e5e7eb;
        border-radius:12px;
        overflow:hidden;
        background:#ffffff;
      ">
        <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Mã đơn hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${escapeHtml_(maDon)}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số NCC</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${vendorCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số mặt hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${itemCount}
              </div>
            </td>

            <td style="width:25%;padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#f8fbff;text-align:right;">
              <div style="font-size:11px;color:#2563eb;margin-bottom:4px;">Tổng tiền tạm tính</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">
                ${Number(total || 0).toLocaleString('vi-VN')}
              </div>
            </td>
          </tr>

          <tr>
            <td colspan="3" style="padding:11px 14px;font-size:12.5px;color:#475569;">
              ${ngayNhanText
                ? `<b style="color:#334155;">Ngày nhận dự kiến:</b> ${escapeHtml_(ngayNhanText)}`
                : `&nbsp;`}
            </td>
            <td style="padding:10px 14px;text-align:right;background:#ffffff;">
              <a href="${urlTrack}" target="_blank"
                style="
                  display:inline-block;
                  padding:8px 13px;
                  border-radius:10px;
                  background:#eff6ff;
                  color:#1d4ed8;
                  border:1px solid #bfdbfe;
                  text-decoration:none;
                  font-size:12.5px;
                  font-weight:700;
                ">
                Theo dõi đơn hàng
              </a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

/**
 * OVERRIDE: Handover summary cũng tính theo dòng đã chọn để đồng nhất với confirm.
 */
function buildHandoverHeroStrip_(maDon) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayThucNhan = H['ngay_thuc_nhan'] ? H['ngay_thuc_nhan'] - 1 : -1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayBanGiaoText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const sheetRowIndex = i + 1;
    if (!procureosIsRowAllowedForEmail_(sheetRowIndex)) continue;

    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(idxTong >= 0 ? (row[idxTong] || 0) : 0);

    if (!ngayBanGiaoText) {
      if (idxNgayThucNhan >= 0 && row[idxNgayThucNhan]) {
        ngayBanGiaoText = procureosSafeFormatDate_(row[idxNgayThucNhan]);
      } else if (idxNgayNhan >= 0 && row[idxNgayNhan]) {
        ngayBanGiaoText = procureosSafeFormatDate_(row[idxNgayNhan]);
      }
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: 'track', orderId: maDon });

  return `
    <div style="margin:8px 0 14px 0;">
      <div style="border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#ffffff;">
        <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13px;">
          <tr>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Mã đơn hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">${escapeHtml_(maDon)}</div>
            </td>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số NCC</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">${vendorCount}</div>
            </td>
            <td style="width:25%;padding:12px 14px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;background:#f8fafc;text-align:center;">
              <div style="font-size:11px;color:#64748b;margin-bottom:4px;">Số mặt hàng</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">${itemCount}</div>
            </td>
            <td style="width:25%;padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#f8fbff;text-align:right;">
              <div style="font-size:11px;color:#2563eb;margin-bottom:4px;">Tổng tiền tạm tính</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;line-height:1.3;">${Number(total || 0).toLocaleString('vi-VN')}</div>
            </td>
          </tr>
          <tr>
            <td colspan="3" style="padding:11px 14px;font-size:12.5px;color:#475569;">
              ${ngayBanGiaoText ? `<b style="color:#334155;">Ngày bàn giao:</b> ${escapeHtml_(ngayBanGiaoText)}` : `&nbsp;`}
            </td>
            <td style="padding:10px 14px;text-align:right;background:#ffffff;">
              <a href="${urlTrack}" target="_blank" style="display:inline-block;padding:8px 13px;border-radius:10px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;text-decoration:none;font-size:12.5px;font-weight:700;">Theo dõi đơn hàng</a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

/**
 * OVERRIDE: Gửi email. Khi gọi từ ProcureOS Mail Center thì luôn gửi được nhiều lần.
 * Không dùng hộp thoại xác nhận, không chặn gửi lại.
 */
function sendActionOneForRows_(action, ma, selectedRows, extraCc) {
  const sh = _getSheet_(CONFIG.SHEET_DATA);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) throw new Error('Không có dữ liệu trong DATA.');

  selectedRows = (Array.isArray(selectedRows) ? selectedRows : [])
    .map(function(r){ return parseInt(r, 10); })
    .filter(function(r){ return r && r > 1; });

  if (!selectedRows.length) throw new Error('Không có dòng hàng được chọn.');

  const cMa      = CONFIG.COL_MA;
  const cEmail   = CONFIG.COL_EMAIL;
  const cDuAn    = CONFIG.COL_TEN_DU_AN;
  const cTen     = CONFIG.COL_TEN_NGUOI_NHAN;
  const cNhapKho = CONFIG.COL_NHAP_KHO;
  const lastCol  = sh.getLastColumn();

  var firstRow = null;
  var validRows = [];

  selectedRows.forEach(function(rowIndex){
    if (rowIndex > lastRow) return;
    var vals = sh.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
    var rowMa = cMa ? String(vals[cMa - 1] || '').trim() : '';
    if (rowMa === String(ma || '').trim()) {
      validRows.push(rowIndex);
      if (!firstRow) firstRow = vals;
    }
  });

  if (!firstRow || !validRows.length) throw new Error('Không tìm thấy dòng hợp lệ cho mã đơn ' + ma);

  const email   = firstRow[cEmail - 1] || '';
  const duAn    = firstRow[cDuAn  - 1] || '';
  const toName  = cTen ? (firstRow[cTen - 1] || '') : '';
  const nhapKho = cNhapKho ? (firstRow[cNhapKho - 1] || '') : '';

  if (!email) throw new Error('Thiếu email trong dòng dữ liệu.');

  extraCc = extraCc || '';

  procureosSetSelectedEmailRows_(validRows);
  PROCUREOS_FORCE_NEW_EMAIL_ = true;
  try {
    if (action === 'confirm') {
      guiEmailMoiXacNhan_(email, ma, duAn, toName, extraCc);
    } else if (action === 'handover') {
      guiEmailBanGiao_(email, ma, duAn, toName, extraCc);
    } else if (action === 'survey') {
      guiEmailDanhGia_(email, ma, duAn, toName, extraCc);
    } else if (action === 'wh_remind') {
      if (!cNhapKho) throw new Error('Thiếu cột NHAP_KHO trong sheet DATA.');
      if (!isDaNhapKho_(nhapKho)) {
        throw new Error('Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". (Giá trị hiện tại: "' + nhapKho + '")');
      }
      guiEmailNhacXuatKho_(email, ma, duAn, toName, nhapKho, extraCc);
    } else {
      throw new Error('Action không hợp lệ: ' + action);
    }
  } finally {
    PROCUREOS_FORCE_NEW_EMAIL_ = false;
    procureosClearSelectedEmailRows_();
  }

  return { ok: true, ma: ma, email: email, duAn: duAn, toName: toName, rowIndexes: validRows };
}

/**
 * OVERRIDE: public function gọi từ ProcureOS App.
 * Gom các dòng theo MA_DH để mỗi mã đơn nhận 1 email, nội dung chỉ gồm các dòng đã chọn.
 */
function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action  = String(action || '').trim();
    rows    = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();

    if (!action) return { success: false, message: 'Thiếu action', results: [] };
    if (!rows.length) return { success: false, message: 'Không có dòng nào được chọn', results: [] };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i + 1; });
    if (!H.MA_DH) return { success: false, message: 'Sheet DATA thiếu cột MA_DH', results: [] };

    var grouped = {};
    rows.forEach(function(rowIndex) {
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1 || ri > sh.getLastRow()) return;
      var vals = sh.getRange(ri, 1, 1, sh.getLastColumn()).getValues()[0];
      var ma = String(vals[H.MA_DH - 1] || '').trim();
      if (!ma) return;
      if (!grouped[ma]) grouped[ma] = [];
      if (grouped[ma].indexOf(ri) < 0) grouped[ma].push(ri);
    });

    var results = [];
    Object.keys(grouped).forEach(function(ma) {
      var rowList = grouped[ma];
      try {
        var res = sendActionOneForRows_(action, ma, rowList, extraCc);
        results.push({ maDh: ma, rowIndexes: rowList, ok: true, message: 'Đã gửi ' + action + ' cho ' + rowList.length + ' dòng đã chọn', data: res });
      } catch (lineErr) {
        results.push({ maDh: ma, rowIndexes: rowList, ok: false, message: lineErr.message });
      }
    });

    var okCount = results.filter(function(r){ return r.ok; }).length;
    var failCount = results.length - okCount;

    return {
      success: failCount === 0,
      message: 'Đã xử lý ' + results.length + ' nhóm đơn: ' + okCount + ' thành công, ' + failCount + ' lỗi',
      results: results
    };
  } catch (err) {
    return { success: false, message: err.message, results: [] };
  }
}

/**
 * OVERRIDE: Khi PROCUREOS_FORCE_NEW_EMAIL_ = true, bỏ thread cũ để tránh lỗi gửi lần 2
 * và không bị phụ thuộc vào thread đã xóa / đã archive trong Gmail.
 */
function sendEmailToInThread_(thread, toEmail, subject, htmlBody, cc) {
  try {
    if (!PROCUREOS_FORCE_NEW_EMAIL_ && thread) {
      const last = thread.getMessages().slice(-1)[0];
      const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
      const headers = [
        `To: ${toEmail}`,
        cc ? `Cc: ${cc}` : null,
        `Subject: ${_encodeHeaderUTF8_(subject)}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/html; charset=UTF-8`,
        msgId ? `In-Reply-To: ${msgId}` : null,
        msgId ? `References: ${msgId}` : null
      ].filter(Boolean);
      const raw = headers.join('\r\n') + '\r\n\r\n' + htmlBody;
      const payload = { raw: Utilities.base64EncodeWebSafe(raw, true), threadId: thread.getId() };
      try {
        Gmail.Users.Messages.send(payload, 'me');
        return;
      } catch (_) {}
    }

    GmailApp.sendEmail(toEmail, subject, '', {
      htmlBody: htmlBody,
      cc: cc || '',
      name: FROM_NAME || 'Phòng Mua Hàng Garena VN'
    });
  } catch (err) {
    GmailApp.sendEmail(toEmail, subject, '', {
      htmlBody: htmlBody,
      cc: cc || '',
      name: FROM_NAME || 'Phòng Mua Hàng Garena VN'
    });
  }
}


/************************************************************
 * PROCUREOS FINAL PATCH 2604 v6 — GIỮ UI EMAIL 100%, CHỈ FIX LOGIC
 * - Mail Center gửi lại nhiều lần theo logic cũ: KHÔNG chặn gửi lại, KHÔNG ép tạo email mới.
 * - Gom theo MA_DH: 1 đơn = 1 email, nhưng nội dung chỉ gồm các dòng rowIndex đã chọn.
 * - CTA trong email mang theo rows=... để webapp phản hồi / bảng xác nhận chỉ trả về đúng dòng đã chọn.
 ************************************************************/

function procureosRowsCsv_() {
  if (!PROCUREOS_SELECTED_EMAIL_ROWS_) return '';
  return Object.keys(PROCUREOS_SELECTED_EMAIL_ROWS_)
    .map(function(k){ return parseInt(k, 10); })
    .filter(function(n){ return n && n > 1; })
    .sort(function(a,b){ return a-b; })
    .join(',');
}

function procureosParseRowsParam_(v) {
  return String(v || '')
    .split(/[,;\s]+/)
    .map(function(x){ return parseInt(x, 10); })
    .filter(function(n){ return n && n > 1; });
}

function procureosWithRowsFromEvent_(e, callback) {
  var rows = procureosParseRowsParam_((e && e.parameter && (e.parameter.rows || e.parameter.rowIndexes)) || '');
  if (rows.length) procureosSetSelectedEmailRows_(rows);
  try {
    return callback(rows);
  } finally {
    if (rows.length) procureosClearSelectedEmailRows_();
  }
}

// Override CTA: giữ nguyên giao diện nút, chỉ thêm rows + confirm=1 vào URL.
function buildConfirmCTA_(ma, email, tenDuAn){
  var params = { action:'xacnhan', ma:ma, email:email, tenDuAn:tenDuAn || '', confirm:'1' };
  var rowsCsv = procureosRowsCsv_();
  if (rowsCsv) params.rows = rowsCsv;
  var urlConfirm = makeURL_(params);
  return '<div style="text-align:center;margin:0;">' +
    buildPrimaryActionButton_('XÁC NHẬN ĐƠN', urlConfirm, 'confirm') +
    '</div>';
}

function buildRejectCTA_(ma, email, tenDuAn){
  var params = { action:'tuchoi', ma:ma, email:email, tenDuAn:tenDuAn || '', confirm:'1' };
  var rowsCsv = procureosRowsCsv_();
  if (rowsCsv) params.rows = rowsCsv;
  var url = makeURL_(params);
  return '<div style="text-align:center;margin:0;">' +
    '<a href="' + url + '" style="display:inline-block;min-width:120px;text-align:center;background:#ffffff;color:#dc2626;text-decoration:none;padding:14px 18px;border-radius:12px;border:1px solid #fca5a5;font-weight:700;font-size:14px;line-height:1.2;box-sizing:border-box;">TỪ CHỐI</a>' +
    '</div>';
}

function buildHandoverCTA_(ma, email, tenDuAn){
  var params = { action:'bangiao', ma:ma, email:email, tenDuAn:tenDuAn || '', confirm:'1' };
  var rowsCsv = procureosRowsCsv_();
  if (rowsCsv) params.rows = rowsCsv;
  var url = makeURL_(params);
  return '<div style="text-align:center;margin:0;">' +
    buildPrimaryActionButton_('XÁC NHẬN BÀN GIAO', url, 'handover') +
    '</div>';
}

function buildRatingCTA_(ma, email, tenDuAn){
  var rowsCsv = procureosRowsCsv_();
  var btns = [1,2,3,4,5].map(function(n){
    var params = { action:'danhgia', ma:ma, diem:n, email:email, tenDuAn:tenDuAn || '', confirm:'1' };
    if (rowsCsv) params.rows = rowsCsv;
    var url = makeURL_(params);
    return '<a href="' + url + '" style="display:inline-block;margin:0 4px 8px 4px;padding:8px 12px;border:1px solid #e5e7eb;border-radius:8px;text-decoration:none;color:#111827;">' + '⭐'.repeat(n) + ' <span style="opacity:.7">' + n + '/5</span></a>';
  }).join('');
  return '<div style="text-align:center;margin-top:8px;">' + btns + '</div>';
}

// Mail Center: gửi theo nhóm MA_DH, không chặn gửi lại, không ép Gmail tạo email mới.
function sendActionOneForRows_(action, ma, selectedRows, extraCc) {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var lastRow = sh.getLastRow();
  if (lastRow < 2) throw new Error('Không có dữ liệu trong DATA.');

  selectedRows = (Array.isArray(selectedRows) ? selectedRows : [])
    .map(function(r){ return parseInt(r, 10); })
    .filter(function(r){ return r && r > 1; });
  if (!selectedRows.length) throw new Error('Không có dòng hàng được chọn.');

  var cMa = CONFIG.COL_MA;
  var cEmail = CONFIG.COL_EMAIL;
  var cDuAn = CONFIG.COL_TEN_DU_AN;
  var cTen = CONFIG.COL_TEN_NGUOI_NHAN;
  var cNhapKho = CONFIG.COL_NHAP_KHO;
  var lastCol = sh.getLastColumn();
  var firstRow = null;
  var validRows = [];

  selectedRows.forEach(function(rowIndex){
    if (rowIndex > lastRow) return;
    var vals = sh.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
    var rowMa = cMa ? String(vals[cMa - 1] || '').trim() : '';
    if (rowMa === String(ma || '').trim()) {
      validRows.push(rowIndex);
      if (!firstRow) firstRow = vals;
    }
  });

  if (!firstRow || !validRows.length) throw new Error('Không tìm thấy dòng hợp lệ cho mã đơn ' + ma);

  var email = firstRow[cEmail - 1] || '';
  var duAn = firstRow[cDuAn - 1] || '';
  var toName = cTen ? (firstRow[cTen - 1] || '') : '';
  var nhapKho = cNhapKho ? (firstRow[cNhapKho - 1] || '') : '';
  if (!email) throw new Error('Thiếu email trong dòng dữ liệu.');
  extraCc = extraCc || '';

  procureosSetSelectedEmailRows_(validRows);
  try {
    // Không gọi confirmResendIfNeeded_ tại đây: Mail Center được phép gửi lại nhiều lần như logic ban đầu.
    // Không set PROCUREOS_FORCE_NEW_EMAIL_: dùng lại luồng gửi/thread hiện hữu, giảm lỗi quota do tạo email mới liên tục.
    if (action === 'confirm') {
      guiEmailMoiXacNhan_(email, ma, duAn, toName, extraCc);
    } else if (action === 'handover') {
      guiEmailBanGiao_(email, ma, duAn, toName, extraCc);
    } else if (action === 'survey') {
      guiEmailDanhGia_(email, ma, duAn, toName, extraCc);
    } else if (action === 'wh_remind') {
      if (!cNhapKho) throw new Error('Thiếu cột NHAP_KHO trong sheet DATA.');
      if (!isDaNhapKho_(nhapKho)) {
        throw new Error('Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". (Giá trị hiện tại: "' + nhapKho + '")');
      }
      guiEmailNhacXuatKho_(email, ma, duAn, toName, nhapKho, extraCc);
    } else {
      throw new Error('Action không hợp lệ: ' + action);
    }
  } finally {
    procureosClearSelectedEmailRows_();
  }

  return { ok:true, ma:ma, email:email, duAn:duAn, toName:toName, rowIndexes:validRows };
}

function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action = String(action || '').trim();
    rows = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();
    if (!action) return { success:false, message:'Thiếu action', results:[] };
    if (!rows.length) return { success:false, message:'Không có dòng nào được chọn', results:[] };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h || '').trim().toUpperCase()] = i + 1; });
    if (!H.MA_DH) return { success:false, message:'Sheet DATA thiếu cột MA_DH', results:[] };

    var grouped = {};
    rows.forEach(function(rowIndex){
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1 || ri > sh.getLastRow()) return;
      var vals = sh.getRange(ri, 1, 1, sh.getLastColumn()).getValues()[0];
      var ma = String(vals[H.MA_DH - 1] || '').trim();
      if (!ma) return;
      if (!grouped[ma]) grouped[ma] = [];
      if (grouped[ma].indexOf(ri) < 0) grouped[ma].push(ri);
    });

    var results = [];
    Object.keys(grouped).forEach(function(ma){
      var rowList = grouped[ma];
      try {
        var res = sendActionOneForRows_(action, ma, rowList, extraCc);
        results.push({ maDh:ma, rowIndexes:rowList, ok:true, message:'Đã gửi ' + action + ' cho ' + rowList.length + ' dòng đã chọn', data:res });
      } catch(err) {
        results.push({ maDh:ma, rowIndexes:rowList, ok:false, message:err && err.message ? err.message : String(err) });
      }
    });

    var okCount = results.filter(function(r){ return r.ok; }).length;
    var failCount = results.length - okCount;
    return { success: failCount === 0, message:'Đã xử lý ' + results.length + ' nhóm đơn: ' + okCount + ' thành công, ' + failCount + ' lỗi', results:results };
  } catch(err) {
    return { success:false, message:err.message, results:[] };
  }
}

/************************************************************
 * PROCUREOS FINAL PATCH 2604 v7 — GIỮ UI EMAIL 100%, CHỈ FIX LOGIC
 * 1) Gửi lại từ Mail Center không bị chặn bởi lịch sử gửi.
 * 2) Ưu tiên Gmail Advanced API để tránh lỗi GmailApp/MailApp premiumemail.
 * 3) Webapp phản hồi / xác nhận chỉ hiển thị đúng các dòng rowIndex đã chọn.
 * 4) Không thay đổi layout email / CTA / card UI gốc.
 ************************************************************/

function procureosV7HeaderSafe_(s) {
  return String(s || '').replace(/[\r\n]+/g, ' ').trim();
}

function procureosV7EmailHeader_(name, email) {
  email = procureosV7HeaderSafe_(email || (Session.getEffectiveUser().getEmail() || CONFIG.BOT_SENDER_EMAIL || ''));
  name = procureosV7HeaderSafe_(name || FROM_NAME || 'Phong Mua Hang Garena VN');
  try {
    return _encodeHeaderUTF8_(name) + (email ? ' <' + email + '>' : '');
  } catch (_) {
    return name + (email ? ' <' + email + '>' : '');
  }
}

function procureosV7SendByGmailApi_(thread, toEmail, subject, htmlBody, cc) {
  if (typeof Gmail === 'undefined' || !Gmail.Users || !Gmail.Users.Messages || !Gmail.Users.Messages.send) {
    throw new Error('Gmail Advanced Service chưa bật');
  }

  var msgId = '';
  if (thread) {
    try {
      var last = thread.getMessages().slice(-1)[0];
      msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id') || '') : '';
    } catch (_) {}
  }

  var fromEmail = Session.getEffectiveUser().getEmail() || CONFIG.BOT_SENDER_EMAIL || '';
  var headers = [
    'From: ' + procureosV7EmailHeader_(FROM_NAME || 'Phòng Mua Hàng Garena VN', fromEmail),
    'To: ' + procureosV7HeaderSafe_(toEmail),
    cc ? ('Cc: ' + procureosV7HeaderSafe_(cc)) : null,
    'Subject: ' + _encodeHeaderUTF8_(procureosV7HeaderSafe_(subject)),
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    msgId ? ('In-Reply-To: ' + msgId) : null,
    msgId ? ('References: ' + msgId) : null
  ].filter(Boolean);

  var raw = headers.join('\r\n') + '\r\n\r\n' + String(htmlBody || '');
  var payload = { raw: Utilities.base64EncodeWebSafe(raw, true) };
  if (thread) payload.threadId = thread.getId();
  Gmail.Users.Messages.send(payload, 'me');
}

/**
 * OVERRIDE CUỐI: gửi email nhiều lần được, ưu tiên Gmail API.
 * - Có thread: gửi vào thread bằng Gmail API.
 * - Không có thread: vẫn gửi mới bằng Gmail API.
 * - Chỉ fallback GmailApp khi Gmail API chưa bật / lỗi khác.
 */
function sendEmailToInThread_(thread, toEmail, subject, htmlBody, cc) {
  var apiErr = null;
  try {
    procureosV7SendByGmailApi_(thread, toEmail, subject, htmlBody, cc);
    return;
  } catch (errApi) {
    apiErr = errApi;
  }

  try {
    GmailApp.sendEmail(toEmail, subject, '', {
      htmlBody: htmlBody,
      cc: cc || '',
      name: FROM_NAME || 'Phòng Mua Hàng Garena VN'
    });
    return;
  } catch (errGmailApp) {
    var msg = String((errGmailApp && errGmailApp.message) || errGmailApp || '');
    if (/premiumemail|too many times|quota|quá nhiều/i.test(msg)) {
      throw new Error('Gmail báo vượt giới hạn gửi trong ngày (premiumemail). Đã thử Gmail API trước nhưng chưa gửi được. Kiểm tra đã bật Advanced Google services > Gmail API chưa. Chi tiết: ' + ((apiErr && apiErr.message) || msg));
    }
    throw errGmailApp;
  }
}

/**
 * OVERRIDE CUỐI: bảng phản hồi xác nhận chỉ lấy các dòng đã chọn khi URL có rows=...
 * Nếu không có rows thì giữ logic cũ: lấy toàn bộ đơn.
 */
function buildConfirmTableForWeb_(ma){
  try{
    const ss = (function(){ try { var _a=SpreadsheetApp.getActiveSpreadsheet(); var _id=String((PUR_BACKEND&&PUR_BACKEND.SPREADSHEET_ID)||''); if(!_id||_id===_a.getId()) return _a; try{return SpreadsheetApp.openById(_id);}catch(_){return _a;} } catch(_){} return SpreadsheetApp.openById(PUR_BACKEND.SPREADSHEET_ID||''); })();
    const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
    if (!sh) return '';

    const headers = _headers_(sh);
    const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
    if (lastRow < 2) return '';

    const cMa  = CONFIG.COL_MA || _findCol_(headers, ['mã đơn hàng','ma don hang','mã','ma','order code']);
    const cSL  = CONFIG.COL_SL || _findCol_(headers, ['số lượng','so luong','sl','qty','quantity']);
    const cGia = CONFIG.COL_DON_GIA || _findCol_(headers, ['đơn giá','don gia','unit price']);
    const cVAT = CONFIG.COL_VAT || _findCol_(headers, ['vat','thuế suất','thue suat','tax']);

    const heads = CONFIG.DETAIL_HEADERS || ['LOAI_HH','SO_LUONG','DON_GIA','VAT','TONG_TIEN','NCC','FILE_BG','MASTER_CONTRACT'];
    const idxMap = heads.map(function(h){ const col = _findCol_(headers, [h]); return col ? (col - 1) : null; });

    const values = sh.getRange(2,1,lastRow-1,lastCol).getValues();
    const rows = [];
    values.forEach(function(r, i){
      const sheetRowIndex = i + 2;
      if (!procureosIsRowAllowedForEmail_(sheetRowIndex)) return;
      if (String(r[cMa - 1]).trim() === String(ma).trim()) rows.push(r);
    });
    if (!rows.length) return '';

    let html = `<div style="overflow-x:auto"><table role="grid" cellspacing="0" cellpadding="0"
      style="width:100%;max-width:${CONFIG.EMAIL_MAX_WIDTH}px;margin:auto;border-collapse:collapse;
             font-family:Arial,Helvetica,sans-serif;font-size:13.5px;">`;

    html += `<thead><tr>${heads.map(function(h){
      const w = _colWidthFor_(h);
      return `<th style="padding:12px 14px;background:#f5f7fa;border:1px solid #eef0f3;border-bottom-color:#e5e7eb;
                       font-weight:600;text-align:${_isNumericCol_(h)?'right':'left'};
                       white-space:nowrap;width:${w}">${_displayLabel_(h)}</th>`;
    }).join('')}</tr></thead><tbody>`;

    rows.forEach(function(row){
      html += `<tr style="background:#fff">`;
      heads.forEach(function(h, j){
        let content = '';
        if (_normHeader_(h) === 'tổng tiền'){
          const sl  = cSL  ? row[cSL - 1]  : 0;
          const gia = cGia ? row[cGia - 1] : 0;
          const vat = cVAT ? row[cVAT - 1] : 0;
          content = _fmtVND_(_rowTotal_(sl, gia, vat));
        } else if (_normHeader_(h).includes('thuế') || _normHeader_(h) === 'vat' || _normHeader_(h) === 'vat (%)') {
          const vat = cVAT ? row[cVAT - 1] : 0;
          content = _fmtPct_(vat);
        } else {
          const srcIdx0 = idxMap[j];
          let val = (srcIdx0 != null) ? row[srcIdx0] : '';
          if (typeof val === 'number') val = _fmtVND_(val);
          if (['file bg','file_bg','master contract','master_contract'].indexOf(_normHeader_(h)) >= 0){
            const s = String(val || '').trim();
            if (/^https?:\/\//i.test(s)) {
              val = `<a href="${s}" target="_blank" style="display:inline-block;padding:6px 10px;border:1px solid #e5e7eb;border-radius:8px;text-decoration:none;font-size:13px;">Link</a>`;
            }
          }
          content = val ?? '';
        }
        const alignRight = _isNumericCol_(h);
        const w = _colWidthFor_(h);
        html += `<td style="padding:12px 14px;border-bottom:1px dashed #e5e7eb;
                           text-align:${alignRight?'right':'left'};vertical-align:top;
                           white-space:${alignRight?'nowrap':'normal'};width:${w}">${content}</td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table></div>`;
    return html;
  } catch(_){ return ''; }
}

/**
 * OVERRIDE CUỐI: Mail Center gửi theo nhóm mã đơn, không hỏi/chặn gửi lại.
 */
function sendActionOneForRows_(action, ma, selectedRows, extraCc) {
  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var lastRow = sh.getLastRow();
  if (lastRow < 2) throw new Error('Không có dữ liệu trong DATA.');

  selectedRows = (Array.isArray(selectedRows) ? selectedRows : [])
    .map(function(r){ return parseInt(r, 10); })
    .filter(function(r){ return r && r > 1; });
  if (!selectedRows.length) throw new Error('Không có dòng hàng được chọn.');

  var cMa = CONFIG.COL_MA;
  var cEmail = CONFIG.COL_EMAIL;
  var cDuAn = CONFIG.COL_TEN_DU_AN;
  var cTen = CONFIG.COL_TEN_NGUOI_NHAN;
  var cNhapKho = CONFIG.COL_NHAP_KHO;
  var lastCol = sh.getLastColumn();
  var firstRow = null;
  var validRows = [];

  selectedRows.forEach(function(rowIndex){
    if (rowIndex > lastRow) return;
    var vals = sh.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
    var rowMa = cMa ? String(vals[cMa - 1] || '').trim() : '';
    if (rowMa === String(ma || '').trim()) {
      validRows.push(rowIndex);
      if (!firstRow) firstRow = vals;
    }
  });

  if (!firstRow || !validRows.length) throw new Error('Không tìm thấy dòng hợp lệ cho mã đơn ' + ma);

  var email = firstRow[cEmail - 1] || '';
  var duAn = firstRow[cDuAn - 1] || '';
  var toName = cTen ? (firstRow[cTen - 1] || '') : '';
  var nhapKho = cNhapKho ? (firstRow[cNhapKho - 1] || '') : '';
  if (!email) throw new Error('Thiếu email trong dòng dữ liệu.');
  extraCc = extraCc || '';

  procureosSetSelectedEmailRows_(validRows);
  try {
    if (action === 'confirm') {
      guiEmailMoiXacNhan_(email, ma, duAn, toName, extraCc);
    } else if (action === 'handover') {
      guiEmailBanGiao_(email, ma, duAn, toName, extraCc);
    } else if (action === 'survey') {
      guiEmailDanhGia_(email, ma, duAn, toName, extraCc);
    } else if (action === 'wh_remind') {
      if (!cNhapKho) throw new Error('Thiếu cột NHAP_KHO trong sheet DATA.');
      if (!isDaNhapKho_(nhapKho)) {
        throw new Error('Chỉ gửi "Thông báo hàng đã nhập kho" khi NHAP_KHO đang là "Đã nhập kho". (Giá trị hiện tại: "' + nhapKho + '")');
      }
      guiEmailNhacXuatKho_(email, ma, duAn, toName, nhapKho, extraCc);
    } else {
      throw new Error('Action không hợp lệ: ' + action);
    }
  } finally {
    procureosClearSelectedEmailRows_();
  }

  return { ok:true, ma:ma, email:email, duAn:duAn, toName:toName, rowIndexes:validRows };
}

function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action = String(action || '').trim();
    rows = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();
    if (!action) return { success:false, message:'Thiếu action', results:[] };
    if (!rows.length) return { success:false, message:'Không có dòng nào được chọn', results:[] };

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h || '').trim().toUpperCase()] = i + 1; });
    if (!H.MA_DH) return { success:false, message:'Sheet DATA thiếu cột MA_DH', results:[] };

    var grouped = {};
    rows.forEach(function(rowIndex){
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1 || ri > sh.getLastRow()) return;
      var vals = sh.getRange(ri, 1, 1, sh.getLastColumn()).getValues()[0];
      var ma = String(vals[H.MA_DH - 1] || '').trim();
      if (!ma) return;
      if (!grouped[ma]) grouped[ma] = [];
      if (grouped[ma].indexOf(ri) < 0) grouped[ma].push(ri);
    });

    var results = [];
    Object.keys(grouped).forEach(function(ma){
      var rowList = grouped[ma];
      try {
        var res = sendActionOneForRows_(action, ma, rowList, extraCc);
        results.push({ maDh:ma, rowIndexes:rowList, ok:true, message:'Đã gửi ' + action + ' cho ' + rowList.length + ' dòng đã chọn', data:res });
      } catch(err) {
        results.push({ maDh:ma, rowIndexes:rowList, ok:false, message:err && err.message ? err.message : String(err) });
      }
    });

    var okCount = results.filter(function(r){ return r.ok; }).length;
    var failCount = results.length - okCount;
    return { success: failCount === 0, message:'Đã xử lý ' + results.length + ' nhóm đơn: ' + okCount + ' thành công, ' + failCount + ' lỗi', results:results };
  } catch(err) {
    return { success:false, message:err.message, results:[] };
  }
}

/************************************************************
 * PROCUREOS HOTFIX 2604 v8
 * - Gỡ wrapper handleXacNhan/handleBanGiao gây đệ quy Maximum call stack size exceeded.
 * - handleXacNhan tự đọc rows=... và dựng bảng phản hồi đúng dòng đã chọn.
 * - Giữ nguyên UI email/CTA/layout, chỉ sửa logic xử lý rows.
 ************************************************************/

/************************************************************
 * PROCUREOS FINAL PATCH 2604 v9
 * - Bàn giao GET/POST chỉ phản hồi đúng dòng rows=... đã chọn từ Mail Center.
 * - Nếu có rows: chỉ mark bàn giao các dòng đó; nếu không có rows: giữ logic cũ mark cả đơn.
 * - Không thay đổi UI email / CTA / layout.
 ************************************************************/
function procureosMarkDaBanGiaoByRows_(ma, rows, dateValue) {
  try {
    var maStr = String(ma || '').trim();
    var rowList = (Array.isArray(rows) ? rows : [])
      .map(function(r){ return parseInt(r, 10); })
      .filter(function(r){ return r && r > 1; });

    if (!maStr) return { success:false, message:'Thiếu mã đơn hàng.' };
    if (!rowList.length) return markDaBanGiaoByMa_(maStr, dateValue);

    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var lastRow = sh.getLastRow();
    if (lastRow < 2) return { success:false, message:'Sheet DATA chưa có dữ liệu.' };

    var colMa = CONFIG.COL_MA;
    var colNhapKho = CONFIG.COL_NHAP_KHO;
    var colNgayBanGiao = ensureNgayBanGiaoCol_();
    var when = (dateValue instanceof Date) ? dateValue : new Date();
    var hit = 0;

    rowList.forEach(function(rowIndex){
      if (rowIndex <= 1 || rowIndex > lastRow) return;
      var rowMa = String(sh.getRange(rowIndex, colMa).getValue() || '').trim();
      if (rowMa !== maStr) return;
      sh.getRange(rowIndex, colNhapKho).setValue('Đã bàn giao');
      sh.getRange(rowIndex, colNgayBanGiao).setValue(when);
      hit++;
    });

    if (!hit) return { success:false, message:'Không tìm thấy dòng hợp lệ để bàn giao cho mã đơn ' + maStr };

    try { if (typeof clearTrackingCache_ === 'function') clearTrackingCache_(maStr); } catch (_) {}

    return {
      success:true,
      message:'Đã ghi nhận bàn giao cho ' + hit + ' dòng đã chọn.',
      data:{ maDh:maStr, updatedRows:hit, rowIndexes:rowList, nhapKho:'Đã bàn giao', ngayBanGiao:when }
    };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

function handleBanGiaoForm(e){
  var p = (e && e.parameter) || {};
  var ma = p.ma || '';
  var email = p.email || '';
  var tenDuAn = p.tenDuAn || '';
  var rowsCsv = String(p.rows || p.rowIndexes || '');
  var selectedRows = (typeof procureosParseRowsParam_ === 'function') ? procureosParseRowsParam_(rowsCsv) : [];

  var urlSelf = ScriptApp.getService().getUrl();
  var esc = function(s){ return String(s || '').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };

  var tableBG = '';
  if (selectedRows.length && typeof procureosSetSelectedEmailRows_ === 'function') procureosSetSelectedEmailRows_(selectedRows);
  try {
    tableBG = buildHandoverTableForWeb_(ma);
    if (!tableBG) { try { if (typeof buildOrderTableHTML_BG_ === 'function' && ma) tableBG = buildOrderTableHTML_BG_(ma) || ''; } catch(_) {} }
  } finally {
    if (selectedRows.length && typeof procureosClearSelectedEmailRows_ === 'function') procureosClearSelectedEmailRows_();
  }

  var html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:${CONFIG.EMAIL_MAX_WIDTH}px;margin:28px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px">
    <h2 style="margin:0 0 12px 0">Xác nhận bàn giao</h2>
    <p>Mã đơn: <b>${esc(ma)}</b></p>
    ${tenDuAn ? `<p>Dự án: <b>${esc(tenDuAn)}</b></p>` : ''}
    ${selectedRows.length ? `<p style="color:#64748b;font-size:13px">Chỉ xác nhận <b>${selectedRows.length}</b> dòng hàng đã chọn từ Mail Center.</p>` : ''}
    ${tableBG ? `<div style="margin:12px 0">${tableBG}</div>` : ''}
    <form method="post" action="${urlSelf}" target="_top" style="margin-top:12px">
      <input type="hidden" name="action" value="bangiao"/>
      <input type="hidden" name="ma" value="${esc(ma)}"/>
      <input type="hidden" name="email" value="${esc(email)}"/>
      <input type="hidden" name="tenDuAn" value="${esc(tenDuAn)}"/>
      <input type="hidden" name="rows" value="${esc(rowsCsv)}"/>
      <input type="hidden" name="confirm" value="1"/>

      <div style="margin:8px 0">
        <label><b>Trạng thái</b></label><br/>
        <label><input type="radio" name="status" value="full" checked> Đã nhận đầy đủ</label>&nbsp;&nbsp;
        <label><input type="radio" name="status" value="partial"> Nhận thiếu / có vấn đề</label>
      </div>

      <label for="note"><b>Ghi chú (không bắt buộc)</b></label><br/>
      <textarea id="note" name="note" rows="4" style="width:100%;box-sizing:border-box;margin:8px 0"></textarea>

      <button type="submit" style="padding:10px 16px;border:0;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer">
        Xác nhận bàn giao
      </button>
    </form>
  </div>`;
  return HtmlService.createHtmlOutput(html).setTitle('Xác nhận bàn giao');
}

function handleBanGiaoSubmit(e){
  requireExecuteAsUser_();

  var p = (e && e.parameter) || {};
  var ma = String(p.ma || '').trim();
  var email = getActorEmail_();
  var tenDuAn = String(p.tenDuAn || '').trim();
  var status = String(p.status || 'full').trim();
  var note = String(p.note || '').trim();
  var rowsCsv = String(p.rows || p.rowIndexes || '');
  var selectedRows = (typeof procureosParseRowsParam_ === 'function') ? procureosParseRowsParam_(rowsCsv) : [];
  var time = new Date();

  if (!ma || !email) return HtmlService.createHtmlOutput('❌ Thiếu mã đơn hoặc email.');

  var esc = escapeHtml_;
  var ccAll = buildCcAll_();
  var statusText = status === 'partial' ? 'Nhận THIẾU / có vấn đề' : 'Đã nhận ĐẦY ĐỦ';

  var tableHTML = '';
  var summaryBlock = '';
  if (selectedRows.length && typeof procureosSetSelectedEmailRows_ === 'function') procureosSetSelectedEmailRows_(selectedRows);
  try {
    tableHTML = buildSafeHandoverReplyHTML_(ma);
    summaryBlock = buildHandoverReplyHeroStrip_(ma, email);
  } finally {
    if (selectedRows.length && typeof procureosClearSelectedEmailRows_ === 'function') procureosClearSelectedEmailRows_();
  }

  var htmlBody = buildEmailCard({
    title: 'BÀN GIAO ĐÃ HOÀN TẤT',
    lead: tenDuAn ? `Dự án: <b>${esc(tenDuAn)}</b>` : '',
    innerHTML: `
      <div style="font-size:14px;line-height:1.7;color:#111827;">
        <p>Đơn <b>${esc(ma)}</b> đã được xác nhận bàn giao${selectedRows.length ? ` cho <b>${selectedRows.length}</b> dòng hàng đã chọn` : ''}.</p>
        ${summaryBlock}
        <div style="margin:0 0 14px 0;padding:10px 12px;border:1px solid #d1fae5;background:#ecfdf5;border-radius:12px;font-size:13px;color:#065f46;line-height:1.6;">
          <b>Trạng thái:</b> ${esc(statusText)}
        </div>
        ${tableHTML}
        ${note ? `<div style="margin-top:14px;padding:10px 12px;border:1px solid #e5e7eb;background:#f8fafc;border-radius:12px;font-size:13px;color:#334155;line-height:1.65;"><b>Ghi chú:</b> ${esc(note)}</div>` : ''}
      </div>`
  });

  sendUnifiedThread_(MAIL_TYPES.HANDOVER, email, ma, tenDuAn, htmlBody, ccAll);

  try {
    var markRes = selectedRows.length ? procureosMarkDaBanGiaoByRows_(ma, selectedRows, time) : markDaBanGiaoByMa_(ma, time);
    if (!markRes.success) Logger.log('mark handover warning: ' + markRes.message);
  } catch (err) {
    Logger.log('mark handover error: ' + err);
  }

  var ten = resolveRecipientName_(ma, email);
  logHistorySafe_(ma, ten, email, tenDuAn, REPLY_TYPES.BAN_GIAO, statusText, note || (selectedRows.length ? ('Rows: ' + rowsCsv) : ''));

  return garenaFrame_('Hoàn tất bàn giao', '', `
    <p>Đơn <b>${esc(ma)}</b>${tenDuAn ? ` – <b>${esc(tenDuAn)}</b>` : ''}: <b>${esc(statusText)}</b>${selectedRows.length ? ` cho <b>${selectedRows.length}</b> dòng hàng đã chọn` : ''}.</p>
    ${summaryBlock}
    ${tableHTML}
    ${note ? `<div style="margin-top:14px;padding:10px 12px;border:1px solid #e5e7eb;background:#f8fafc;border-radius:12px;font-size:13px;color:#334155;line-height:1.65;"><b>Ghi chú:</b> ${esc(note)}</div>` : ''}
  `);
}

/************************************************************
 * PROCUREOS HOTFIX 2604 v10
 * - Sửa summary block sau khi xác nhận bàn giao từ WebApp:
 *   Số NCC / Số mặt hàng / Tổng tiền tạm tính chỉ tính theo rows=... đã chọn.
 * - Không đổi UI email / CTA / layout, chỉ sửa logic tính dữ liệu.
 ************************************************************/
function buildHandoverReplyHeroStrip_(maDon, confirmerEmail) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayThucNhan = H['ngay_thuc_nhan'] ? H['ngay_thuc_nhan'] - 1 : -1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;
  const idxTong = H['tong_tien'] ? H['tong_tien'] - 1 : -1;
  const idxNcc = H['ncc'] ? H['ncc'] - 1 : -1;

  let itemCount = 0;
  let total = 0;
  let ngayBanGiaoText = '';
  const vendorSet = {};

  for (let i = 1; i < all.length; i++) {
    const sheetRowIndex = i + 1;

    // Nếu WebApp đang xử lý rows=... từ Mail Center thì chỉ tính đúng các dòng đó.
    // Nếu không có filter rows thì giữ nguyên logic cũ: tính toàn bộ đơn.
    if (typeof procureosIsRowAllowedForEmail_ === 'function' && !procureosIsRowAllowedForEmail_(sheetRowIndex)) continue;

    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    itemCount++;
    total += Number(idxTong >= 0 ? (row[idxTong] || 0) : 0);

    if (!ngayBanGiaoText) {
      if (idxNgayThucNhan >= 0 && row[idxNgayThucNhan]) {
        ngayBanGiaoText = (typeof procureosSafeFormatDate_ === 'function')
          ? procureosSafeFormatDate_(row[idxNgayThucNhan])
          : pur_formatDateForDisplay(row[idxNgayThucNhan]);
      } else if (idxNgayNhan >= 0 && row[idxNgayNhan]) {
        ngayBanGiaoText = (typeof procureosSafeFormatDate_ === 'function')
          ? procureosSafeFormatDate_(row[idxNgayNhan])
          : pur_formatDateForDisplay(row[idxNgayNhan]);
      }
    }

    if (idxNcc >= 0) {
      const ncc = String(row[idxNcc] || '').trim();
      if (ncc) vendorSet[ncc] = true;
    }
  }

  const vendorCount = Object.keys(vendorSet).length;
  const urlTrack = makeURL_({ action: 'track', orderId: maDon });

  const cardCommon = [
    'display:inline-block',
    'width:23.5%',
    'vertical-align:top',
    'box-sizing:border-box',
    'padding:14px 14px',
    'border:1px solid #e5e7eb',
    'border-radius:14px',
    'background:#f8fafc',
    'text-align:center',
    'min-height:92px'
  ].join(';');

  const labelStyle = 'font-size:12px;color:#64748b;margin-bottom:8px;font-weight:500;';
  const valueStyle = 'font-size:16px;color:#0f172a;font-weight:700;line-height:1.35;';
  const moneyStyle = 'font-size:16px;color:#0f172a;font-weight:800;line-height:1.35;';

  return `
    <div style="margin:8px 0 18px 0;padding:0;">
      <div style="font-size:0;text-align:center;white-space:nowrap;">
        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Mã đơn hàng</div>
          <div style="${valueStyle}">${escapeHtml_(maDon)}</div>
        </div>

        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Số nhà cung cấp</div>
          <div style="${valueStyle}">${vendorCount}</div>
        </div>

        <div style="${cardCommon};margin-right:2%;">
          <div style="${labelStyle}">Số mặt hàng</div>
          <div style="${valueStyle}">${itemCount}</div>
        </div>

        <div style="${cardCommon};background:#f8fafc;border:1px solid #dbe2ea;">
          <div style="${labelStyle}color:#2563eb;">Tổng tiền tạm tính</div>
          <div style="${moneyStyle}">${Number(total || 0).toLocaleString('vi-VN')}</div>
        </div>
      </div>

      <div style="margin-top:10px;padding:12px 14px;border:1px solid #e5e7eb;border-radius:14px;background:#ffffff;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="font-size:12.5px;color:#475569;vertical-align:middle;">
              ${ngayBanGiaoText ? `<span><b style="color:#334155;">Ngày bàn giao:</b> ${escapeHtml_(ngayBanGiaoText)}</span>` : `<span>&nbsp;</span>`}
              ${confirmerEmail ? `<span style="margin-left:18px;"><b style="color:#334155;">Người xác nhận:</b> <a href="mailto:${escapeHtml_(confirmerEmail)}" style="color:#2563eb;text-decoration:none;">${escapeHtml_(confirmerEmail)}</a></span>` : ``}
            </td>
            <td style="text-align:right;vertical-align:middle;white-space:nowrap;">
              <a href="${urlTrack}" target="_blank" style="display:inline-block;padding:9px 14px;border-radius:10px;background:#0f766e;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;margin-left:8px;">Theo dõi đơn hàng</a>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

/************************************************************
 * PROCUREOS HOTFIX 2604 v11
 * - Rút gọn block tổng sau phản hồi bàn giao thành 1 bảng duy nhất.
 * - Chỉ hiển thị: Mã đơn, Người xác nhận, Ngày xác nhận.
 * - Ngày xác nhận ưu tiên NGAY_THUC_NHAN, nếu trống dùng NGAY_NHAN trong DATA.
 * - Các thông tin bên dưới giữ nguyên vì chỉ override buildHandoverReplyHeroStrip_.
 ************************************************************/
function buildHandoverReplyHeroStrip_(maDon, confirmerEmail) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEET_DATA);
  if (!sh) return '';

  const all = sh.getDataRange().getValues();
  if (all.length < 2) return '';

  const H = getHeaderMap_(sh);
  const idxMa = CONFIG.COL_MA - 1;
  const idxNgayThucNhan = H['ngay_thuc_nhan'] ? H['ngay_thuc_nhan'] - 1 : -1;
  const idxNgayNhan = H['ngay_nhan'] ? H['ngay_nhan'] - 1 : -1;

  let ngayXacNhanText = '';

  for (let i = 1; i < all.length; i++) {
    const sheetRowIndex = i + 1;

    // Nếu đang phản hồi từ CTA có rows=... thì chỉ đọc đúng các dòng đã chọn.
    if (typeof procureosIsRowAllowedForEmail_ === 'function' && !procureosIsRowAllowedForEmail_(sheetRowIndex)) continue;

    const row = all[i];
    if (String(row[idxMa] || '').trim() !== String(maDon).trim()) continue;

    if (!ngayXacNhanText) {
      const dateValue = (idxNgayThucNhan >= 0 && row[idxNgayThucNhan])
        ? row[idxNgayThucNhan]
        : ((idxNgayNhan >= 0 && row[idxNgayNhan]) ? row[idxNgayNhan] : '');

      if (dateValue) {
        ngayXacNhanText = (typeof procureosSafeFormatDate_ === 'function')
          ? procureosSafeFormatDate_(dateValue)
          : (typeof pur_formatDateForDisplay === 'function'
              ? pur_formatDateForDisplay(dateValue)
              : String(dateValue));
      }
    }

    if (ngayXacNhanText) break;
  }

  const esc = escapeHtml_;
  const actor = String(confirmerEmail || '').trim();

  return `
    <div style="margin:10px 0 16px 0;padding:0;">
      <table role="presentation" cellpadding="0" cellspacing="0"
             style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;background:#ffffff;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td style="width:33.33%;padding:14px 16px;border-right:1px solid #e5e7eb;background:#f8fafc;vertical-align:top;">
            <div style="font-size:11px;color:#64748b;margin-bottom:6px;line-height:1.3;">Mã đơn</div>
            <div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.35;word-break:break-word;">${esc(maDon)}</div>
          </td>
          <td style="width:33.33%;padding:14px 16px;border-right:1px solid #e5e7eb;background:#ffffff;vertical-align:top;">
            <div style="font-size:11px;color:#64748b;margin-bottom:6px;line-height:1.3;">Người xác nhận</div>
            <div style="font-size:15px;font-weight:700;color:#0f172a;line-height:1.35;word-break:break-word;">
              ${actor ? `<a href="mailto:${esc(actor)}" style="color:#2563eb;text-decoration:none;">${esc(actor)}</a>` : '-'}
            </div>
          </td>
          <td style="width:33.33%;padding:14px 16px;background:#f8fafc;vertical-align:top;">
            <div style="font-size:11px;color:#64748b;margin-bottom:6px;line-height:1.3;">Ngày xác nhận</div>
            <div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.35;">${esc(ngayXacNhanText || '-')}</div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

/************************************************************
 * CONTRACT TEMPLATE PATCH v13 — Sheet NCC + DATA driven
 * - Giữ nguyên template: chỉ thay placeholder bằng dữ liệu
 * - 1 NCC = 1 hợp đồng; chỉ lấy các dòng selectedRows của NCC đó
 * - Ưu tiên dữ liệu NCC từ sheet NCC, không phụ thuộc payload frontend
 ************************************************************/

function procCt_norm_(s) {
  return String(s || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function procCt_headerMap_(headers) {
  var map = {};
  (headers || []).forEach(function(h, i) {
    var raw = String(h || '').trim();
    var key = raw.toUpperCase();
    var norm = procCt_norm_(raw);
    if (raw) map[raw] = i + 1;
    if (key) map[key] = i + 1;
    if (norm) map[norm] = i + 1;
  });
  return map;
}

function procCt_col_(H, aliases) {
  for (var i = 0; i < aliases.length; i++) {
    var a = String(aliases[i] || '').trim();
    var keys = [a, a.toUpperCase(), procCt_norm_(a)];
    for (var j = 0; j < keys.length; j++) {
      if (H[keys[j]]) return H[keys[j]];
    }
  }
  return 0;
}

function procCt_get_(row, H, aliases) {
  var c = procCt_col_(H, aliases);
  return c ? row[c - 1] : '';
}

function procCt_toNumber_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  var s = String(v || '').trim();
  if (!s) return 0;
  s = s.replace(/\s/g, '').replace(/đ|vnd/ig, '');
  if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.indexOf(',') >= 0) s = s.replace(',', '.');
  var n = Number(s);
  return isFinite(n) ? n : 0;
}

function procCt_vatPercent_(v) {
  var s = String(v || '').trim();
  if (!s) return 0;
  s = s.replace('%', '').replace(',', '.').trim();
  var n = Number(s);
  if (!isFinite(n)) return 0;
  return (n > 0 && n <= 1) ? n * 100 : n;
}

function procCt_money_(v) {
  var n = Math.round(procCt_toNumber_(v));
  return n ? n.toLocaleString('vi-VN') : '0';
}

function procCt_pct_(v) {
  var n = procCt_vatPercent_(v);
  if (!isFinite(n)) n = 0;
  return (Math.round(n * 100) / 100).toString().replace('.', ',') + '%';
}

function procCt_safeReplaceValue_(v) {
  return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/\$/g, '\\$');
}

function procCt_replace_(body, placeholder, value) {
  body.replaceText('\\{\\{' + placeholder + '\\}\\}', procCt_safeReplaceValue_(value));
}

function procCt_findText_(body, placeholder) {
  return body.findText('\\{\\{' + placeholder + '\\}\\}');
}

function procCt_readSupplierFromNccSheet_(supplierName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('NCC');
  if (!sh) return { name: supplierName };

  var values = sh.getDataRange().getValues();
  if (values.length < 2) return { name: supplierName };

  var H = procCt_headerMap_(values[0]);
  var cName = procCt_col_(H, ['NCC', 'TEN_CONG_TY', 'TEN_NCC', 'NHA_CUNG_CAP', 'NHÀ CUNG CẤP']);
  if (!cName) return { name: supplierName };

  var needle = procCt_norm_(supplierName);
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var name = String(row[cName - 1] || '').trim();
    if (!name) continue;
    if (procCt_norm_(name) !== needle) continue;

    return {
      rowIndex: i + 1,
      name: name,
      taxCode: procCt_get_(row, H, ['MA_SO_THUE', 'MST', 'MÃ SỐ THUẾ']),
      address: procCt_get_(row, H, ['DIA_CHI', 'DIEM_NHAN', 'DIA_CHI_NCC']),
      representative: procCt_get_(row, H, ['NGUOI_DAI_DIEN', 'NGƯỜI ĐẠI DIỆN', 'DAI_DIEN_NCC']),
      title: procCt_get_(row, H, ['CHUC_VU_DAI_DIEN_NCC', 'CHUC_VU', 'CHỨC VỤ', 'CHUC_VU_NCC']),
      phone: procCt_get_(row, H, ['SO_DIEN_THOAI', 'SỐ ĐIỆN THOẠI', 'SDT', 'PHONE']),
      email: procCt_get_(row, H, ['EMAIL', 'EMAIL_NCC', 'MAIL']),
      bankName: procCt_get_(row, H, ['NGAN_HANG', 'NGÂN HÀNG', 'BANK']),
      bankAccount: procCt_get_(row, H, ['SO_TAI_KHOAN', 'SỐ TÀI KHOẢN', 'STK', 'TAI_KHOAN']),
      bankBranch: procCt_get_(row, H, ['CHI_NHANH_NGAN_HANG', 'CHI_NHANH_NH', 'CHI NHÁNH NGÂN HÀNG', 'BANK_BRANCH']),
      masterContract: procCt_get_(row, H, ['MASTER_CONTRACT', 'HOP_DONG_KHUNG', 'HỢP ĐỒNG KHUNG'])
    };
  }
  return { name: supplierName };
}

function procCt_buildLinesFromData_(sh, maDh, ncc, selectedRows) {
  var headers = _headers_(sh);
  var H = procCt_headerMap_(headers);
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  var values = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  var cMa = procCt_col_(H, ['MA_DH', 'MÃ ĐƠN HÀNG', 'MA DON HANG']);
  var cNcc = procCt_col_(H, ['NCC', 'NHÀ CUNG CẤP', 'NHA CUNG CAP']);
  if (!cMa) throw new Error('Sheet DATA thiếu cột MA_DH.');
  if (!cNcc) throw new Error('Sheet DATA thiếu cột NCC.');

  var selectedMap = {};
  (selectedRows || []).forEach(function(r) { selectedMap[parseInt(r, 10)] = true; });
  var hasSelected = Object.keys(selectedMap).length > 0;
  var nccNorm = procCt_norm_(ncc);
  var maNorm = String(maDh || '').trim();

  var rows = [];
  values.forEach(function(row, i) {
    var rowIndex = i + 2;
    var rowMa = String(row[cMa - 1] || '').trim();
    var rowNcc = String(row[cNcc - 1] || '').trim();
    if (rowMa !== maNorm) return;
    if (procCt_norm_(rowNcc) !== nccNorm) return;
    if (hasSelected && !selectedMap[rowIndex]) return;

    var tenHang = procCt_get_(row, H, ['TEN_HANG', 'TÊN HÀNG', 'TEN HANG']);
    var slRaw = procCt_get_(row, H, ['SL', 'SO_LUONG', 'SỐ LƯỢNG', 'QTY']);
    var donGiaRaw = procCt_get_(row, H, ['DON_GIA', 'ĐƠN GIÁ', 'DON GIA', 'UNIT_PRICE']);
    var vatRaw = procCt_get_(row, H, ['VAT', 'THUE_SUAT', 'THUẾ SUẤT']);
    var thanhTienRaw = procCt_get_(row, H, ['THANH_TIEN', 'THÀNH TIỀN']);
    var tongTienRaw = procCt_get_(row, H, ['TONG_TIEN', 'TỔNG TIỀN', 'TONG CONG']);

    var sl = procCt_toNumber_(slRaw);
    var donGia = procCt_toNumber_(donGiaRaw);
    var vatPct = procCt_vatPercent_(vatRaw);
    var thanhTien = procCt_toNumber_(thanhTienRaw) || (sl * donGia);
    var tongTien = procCt_toNumber_(tongTienRaw) || (thanhTien * (1 + vatPct / 100));

    rows.push({
      rowIndex: rowIndex,
      tenHang: String(tenHang || '').trim(),
      sl: sl,
      donGia: donGia,
      vatPct: vatPct,
      thanhTien: thanhTien,
      tongTien: tongTien
    });
  });

  return rows;
}

function procCt_insertItemTable_(body, lines) {
  var placeholders = ['ITEM_TABLE', 'BANG_HANG_HOA', 'CHI_TIET_HANG_HOA', 'BANG_CHI_TIET_HANG_HOA'];
  var found = null;
  var used = '';
  for (var i = 0; i < placeholders.length; i++) {
    found = procCt_findText_(body, placeholders[i]);
    if (found) { used = placeholders[i]; break; }
  }

  var tableValues = [[
    'STT', 'Tên hàng', 'SL', 'Đơn giá', 'VAT', 'Thành tiền', 'Tổng tiền'
  ]];
  lines.forEach(function(l, idx) {
    tableValues.push([
      String(idx + 1),
      l.tenHang || '',
      String(l.sl || 0),
      procCt_money_(l.donGia),
      procCt_pct_(l.vatPct),
      procCt_money_(l.thanhTien),
      procCt_money_(l.tongTien)
    ]);
  });

  if (!found) {
    return false;
  }

  var textEl = found.getElement().asText();
  textEl.deleteText(found.getStartOffset(), found.getEndOffsetInclusive());

  var parent = textEl.getParent();
  var insertIndex = body.getChildIndex(parent) + 1;
  var table = body.insertTable(insertIndex, tableValues);

  try {
    table.setBorderWidth(0.5);
    for (var r = 0; r < table.getNumRows(); r++) {
      var tr = table.getRow(r);
      for (var c = 0; c < tr.getNumCells(); c++) {
        var cell = tr.getCell(c);
        cell.setPaddingTop(4).setPaddingBottom(4).setPaddingLeft(5).setPaddingRight(5);
        var txt = cell.editAsText();
        txt.setFontSize(9);
        if (r === 0) txt.setBold(true);
      }
    }
  } catch (_) {}

  // Nếu paragraph chỉ còn trống sau khi xoá placeholder thì xoá paragraph đó để template gọn hơn.
  try {
    if (String(parent.asParagraph().getText() || '').trim() === '') body.removeChild(parent);
  } catch (_) {}

  return true;
}

function procCt_replaceScalarPlaceholders_(body, data) {
  Object.keys(data).forEach(function(key) {
    procCt_replace_(body, key, data[key]);
  });
}

function procureGetSupplierDetail_(name) {
  try {
    var supplierName = String(name || '').trim();
    if (!supplierName) throw new Error('Thiếu tên NCC');
    var nccData = procCt_readSupplierFromNccSheet_(supplierName);
    return {
      success: true,
      data: {
        name: nccData.name || supplierName,
        taxCode: nccData.taxCode || '',
        address: nccData.address || '',
        representative: nccData.representative || '',
        chucVu: nccData.title || '',
        title: nccData.title || '',
        phone: nccData.phone || '',
        email: nccData.email || '',
        bankName: nccData.bankName || '',
        bankAccount: nccData.bankAccount || '',
        bankBranch: nccData.bankBranch || '',
        masterContract: nccData.masterContract || '',
        supplierFound: !!nccData.rowIndex
      }
    };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

function procureGetSupplierDetail(name) {
  try {
    return procureGetSupplierDetail_(name);
  } catch (err) {
    return { success:false, message:err.message };
  }
}

/************************************************************
 * CONTRACT TEMPLATE IMAGE PATCH v18
 * - Giữ nguyên cấu trúc template.
 * - Chỉ chèn hình ảnh sản phẩm bên dưới Điều III nếu dòng DATA có IMAGE_URL/DRIVE_FILE_ID.
 * - Chỉ áp dụng cho các dòng hàng đã chọn trong tab Tạo Hợp Đồng.
 ************************************************************/

function procCt_buildLinesFromData_v18_(sh, maDh, ncc, selectedRows) {
  var headers = _headers_(sh);
  var H = procCt_headerMap_(headers);
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  var values = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  var cMa = procCt_col_(H, ['MA_DH', 'MÃ ĐƠN HÀNG', 'MA DON HANG']);
  var cNcc = procCt_col_(H, ['NCC', 'NHÀ CUNG CẤP', 'NHA CUNG CAP']);
  if (!cMa) throw new Error('Sheet DATA thiếu cột MA_DH.');
  if (!cNcc) throw new Error('Sheet DATA thiếu cột NCC.');

  var selectedMap = {};
  (selectedRows || []).forEach(function(r) { selectedMap[parseInt(r, 10)] = true; });
  var hasSelected = Object.keys(selectedMap).length > 0;
  var nccNorm = procCt_norm_(ncc);
  var maNorm = String(maDh || '').trim();

  var rows = [];
  values.forEach(function(row, i) {
    var rowIndex = i + 2;
    var rowMa = String(row[cMa - 1] || '').trim();
    var rowNcc = String(row[cNcc - 1] || '').trim();
    if (rowMa !== maNorm) return;
    if (procCt_norm_(rowNcc) !== nccNorm) return;
    if (hasSelected && !selectedMap[rowIndex]) return;

    var tenHang = procCt_get_(row, H, ['TEN_HANG', 'TÊN HÀNG', 'TEN HANG']);
    var dvt = procCt_get_(row, H, ['DVT', 'DON_VI', 'ĐƠN VỊ', 'DON VI']);
    var slRaw = procCt_get_(row, H, ['SL', 'SO_LUONG', 'SỐ LƯỢNG', 'QTY']);
    var donGiaRaw = procCt_get_(row, H, ['DON_GIA', 'ĐƠN GIÁ', 'DON GIA', 'UNIT_PRICE']);
    var vatRaw = procCt_get_(row, H, ['VAT', 'THUE_SUAT', 'THUẾ SUẤT']);
    var thanhTienRaw = procCt_get_(row, H, ['THANH_TIEN', 'THÀNH TIỀN']);
    var tongTienRaw = procCt_get_(row, H, ['TONG_TIEN', 'TỔNG TIỀN', 'TONG CONG']);
    var ngayNhanRaw = procCt_get_(row, H, ['NGAY_NHAN', 'NGÀY NHẬN', 'NGAY GIAO HANG', 'NGÀY GIAO HÀNG', 'DELIVERY_DATE']);
    var hinhThucTtRaw = procCt_get_(row, H, ['HINH_THUC_TT', 'HÌNH THỨC TT', 'HINH THUC TT', 'HTTT', 'HINH_THUC_THANH_TOAN']);
    var depositDueRaw = procCt_get_(row, H, ['DEPOSIT_DUE_DAYS', 'SO_NGAY_TAM_UNG', 'NGAY_TAM_UNG']);
    var balanceDueRaw = procCt_get_(row, H, ['BALANCE_DUE_DAYS', 'SO_NGAY_THANH_TOAN_CON_LAI', 'NGAY_THANH_TOAN_CON_LAI']);
    var imageUrlRaw = procCt_get_(row, H, ['IMAGE_URL', 'HINH_ANH', 'HÌNH ẢNH', 'LINK_ANH', 'IMAGE', 'IMG_URL']);
    var driveFileIdRaw = procCt_get_(row, H, ['DRIVE_FILE_ID', 'IMAGE_FILE_ID', 'FILE_ID_ANH', 'ANH_FILE_ID']);

    var sl = procCt_toNumber_(slRaw);
    var donGia = procCt_toNumber_(donGiaRaw);
    var vatPct = procCt_vatPercent_(vatRaw);
    var thanhTien = procCt_toNumber_(thanhTienRaw) || (sl * donGia);
    var tongTien = procCt_toNumber_(tongTienRaw) || (thanhTien * (1 + vatPct / 100));
    var tienThue = tongTien - thanhTien;

    rows.push({
      rowIndex: rowIndex,
      tenHang: String(tenHang || '').trim(),
      dvt: String(dvt || '').trim(),
      sl: sl,
      donGia: donGia,
      vatPct: vatPct,
      thanhTien: thanhTien,
      tienThue: tienThue,
      tongTien: tongTien,
      ngayNhanRaw: ngayNhanRaw,
      ngayNhan: procCt_formatContractDate_(ngayNhanRaw),
      hinhThucTt: String(hinhThucTtRaw || '').trim(),
      depositDueDays: procCt_toNumber_(depositDueRaw) || '',
      balanceDueDays: procCt_toNumber_(balanceDueRaw) || '',
      imageUrl: String(imageUrlRaw || '').trim(),
      driveFileId: String(driveFileIdRaw || '').trim()
    });
  });

  return rows;
}

function procCt_extractDriveFileIdFromUrl_(url) {
  var s = String(url || '').trim();
  if (!s) return '';
  var m = s.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m && m[1]) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (m && m[1]) return m[1];
  m = s.match(/[?&]fileId=([a-zA-Z0-9_-]{20,})/);
  if (m && m[1]) return m[1];
  return '';
}

function procCt_getImageBlobFromLine_(line) {
  var fileId = String(line.driveFileId || '').trim() || procCt_extractDriveFileIdFromUrl_(line.imageUrl);
  if (fileId) {
    try {
      var blob = DriveApp.getFileById(fileId).getBlob();
      if (blob) return blob;
    } catch (e) {
      Logger.log('procCt_getImageBlobFromLine_ Drive skipped row ' + line.rowIndex + ': ' + e.message);
    }
  }

  var url = String(line.imageUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) return null;

  try {
    var resp = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 AppsScript ProcureOS' }
    });
    var code = resp.getResponseCode ? resp.getResponseCode() : 200;
    if (code >= 200 && code < 300) return resp.getBlob();
  } catch (err) {
    Logger.log('procCt_getImageBlobFromLine_ URL skipped row ' + line.rowIndex + ': ' + err.message);
  }
  return null;
}

function procCt_findDesignSectionInsertIndex_(body) {
  var targetText = /Hình\s+ảnh\s+đính\s+kèm\s+theo\s+Đơn\s+đặt\s+hàng\s+này/i;
  var sectionTitle = /MẪU\s+THIẾT\s+KẾ\s+CỦA\s+SẢN\s+PHẨM/i;
  var titleIdx = -1;
  var n = body.getNumChildren();

  for (var i = 0; i < n; i++) {
    var child = body.getChild(i);
    var txt = procCt_childText_(child);
    if (titleIdx < 0 && sectionTitle.test(txt)) titleIdx = i;
    if (targetText.test(txt)) return i + 1;
  }
  return titleIdx >= 0 ? titleIdx + 1 : -1;
}

function procCt_resizeInlineImage_(img, maxWidth, maxHeight) {
  try {
    maxWidth = maxWidth || 420;
    maxHeight = maxHeight || 260;
    var w = img.getWidth();
    var h = img.getHeight();
    if (w && h) {
      var ratio = Math.min(maxWidth / w, maxHeight / h, 1);
      img.setWidth(Math.round(w * ratio));
      img.setHeight(Math.round(h * ratio));
    } else {
      img.setWidth(maxWidth);
    }
  } catch (_) {}
}

function procCt_insertProductImagesAfterDesignClause_(body, lines) {
  var imageLines = [];
  var seen = {};
  (lines || []).forEach(function(line) {
    var imageKey = String(line.driveFileId || line.imageUrl || '').trim();
    if (!imageKey || seen[imageKey]) return;
    seen[imageKey] = true;
    imageLines.push(line);
  });
  if (!imageLines.length) return 0;

  var insertAt = procCt_findDesignSectionInsertIndex_(body);
  if (insertAt < 0) return 0;

  var inserted = 0;
  for (var i = 0; i < imageLines.length; i++) {
    var line = imageLines[i];
    var blob = procCt_getImageBlobFromLine_(line);
    if (!blob) continue;

    try {
      body.insertParagraph(insertAt++, '');
      var caption = 'Hình ' + (inserted + 1) + ': ' + (line.tenHang || ('Dòng DATA #' + line.rowIndex));
      var capPara = body.insertParagraph(insertAt++, caption);
      try {
        capPara.setBold(true).setFontSize(10);
      } catch (_) {}
      var img = body.insertImage(insertAt++, blob);
      procCt_resizeInlineImage_(img, 420, 260);
      inserted++;
    } catch (err) {
      Logger.log('procCt_insertProductImagesAfterDesignClause_ skipped row ' + line.rowIndex + ': ' + err.message);
    }
  }
  return inserted;
}
/************************************************************
 * HOTFIX UTF-8 FROM NAME — FIX LỖI "Huyá» n" TRÊN GMAIL
 * Dán CUỐI file Mainmerge_OK1805.gs
 ************************************************************/

function _encodeHeaderUTF8_(text) {
  text = String(text || '').replace(/[\r\n]+/g, ' ').trim();
  if (!text) return '';
  return '=?UTF-8?B?' + Utilities.base64Encode(
    Utilities.newBlob(text, 'text/plain; charset=UTF-8').getBytes()
  ) + '?=';
}

function procureosEmailHeaderUTF8_(name, email) {
  name = String(name || '').replace(/[\r\n]+/g, ' ').trim();
  email = String(email || '').replace(/[\r\n]+/g, ' ').trim();
  return _encodeHeaderUTF8_(name || email) + (email ? ' <' + email + '>' : '');
}

function getSenderDisplayName_(ma, email) {
  let name = '';
  try {
    name = resolveRecipientName_(ma, email) || '';
  } catch (_) {}

  if (!name) {
    const local = String(email || '').split('@')[0] || '';
    name = local
      .split(/[._-]+/)
      .filter(Boolean)
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
  }

  return name || FROM_NAME || 'Phòng Mua Hàng Garena VN';
}

/**
 * OVERRIDE: raw mail luôn có From UTF-8.
 */
function sendUnifiedThread_(type, toEmail, ma, tenDuAn, htmlBody, cc) {
  const subject = getSubjectByType_(type, ma, tenDuAn);

  let { threadId, rootMsgId } = getThreadByType_(ma, type);
  let thread = null;

  if (!threadId) {
    thread = findThread_(toEmail, subject, ma);
    if (thread) {
      threadId = thread.getId();
      const last = thread.getMessages().slice(-1)[0];
      const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
      if (msgId && !rootMsgId) rootMsgId = msgId;
    }
  }

  const senderEmail = Session.getEffectiveUser().getEmail() || CONFIG.BOT_SENDER_EMAIL || toEmail;
  const senderName = getSenderDisplayName_(ma, senderEmail);

  const headers = [
    'From: ' + procureosEmailHeaderUTF8_(senderName, senderEmail),
    'To: ' + String(toEmail || '').replace(/[\r\n]+/g, ' ').trim(),
    cc ? 'Cc: ' + String(cc).replace(/[\r\n]+/g, ' ').trim() : null,
    'Subject: ' + _encodeHeaderUTF8_(subject),
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    rootMsgId ? 'In-Reply-To: ' + rootMsgId : null,
    rootMsgId ? 'References: ' + rootMsgId : null
  ].filter(Boolean);

  const raw = headers.join('\r\n') + '\r\n\r\n' + String(htmlBody || '');
  const payload = {
    raw: Utilities.base64EncodeWebSafe(Utilities.newBlob(raw).getBytes()).replace(/=+$/, '')
  };
  if (threadId) payload.threadId = threadId;

  try {
    const sent = Gmail.Users.Messages.send(payload, 'me');
    if (!rootMsgId) {
      const mid = _getMessageIdFromApi_(sent);
      saveThreadByType_(ma, type, { threadId: sent.threadId, rootMsgId: mid });
    } else if (!threadId) {
      saveThreadByType_(ma, type, { threadId: sent.threadId });
    }
  } catch (e) {
    GmailApp.sendEmail(toEmail, subject, '', {
      htmlBody: htmlBody,
      cc: cc || '',
      name: senderName
    });
  }
}

/**
 * OVERRIDE: helper raw mail cũng có From UTF-8.
 */
function makeRawEmailPayload_(to, cc, subject, html, thread) {
  const senderEmail = Session.getEffectiveUser().getEmail() || CONFIG.BOT_SENDER_EMAIL || '';
  const senderName = getSenderDisplayName_('', senderEmail);

  const headers = [
    'From: ' + procureosEmailHeaderUTF8_(senderName, senderEmail),
    'To: ' + String(to || '').replace(/[\r\n]+/g, ' ').trim(),
    cc ? 'Cc: ' + String(cc).replace(/[\r\n]+/g, ' ').trim() : null,
    'Subject: ' + _encodeHeaderUTF8_(subject),
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit'
  ].filter(Boolean);

  if (thread) {
    const msgs = thread.getMessages();
    const last = msgs && msgs.length ? msgs[msgs.length - 1] : null;
    const msgId = last ? (last.getHeader('Message-ID') || last.getHeader('Message-Id')) : null;
    if (msgId) {
      headers.push('In-Reply-To: ' + msgId);
      headers.push('References: ' + msgId);
    }
  }

  const raw = headers.join('\r\n') + '\r\n\r\n' + String(html || '');
  const payload = {
    raw: Utilities.base64EncodeWebSafe(Utilities.newBlob(raw).getBytes()).replace(/=+$/, '')
  };
  if (thread) payload.threadId = thread.getId();
  return payload;
}

/************************************************************
 * PROCUREOS SUPPLIER CONFIRM EMAIL
 * Webapp flow: selected DATA rows -> group by MA_DH + NCC -> preview -> send.
 ************************************************************/
function procureSupplierConfirmCol_(H, aliases) {
  if (typeof procCt_col_ === 'function') return procCt_col_(H, aliases);
  for (var i = 0; i < aliases.length; i++) {
    var key = String(aliases[i] || '').trim().toUpperCase();
    if (H[key]) return H[key];
  }
  return 0;
}

function procureSupplierConfirmGet_(row, H, aliases) {
  var c = procureSupplierConfirmCol_(H, aliases);
  return c ? row[c - 1] : '';
}

function procureSupplierConfirmNum_(v) {
  if (typeof procCt_toNumber_ === 'function') return procCt_toNumber_(v);
  if (typeof v === 'number') return v;
  var s = String(v || '').replace(/[^\d,\.\-]/g, '').replace(/\./g, '').replace(',', '.');
  var n = Number(s);
  return isFinite(n) ? n : 0;
}

function procureSupplierConfirmDate_(v) {
  if (!v) return '';
  try {
    if (typeof procCt_formatContractDate_ === 'function') return procCt_formatContractDate_(v);
  } catch (_) {}
  try {
    if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v)) {
      return Utilities.formatDate(v, CONFIG.DATE_TZ || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
    }
  } catch (_) {}
  return String(v || '').trim();
}

function procureSupplierConfirmMoney_(n) {
  n = Number(n || 0);
  try {
    return n.toLocaleString('vi-VN') + ' VND';
  } catch (_) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' VND';
  }
}

function procureSupplierConfirmVatText_(v) {
  if (v === '' || v === null || v === undefined) return '';
  var n = procureSupplierConfirmNum_(v);
  if (!n) return '';
  if (n <= 1) n = n * 100;
  return Math.round(n * 100) / 100 + '%';
}

function procureSupplierConfirmPaymentText_(raw, daysRaw) {
  var rawText = String(raw || '').trim();
  var days = procureSupplierConfirmNum_(daysRaw) || 30;
  var percent = 0;
  if (rawText) {
    var m = rawText.match(/(\d+(?:[,.]\d+)?)\s*%/);
    if (m) percent = Number(String(m[1]).replace(',', '.'));
    else {
      var n = procureSupplierConfirmNum_(rawText);
      if (n > 0 && n <= 1) percent = Math.round(n * 100);
      else if (n > 1 && n < 100) percent = Math.round(n);
      else if (n === 100) percent = 100;
    }
  }
  if (percent > 0 && percent < 100) {
    return 'Tạm ứng ' + percent + '%, phần còn lại thanh toán trong ' + days + ' ngày sau khi nhận đầy đủ hàng hóa và hóa đơn hợp lệ.';
  }
  if (rawText && !/^\d+([,.]\d+)?%?$/.test(rawText)) return rawText;
  return 'Thanh toán 100% trong ' + days + ' ngày sau khi nhận đầy đủ hàng hóa và hóa đơn hợp lệ.';
}

function procureSupplierConfirmReadSupplier_(ncc) {
  var out = { name: ncc, email: '' };
  try {
    if (typeof procCt_readSupplierFromNccSheet_ === 'function') {
      var s = procCt_readSupplierFromNccSheet_(ncc) || {};
      Object.keys(s).forEach(function(k){ out[k] = s[k]; });
    }
  } catch (_) {}

  try {
    var ss = (typeof procCt_getProcureSpreadsheet_ === 'function') ? procCt_getProcureSpreadsheet_() : SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('NCC') || ss.getSheetByName('DM_NCC');
    if (!sh) return out;
    var values = sh.getDataRange().getValues();
    if (values.length < 2) return out;
    var H = (typeof procCt_headerMap_ === 'function') ? procCt_headerMap_(values[0]) : {};
    var cName = procureSupplierConfirmCol_(H, ['NCC', 'TEN_CONG_TY', 'TEN_NCC', 'NHA_CUNG_CAP', 'NHÀ CUNG CẤP']);
    if (!cName) return out;
    var needle = (typeof procCt_norm_ === 'function') ? procCt_norm_(ncc) : String(ncc || '').trim().toUpperCase();
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var name = String(row[cName - 1] || '').trim();
      var cur = (typeof procCt_norm_ === 'function') ? procCt_norm_(name) : name.toUpperCase();
      if (!name || cur !== needle) continue;
      out.name = name;
      out.email = out.email || String(procureSupplierConfirmGet_(row, H, ['EMAIL_GIAO_HANG_NCC', 'DELIVERY_EMAIL', 'EMAIL_PT', 'EMAIL_NCC', 'EMAIL', 'MAIL']) || '').trim();
      out.deliveryEmail = String(procureSupplierConfirmGet_(row, H, ['EMAIL_GIAO_HANG_NCC', 'DELIVERY_EMAIL', 'EMAIL_PT']) || '').trim();
      out.deliveryPerson = String(procureSupplierConfirmGet_(row, H, ['NGUOI_GIAO_HANG_NCC', 'NHAN_SU_PT', 'DELIVERY_PERSON']) || '').trim();
      return out;
    }
  } catch (_) {}
  return out;
}

function procureSupplierConfirmBuildGroups_(rows) {
  rows = (Array.isArray(rows) ? rows : []).map(function(r){ return parseInt(r, 10); }).filter(function(r){ return r && r > 1; });
  if (!rows.length) throw new Error('Không có dòng nào được chọn.');

  var sh = _getSheet_(CONFIG.SHEET_DATA);
  var headers = _headers_(sh);
  var H = (typeof procCt_headerMap_ === 'function') ? procCt_headerMap_(headers) : {};
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  var map = {};

  rows.forEach(function(rowIndex) {
    if (rowIndex > lastRow) return;
    var row = sh.getRange(rowIndex, 1, 1, lastCol).getValues()[0];
    var maDh = String(procureSupplierConfirmGet_(row, H, ['MA_DH', 'MA DON HANG', 'MÃ ĐƠN HÀNG']) || '').trim();
    var ncc = String(procureSupplierConfirmGet_(row, H, ['NCC', 'NHA_CUNG_CAP', 'NHÀ CUNG CẤP']) || '').trim();
    if (!maDh) return;
    if (!ncc) ncc = 'Chưa cập nhật NCC';

    var key = maDh + '||' + ncc;
    if (!map[key]) {
      var supplier = procureSupplierConfirmReadSupplier_(ncc);
      var paymentTerm = procureSupplierConfirmPaymentText_(
        procureSupplierConfirmGet_(row, H, ['HINH_THUC_TT', 'HÌNH THỨC TT', 'HINH_THUC_THANH_TOAN', 'HTTT', 'THANH_TOAN']),
        procureSupplierConfirmGet_(row, H, ['THOI_HAN_TT', 'BALANCE_DUE_DAYS', 'SO_NGAY_THANH_TOAN_CON_LAI'])
      );
      var project  = String(procureSupplierConfirmGet_(row, H, ['TEN_DU_AN', 'TÊN DỰ ÁN', 'DU_AN', 'PROJECT']) || '').trim();
      var diemNhan = String(procureSupplierConfirmGet_(row, H, ['DIEM_NHAN', 'ĐIỂM NHẬN', 'DIEM NHAN', 'DELIVERY_POINT']) || '').trim();
      map[key] = {
        key: key,
        enabled: true,
        maDh: maDh,
        ncc: ncc,
        project: project,
        address: diemNhan,
        to: String(supplier.deliveryEmail || supplier.email || '').trim(),
        supplierEmail: String(supplier.email || '').trim(),
        paymentTerm: paymentTerm,
        fileBg: '',
        rowIndexes: [],
        lines: [],
        total: 0,
        warnings: []
      };
      if (!map[key].to) map[key].warnings.push('Chưa có email NCC trong sheet NCC');
    }

    var sl = procureSupplierConfirmNum_(procureSupplierConfirmGet_(row, H, ['SO_LUONG', 'SỐ LƯỢNG', 'SL', 'QTY']));
    var donGia = procureSupplierConfirmNum_(procureSupplierConfirmGet_(row, H, ['DON_GIA', 'ĐƠN GIÁ', 'DON GIA', 'UNIT_PRICE']));
    var thanhTien = procureSupplierConfirmNum_(procureSupplierConfirmGet_(row, H, ['THANH_TIEN', 'THÀNH TIỀN'])) || (sl * donGia);
    var tongTien = procureSupplierConfirmNum_(procureSupplierConfirmGet_(row, H, ['TONG_TIEN', 'TỔNG TIỀN', 'TONG CONG'])) || thanhTien;
    var vatRaw = procureSupplierConfirmGet_(row, H, ['VAT', 'THUE_SUAT', 'THUẾ SUẤT']);
    var eta = procureSupplierConfirmDate_(procureSupplierConfirmGet_(row, H, ['NGAY_NHAN', 'NGÀY NHẬN', 'NGAY GIAO HANG', 'DELIVERY_DATE']));

    var loaiHh   = String(procureSupplierConfirmGet_(row, H, ['LOAI_HH','LOẠI HH','LOAI HH','CATEGORY','HANG_MUC']) || '').trim();
    var ngayThue = procureSupplierConfirmDate_(procureSupplierConfirmGet_(row, H, ['NGAY_THUE','NGÀY THUÊ','RENTAL_START']));
    var ngayTra  = procureSupplierConfirmDate_(procureSupplierConfirmGet_(row, H, ['NGAY_TRA', 'NGÀY TRẢ', 'RENTAL_END']));
    map[key].rowIndexes.push(rowIndex);
    map[key].total += tongTien;
    var moTaNgan = String(procureSupplierConfirmGet_(row, H, ['MO_TA_NGAN','MÔ TẢ NGẮN','MO TA NGAN','MO_TA','DESCRIPTION']) || '').trim();
    var fileBgRow = String(procureSupplierConfirmGet_(row, H, ['FILE_BG','FILE BG','QUOTATION_FILE','BAOGIA']) || '').trim();
    if (fileBgRow && /^https?:\/\//i.test(fileBgRow) && !map[key].fileBg) {
      map[key].fileBg = fileBgRow;
    }
    map[key].lines.push({
      rowIndex: rowIndex,
      tenHang:  String(procureSupplierConfirmGet_(row, H, ['TEN_HANG','TÊN HÀNG','TEN HANG','ITEM_NAME']) || '').trim(),
      moTaNgan: moTaNgan,
      loaiHh:   loaiHh,
      soLuong:  sl,
      dvt:      String(procureSupplierConfirmGet_(row, H, ['DVT','DON_VI','ĐƠN VỊ']) || '').trim(),
      donGia:   donGia,
      vat:      vatRaw,
      vatText:  procureSupplierConfirmVatText_(vatRaw),
      thanhTien: thanhTien,
      tongTien:  tongTien,
      ngayNhan:  eta,
      ngayThue:  ngayThue,
      ngayTra:   ngayTra,
      isRental: false  // sẽ được đánh dấu trong buildGroups sau
    });
  });

  var groups = Object.keys(map).map(function(k) {
    var g = map[k];
    var firstEta = '';
    for (var i = 0; i < g.lines.length; i++) {
      if (g.lines[i].ngayNhan) { firstEta = g.lines[i].ngayNhan; break; }
    }
    // Tóm tắt mặt hàng từ lines (không lộ tên dự án nội bộ)
    var itemSummary = '';
    if (g.lines && g.lines.length) {
      var names = g.lines.map(function(l){ return String(l.tenHang || '').trim(); }).filter(Boolean);
      if (names.length === 1) {
        itemSummary = names[0].slice(0, 50);
      } else if (names.length > 1) {
        itemSummary = names[0].slice(0, 30) + ' và ' + (names.length - 1) + ' hàng hóa khác';
      }
    }
    g.itemSummary = itemSummary;
    // Phân loại tên gọi chung dựa vào LOAI_HH của lines
    var categoryLabel = (function() {
      var loais = g.lines.map(function(l){ return String(l.loaiHh || '').toLowerCase(); }).join(' ');
      var names = g.lines.map(function(l){ return String(l.tenHang || '').toLowerCase(); }).join(' ');
      var all = loais + ' ' + names;
      if (/thuê|thue|rental|muon/i.test(all))                                    return 'Đặt thuê thiết bị';
      if (/phần mềm|phan mem|software|license|bản quyền/i.test(all))            return 'Mua bản quyền phần mềm';
      if (/dịch vụ|dich vu|service|thi công|vận hành|setup|lắp đặt/i.test(all)) return 'Đặt dịch vụ';
      if (/in ấn|in an|print|quảng cáo|banner|backdrop/i.test(all))             return 'Đặt in ấn / quảng cáo';
      if (/thiết bị|thiet bi|máy|equipment|hardware|linh kiện/i.test(all))      return 'Mua thiết bị';
      if (/vật tư|vat tu|nguyên liệu|văn phòng phẩm|stationery/i.test(all))     return 'Mua vật tư';
      return 'Đặt mua hàng hóa';
    })();
    g.categoryLabel = categoryLabel;
    // Đánh dấu isRental từng dòng — dùng để tách bảng trong HTML
    g.lines.forEach(function(l) {
      l.isRental = !!(l.ngayThue || l.ngayTra ||
        /thuê|thue|rental|muon/i.test(l.loaiHh) ||
        /thuê|thue|cho thuê|rental/i.test(l.tenHang));
    });
    var hasRentalLines = g.lines.some(function(l){ return l.isRental; });
    var hasPurchaseLines = g.lines.some(function(l){ return !l.isRental; });
    g.hasMixedTypes = hasRentalLines && hasPurchaseLines;
    // Subject: bỏ PO, bắt đầu [GARENA PURCHASING]
    // Nếu đơn hỗn hợp thì dùng label chung hơn
    var subjectLabel = g.hasMixedTypes ? 'Đặt hàng tổng hợp (thuê & mua)' : categoryLabel;
    g.subject = '[Garena] - Xác nhận đặt hàng số {{PO}} - ' + g.ncc;

    var bodyLabel = g.hasMixedTypes
      ? 'đặt hàng gồm dịch vụ thiết bị và mua hàng hóa'
      : categoryLabel.toLowerCase();
    g.bodyText =
      'Xin chào Quý Nhà cung cấp ' + g.ncc + ',\n\n' +
      'Sau đây là thông tin đặt hàng của chúng tôi theo chi tiết bên dưới.\n\n' +
      'Đề nghị Quý Nhà cung cấp xác nhận và phản hồi trực tiếp trên chuỗi email này để đảm bảo tiến độ thực hiện.';

    return g;
  });

  groups.sort(function(a, b){ return String(a.maDh + a.ncc).localeCompare(String(b.maDh + b.ncc)); });
  return groups;
}

function procurePreviewSupplierConfirmEmails(rows) {
  try {
    return { success: true, data: { groups: procureSupplierConfirmBuildGroups_(rows) } };
  } catch (err) {
    return { success: false, message: err && err.message ? err.message : String(err) };
  }
}

// Render 1 bảng hàng hóa — isRentalTable=true thì dùng cột ngày thuê/trả
function procureSupplierConfirmOneTable_(lines, isRentalTable, startIdx) {
  var headerBg = isRentalTable ? '#0f4c81' : '#1e3a5f';
  var borderC  = '#dde3ec';
  var td       = ';border-top:1px solid ' + borderC;
  var th       = 'padding:11px 12px;font-weight:600;font-family:Arial,Helvetica,sans-serif;font-size:12.5px;color:#ffffff;';
  var totalAmt = 0;
  lines.forEach(function(l){ totalAmt += (l.tongTien || 0); });

  var html = '<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:13.5px;border:1px solid ' + borderC + '">';
  html += '<thead><tr style="background:' + headerBg + '">' +
    '<th style="' + th + 'text-align:center;width:30px">#</th>' +
    '<th style="' + th + 'text-align:left;min-width:220px">Tên hàng hóa / Dịch vụ</th>' +
    '<th style="' + th + 'text-align:center;width:60px">SL</th>' +
    '<th style="' + th + 'text-align:left;width:55px">ĐVT</th>' +
    '<th style="' + th + 'text-align:right;width:130px">Đơn giá (₫)</th>' +
    '<th style="' + th + 'text-align:center;width:55px">VAT</th>';
  if (isRentalTable) {
    html += '<th style="' + th + 'text-align:center;width:110px">Ngày thuê</th>' +
            '<th style="' + th + 'text-align:center;width:110px">Ngày trả</th>';
  } else {
    html += '<th style="' + th + 'text-align:center;width:120px">Ngày nhận dự kiến</th>';
  }
  html += '<th style="' + th + 'text-align:right;width:145px">Thành tiền (₫)</th></tr></thead><tbody>';

  lines.forEach(function(l, i) {
    var bg = i % 2 === 0 ? '#ffffff' : '#f7f9fc';
    var moTaBlock = l.moTaNgan
      ? '<div style="margin-top:5px;padding:5px 9px;background:#f1f5f9;border-left:3px solid #94a3b8;border-radius:0 5px 5px 0;font-size:12px;color:#475569;line-height:1.5;font-style:italic;">' + escapeHtml_(l.moTaNgan) + '</div>'
      : '';
    var loaiBlock = l.loaiHh
      ? '<div style="margin-top:4px;display:inline-block;padding:1px 7px;background:#e2e8f0;border-radius:999px;font-size:11px;color:#64748b;font-weight:600;">' + escapeHtml_(l.loaiHh) + '</div>'
      : '';
    html += '<tr style="background:' + bg + '">' +
      '<td style="padding:11px 10px' + td + ';text-align:center;color:#94a3b8;font-size:12px;font-weight:600;vertical-align:top">' + (startIdx + i + 1) + '</td>' +
      '<td style="padding:11px 14px' + td + ';vertical-align:top">' +
        '<div style="font-weight:700;color:#0f172a;line-height:1.4;font-size:13.5px">' + escapeHtml_(l.tenHang || '–') + '</div>' +
        moTaBlock + loaiBlock +
      '</td>' +
      '<td style="padding:11px 10px' + td + ';text-align:center;white-space:nowrap;font-weight:700;vertical-align:top">' + escapeHtml_(String(l.soLuong || '–')) + '</td>' +
      '<td style="padding:11px 10px' + td + ';white-space:nowrap;color:#64748b;vertical-align:top">' + escapeHtml_(l.dvt || '–') + '</td>' +
      '<td style="padding:11px 12px' + td + ';text-align:right;white-space:nowrap;vertical-align:top">' + escapeHtml_(procureSupplierConfirmMoney_(l.donGia || 0)) + '</td>' +
      '<td style="padding:11px 8px' + td + ';text-align:center;white-space:nowrap;vertical-align:top">' +
        '<span style="display:inline-block;padding:2px 6px;background:#fff7ed;border-radius:999px;font-size:11.5px;color:#9a3412;font-weight:700">' + escapeHtml_(l.vatText || '–') + '</span>' +
      '</td>';
    if (isRentalTable) {
      html += '<td style="padding:11px 10px' + td + ';text-align:center;white-space:nowrap;vertical-align:top">' + escapeHtml_(l.ngayThue || '–') + '</td>' +
              '<td style="padding:11px 10px' + td + ';text-align:center;white-space:nowrap;vertical-align:top">' + escapeHtml_(l.ngayTra  || '–') + '</td>';
    } else {
      html += '<td style="padding:11px 10px' + td + ';text-align:center;white-space:nowrap;vertical-align:top">' + escapeHtml_(l.ngayNhan || '–') + '</td>';
    }
    html += '<td style="padding:11px 14px' + td + ';text-align:right;white-space:nowrap;font-weight:800;color:#1e3a5f;font-size:13.5px;vertical-align:top">' +
      escapeHtml_(procureSupplierConfirmMoney_(l.tongTien || 0)) + ' ₫</td></tr>';
  });

  var colSpan = isRentalTable ? 8 : 7;
  html += '<tr style="background:#f1f5f9;">' +
    '<td colspan="' + colSpan + '" style="padding:12px 14px;border-top:2px solid #c7d7f4;text-align:right;font-size:13px;font-weight:700;color:#374151;font-family:Arial,Helvetica,sans-serif;">Tổng cộng (đã gồm VAT):</td>' +
    '<td style="padding:12px 14px;border-top:2px solid #c7d7f4;text-align:right;white-space:nowrap;font-size:15px;font-weight:800;color:#1e3a5f;font-family:Arial,Helvetica,sans-serif;">' +
      escapeHtml_(procureSupplierConfirmMoney_(totalAmt)) + ' ₫</td>' +
  '</tr>';

  html += '</tbody></table>';
  return html;
}

// Entry point — tách 2 bảng nếu đơn hỗn hợp thuê+mua
function procureSupplierConfirmTableHtml_(lines) {
  var W = 'font-family:Arial,Helvetica,sans-serif;';
  lines = lines || [];
  var rentalLines   = lines.filter(function(l){ return  l.isRental; });
  var purchaseLines = lines.filter(function(l){ return !l.isRental; });
  var hasMixed = rentalLines.length > 0 && purchaseLines.length > 0;
  var html = '';
  if (hasMixed) {
    // ── Bảng 1: Phần thuê thiết bị / dịch vụ ──
    html += '<table width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-bottom:6px">' +
      '<div style="font-size:11px;font-weight:700;color:#0f4c81;text-transform:uppercase;letter-spacing:.5px;padding:8px 0 4px;' + W + '">&#9632; Phần thuê thiết bị / dịch vụ</div>' +
      procureSupplierConfirmOneTable_(rentalLines, true, 0) +
      '</td></tr></table>';
    // ── Bảng 2: Phần mua hàng hóa / vật tư ──
    html += '<table width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-top:14px">' +
      '<div style="font-size:11px;font-weight:700;color:#1e3a5f;text-transform:uppercase;letter-spacing:.5px;padding:8px 0 4px;' + W + '">&#9632; Phần mua hàng hóa / vật tư</div>' +
      procureSupplierConfirmOneTable_(purchaseLines, false, rentalLines.length) +
      '</td></tr></table>';
  } else if (rentalLines.length > 0) {
    html = procureSupplierConfirmOneTable_(rentalLines, true, 0);
  } else {
    html = procureSupplierConfirmOneTable_(purchaseLines, false, 0);
  }
  return html;
}

function procureSupplierConfirmHtml_(group, authoritative) {
  var body        = String(group.bodyText || authoritative.bodyText || '').trim();
  var paymentTerm = String(group.paymentTerm || authoritative.paymentTerm || '').trim();
  var totalText   = procureSupplierConfirmMoney_(authoritative.total || 0);
  var poNo        = escapeHtml_(authoritative.poNo || '');
  var lines       = authoritative.lines || [];

  // Ngày giao đầu tiên
  var firstEta = '';
  for (var i = 0; i < lines.length; i++) {
    if (lines[i].ngayNhan) { firstEta = lines[i].ngayNhan; break; }
  }

  var W  = 'font-family:Arial,Helvetica,sans-serif;';
  var BG = 'background:#edf1f7;padding:24px 12px;' + W;

  // ── [1] HEADER — dùng <table> thật, không dùng display:table ────
  var header =
    '<table width="100%" cellpadding="0" cellspacing="0" style="background:#1e3a5f">' +
    '<tr>' +
      '<td style="padding:16px 24px;vertical-align:middle">' +
        '<img src="' + GARENA_UI.LOGO + '" alt="Garena" height="30" style="display:block">' +
      '</td>' +
      '<td style="padding:16px 24px;vertical-align:middle;text-align:right">' +
        '<span style="color:#ffffff;font-size:13.5px;font-weight:600;' + W + '">Phòng Mua Hàng Garena Việt Nam</span>' +
      '</td>' +
    '</tr>' +
    '</table>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="background:#f97316">' +
    '<tr><td style="padding:12px 24px">' +
      '<div style="color:#ffffff;font-size:17px;font-weight:700;letter-spacing:.4px;' + W + '">XÁC NHẬN ĐẶT HÀNG</div>' +
      (poNo ? '<div style="color:#fff3e0;font-size:12px;margin-top:2px;' + W + '">' + poNo + '</div>' : '') +
    '</td></tr>' +
    '</table>';

  // ── [2] BODY ─────────────────────────────────────────────────────
  var bodySection =
    '<table width="100%" cellpadding="0" cellspacing="0">' +
    '<tr><td style="padding:24px 32px 16px;font-size:15px;line-height:1.8;color:#1f2937;' + W + '">' +
      escapeHtml_(body).replace(/\n/g, '<br>') +
    '</td></tr></table>';

  // ── [3] INFO BAR — <table> 4 cột ─────────────────────────────────
  var lbStyle = 'font-size:11px;color:#6b7280;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;' + W;
  var vbStyle = 'font-size:14px;color:#1e3a5f;font-weight:700;' + W;
  var nccAddress = escapeHtml_(authoritative.address || group.address || '');
  var infoBar =
    '<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;background:#f1f5ff;border:1px solid #c7d7f4;border-radius:6px">' +
    '<tr>' +
      '<td width="18%" style="padding:14px 18px;border-right:1px solid #c7d7f4;vertical-align:top">' +
        '<div style="' + lbStyle + '">Mã PO</div>' +
        '<div style="font-size:15px;color:#e05c00;font-weight:800;' + W + '">' + (poNo || '–') + '</div>' +
      '</td>' +
      '<td width="17%" style="padding:14px 18px;border-right:1px solid #c7d7f4;vertical-align:top">' +
        '<div style="' + lbStyle + '">Ngày giao dự kiến</div>' +
        '<div style="' + vbStyle + '">' + escapeHtml_(firstEta || 'Theo lịch đã thống nhất') + '</div>' +
      '</td>' +
      '<td width="22%" style="padding:14px 18px;border-right:1px solid #c7d7f4;vertical-align:top">' +
        '<div style="' + lbStyle + '">Điều khoản thanh toán</div>' +
        '<div style="' + vbStyle + '">' + escapeHtml_(paymentTerm || '–') + '</div>' +
      '</td>' +
      '<td width="22%" style="padding:14px 18px;border-right:1px solid #c7d7f4;vertical-align:top">' +
        '<div style="' + lbStyle + '">Điểm nhận hàng</div>' +
        '<div style="font-size:13px;color:#374151;line-height:1.5;' + W + '">' + (nccAddress || '–') + '</div>' +
      '</td>' +
      '<td style="padding:14px 18px;vertical-align:top;text-align:right">' +
        '<div style="' + lbStyle + '">Tổng giá trị</div>' +
        '<div style="font-size:18px;color:#e05c00;font-weight:800;font-family:Georgia,serif;">' + escapeHtml_(totalText) + ' VND</div>' +
      '</td>' +
    '</tr></table>';

  // ── [4] TABLE hàng hóa ────────────────────────────────────────────
  var tableSection = procureSupplierConfirmTableHtml_(lines);

  // ── [5] FOOTER NOTE ──────────────────────────────────────────────
  var footerNote =
    '<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px">' +
    '<tr><td style="padding:14px 18px;background:#fffbeb;border-left:4px solid #f97316;font-size:14px;color:#92400e;line-height:1.65;' + W + '">' +
      'Nếu có bất kỳ điều chỉnh nào về số lượng, đơn giá hoặc ngày giao hàng, vui lòng phản hồi trực tiếp trong email này.' +
    '</td></tr></table>';

  // ── [6] LEGAL ────────────────────────────────────────────────────
  var legal =
    '<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:0;border-top:1px solid #e5e7eb;background:#f9fafb">' +
    '<tr><td style="padding:10px 24px;font-size:11px;color:#9ca3af;text-align:center;' + W + '">' +
      'Email này được gửi tự động từ hệ thống Phòng Mua Hàng Garena Việt Nam' +
    '</td></tr></table>';

  // ── WRAPPER ──────────────────────────────────────────────────────
  return (
    '<div style="margin:0;' + BG + '">' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="max-width:900px;margin:0 auto">' +
    '<tr><td style="background:#ffffff;border:1px solid #d1dae8;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(30,58,95,.10);padding:0">' +
      header +
      '<table width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:0 32px">' +
        bodySection +
        infoBar +
        tableSection +
        footerNote +
      '</td></tr></table>' +
      legal +
    '</td></tr></table>' +
    '</div>'
  );
}

function procurePreviewPoNumbers(groups) {
  try {
    groups = Array.isArray(groups) ? groups : [];
    var result = groups.map(function(g) {
      var existing = poNum_findExisting_(g.maDh, g.ncc);
      return {
        maDh: g.maDh,
        ncc: g.ncc,
        poNo: existing || '(sẽ tạo mới khi gửi)',
        isNew: !existing
      };
    });
    return { success: true, data: result };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

// ══════════════════════════════════════════════════════════════════
// MODULE: PO NUMBER — Mã đặt hàng tự động gắn với email NCC
// Format: PO-[NCC_CODE]-YYYYMM-XXXX
// NCC_CODE = 3 ký tự viết tắt tên NCC (tự động trích xuất)
// XXXX     = sequence riêng từng NCC theo tháng — NCC chỉ thấy số của chính mình
// Counter lưu trong PropertiesService theo key riêng mỗi NCC+tháng
// ══════════════════════════════════════════════════════════════════

var PO_NUM_CFG = {
  COL_PO_NO:     'PO_NO',
  COL_PO_DATE:   'PO_DATE',
  COL_PO_STATUS: 'PO_STATUS',
  COL_PO_BY:     'PO_BY',
  STATUS_SENT:   'Đã gửi NCC'
};

/**
 * Trích 3 ký tự mã NCC từ TÊN THƯƠNG HIỆU (2 từ cuối sau khi bỏ từ chung).
 * Tên công ty VN = [Loại hình] [Ngành] [TÊN THƯƠNG HIỆU]
 * Ví dụ:
 *   CÔNG TY CP TM DV PHONG VŨ       → PVU
 *   CÔNG TY TNHH ĐĂNG DI            → DDI
 *   FPT TELECOM                     → FPT
 *   CÔNG TY CP PHẦN MỀM LẠC VIỆT   → LVI
 */
function poNum_nccCode_(ncc) {
  var STOP = /^(CONG|TY|TNHH|CO|LTD|LLC|JSC|INC|JOINT|STOCK|VIET|VINA|VIETNAM|NAM|GROUP|CORP|SX|TM|DV|MTV|CP|PHAN|PTE|AND|THE|VA|SAIGON|HANOI|HCMC|ASIA|GLOBAL|INTERNATIONAL|INTL|TECHNOLOGY|TECHNOLOGIES|TELECOM|SOLUTION|SOLUTIONS|SERVICES|SERVICE|DIGITAL|SYSTEMS|SYSTEM|TRADING|COMMERCE|TECH|MEM|THIET|GIAI|PHAP|NGHE)$/i;
  var raw = String(ncc || '').toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111|\u0110/gi, 'D')
    .replace(/[^A-Z0-9\s]/g, ' ').trim();
  var all   = raw.split(/\s+/);
  var words = all.filter(function(w){ return w.length >= 2 && !STOP.test(w); });
  if (words.length === 0) words = all.slice(-2);
  var code = '';
  if (words.length === 1) {
    code = words[0].slice(0, 3);
  } else {
    var a = words[words.length - 2];
    var b = words[words.length - 1];
    code = a[0] + b.slice(0, 2);
  }
  return code.slice(0, 3).padEnd(3, 'X').toUpperCase();
}

/**
 * Tạo mã PO mới: PO-[NCC_CODE]-YYYYMM-XXXX
 * Sequence riêng từng NCC theo tháng — NCC không suy ra được tổng đơn hệ thống.
 * Nếu đã có PO cho cặp (maDh, ncc) thì tái sử dụng.
 */
function poNum_generate_(maDh, ncc) {
  var existing = poNum_findExisting_(maDh, ncc);
  if (existing) return existing;

  var nccCode = poNum_nccCode_(ncc);
  var year = String(new Date().getFullYear());
  var prefix = 'PO-' + nccCode + '-' + year;
  var key = 'POSEQ_' + nccCode + '_' + year;  // counter riêng từng NCC theo năm

  var lock = LockService.getScriptLock();
  var poNo;
  try {
    lock.waitLock(6000);
    var props = PropertiesService.getScriptProperties();
    var seq = parseInt(props.getProperty(key) || '0', 10) + 1;
    props.setProperty(key, String(seq));
    poNo = prefix + '-' + ('000' + seq).slice(-4);
  } finally {
    lock.releaseLock();
  }
  return poNo;
}

/**
 * Tìm PO_NO đã có trong DATA cho cặp (maDh, ncc) — tránh tạo trùng
 */
function poNum_findExisting_(maDh, ncc) {
  try {
    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var H = _headers_(sh);
    var poCol = H['PO_NO'];
    var maCol = H['MA_DH'];
    var nccCol = H['NCC'];
    if (!poCol || !maCol || !nccCol) return null;
    var lastRow = sh.getLastRow();
    if (lastRow < 2) return null;
    var vals = sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).getValues();
    for (var i = 0; i < vals.length; i++) {
      var row = vals[i];
      if (String(row[maCol - 1] || '').trim() === String(maDh).trim() &&
          String(row[nccCol - 1] || '').trim() === String(ncc).trim()) {
        var existing = String(row[poCol - 1] || '').trim();
        if (existing) return existing;
      }
    }
  } catch (_) {}
  return null;
}

/**
 * Ghi PO_NO, PO_DATE, PO_STATUS, PO_BY vào các dòng rowIndexes trong DATA
 */
function poNum_writeBack_(rowIndexes, poNo, actor) {
  try {
    var sh = _getSheet_(CONFIG.SHEET_DATA);
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];

    // ensureCol: tìm hoặc tạo cột với tên header cho trước
    function ensureCol(name) {
      var idx = headers.findIndex(function(h){ return String(h||'').trim().toUpperCase() === name.toUpperCase(); });
      if (idx >= 0) return idx + 1;
      var newCol = sh.getLastColumn() + 1;
      sh.getRange(1, newCol).setValue(name);
      headers.push(name); // cập nhật local array
      return newCol;
    }

    var cNo   = ensureCol(PO_NUM_CFG.COL_PO_NO);
    var cDate = ensureCol(PO_NUM_CFG.COL_PO_DATE);
    var cSt   = ensureCol(PO_NUM_CFG.COL_PO_STATUS);
    var cBy   = ensureCol(PO_NUM_CFG.COL_PO_BY);

    var now = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
    rowIndexes.forEach(function(r) {
      sh.getRange(r, cNo).setValue(poNo);
      sh.getRange(r, cDate).setValue(now);
      sh.getRange(r, cSt).setValue(PO_NUM_CFG.STATUS_SENT);
      sh.getRange(r, cBy).setValue(actor || '');
    });
    SpreadsheetApp.flush();
  } catch (e) {
    Logger.log('poNum_writeBack_ error: ' + e);
  }
}

/**
 * Trả về preview PO_NO cho frontend (trước khi gửi)
 */
function procurePreviewPoNumbers(groups) {
  try {
    groups = Array.isArray(groups) ? groups : [];
    var result = groups.map(function(g) {
      var existing = poNum_findExisting_(g.maDh, g.ncc);
      return {
        maDh: g.maDh,
        ncc: g.ncc,
        poNo: existing || '(sẽ tạo mới khi gửi)',
        isNew: !existing
      };
    });
    return { success: true, data: result };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function procureSendSupplierConfirmEmails(payload) {
  try {
    payload = payload || {};
    var groups = Array.isArray(payload.groups) ? payload.groups : [];
    var ccCommon = mergeCc_(String(payload.cc || '').replace(/[\r\n]+/g, ' ').trim());
    if (!groups.length) return { success: false, message: 'Không có email NCC nào để gửi', results: [] };

    var actor = Session.getActiveUser().getEmail() || '';
    var results = [];
    groups.forEach(function(g) {
      try {
        var to = String(g.to || '').replace(/[\r\n]+/g, ' ').trim();
        if (!/@/.test(to)) throw new Error('Email NCC không hợp lệ hoặc đang trống.');
        var rowList = (Array.isArray(g.rowIndexes) ? g.rowIndexes : []).map(function(r){ return parseInt(r, 10); }).filter(function(r){ return r && r > 1; });
        var rebuilt = procureSupplierConfirmBuildGroups_(rowList).filter(function(x) {
          return String(x.maDh) === String(g.maDh) && String(x.ncc) === String(g.ncc);
        })[0];
        if (!rebuilt) throw new Error('Không tìm thấy dữ liệu DATA phù hợp cho group NCC.');

        // ── Tạo / lấy lại PO_NO ────────────────────────────────
        var poNo = poNum_generate_(rebuilt.maDh, rebuilt.ncc);
        rebuilt.poNo = poNo;

        // ── Ghi PO_NO vào DATA trước khi gửi ───────────────────
        poNum_writeBack_(rebuilt.rowIndexes, poNo, actor);

        // ── Subject — không lộ PO_NO, chỉ dùng label từ buildGroups ─
        var rawSubject = String(g.subject || rebuilt.subject || '').replace(/[\r\n]+/g, ' ').trim();
        var subject = rawSubject.replace('{{PO}}', poNo);

        var html = procureSupplierConfirmHtml_(g, rebuilt);

        // Đính kèm file báo giá nếu có
        var attachments = [];
        var fileBgUrl = String(rebuilt.fileBg || g.fileBg || '').trim();
        if (fileBgUrl && /^https?:\/\//i.test(fileBgUrl)) {
          var fileId = (function(url) {
            var m = url.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
            if (m) return m[1];
            m = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
            if (m) return m[1];
            return '';
          })(fileBgUrl);
          if (fileId) {
            try {
              var file = DriveApp.getFileById(fileId);
              var blob = file.getBlob();
              blob.setName('BaoGia_' + String(rebuilt.maDh).replace(/[^a-zA-Z0-9_-]/g,'_') + '_' + file.getName());
              attachments.push(blob);
            } catch (eAttach) {
              Logger.log('procureSendSupplierConfirmEmails attach skip: ' + eAttach.message);
            }
          }
        }

        // Gửi email (có hoặc không có attachment)
        var sendOpts = { htmlBody: html, name: 'Phòng Mua Hàng Garena VN' };
        if (ccCommon) sendOpts.cc = ccCommon;
        if (attachments.length) sendOpts.attachments = attachments;
        try {
          GmailApp.sendEmail(to, subject, '', sendOpts);
        } catch (eSend) {
          delete sendOpts.attachments;
          GmailApp.sendEmail(to, subject, '', sendOpts);
        }
        try {
          if (typeof logHistorySafe_ === 'function') {
            logHistorySafe_(rebuilt.maDh, rebuilt.ncc, to, rebuilt.project || '', 'XÁC NHẬN NCC', 'ĐÃ GỬI', 'PO: ' + poNo + ' | Rows: ' + rebuilt.rowIndexes.join(','));
          }
        } catch (_) {}
        results.push({ ok: true, maDh: rebuilt.maDh, ncc: rebuilt.ncc, poNo: poNo, to: to, rowIndexes: rebuilt.rowIndexes, message: 'Đã gửi · ' + poNo });
      } catch (errOne) {
        results.push({ ok: false, maDh: g.maDh || '', ncc: g.ncc || '', poNo: '', to: g.to || '', rowIndexes: g.rowIndexes || [], message: errOne && errOne.message ? errOne.message : String(errOne) });
      }
    });

    var ok = results.filter(function(r){ return r.ok; }).length;
    return { success: ok === results.length, results: results, message: 'Đã gửi ' + ok + '/' + results.length + ' email NCC' };
  } catch (err) {
    return { success: false, message: err && err.message ? err.message : String(err), results: [] };
  }
}