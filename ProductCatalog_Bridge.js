// ═══════════════════════════════════════════════════════════
//  ProductCatalog_Bridge_v2.gs — Backend cho Product Catalog
//  Project: PCS V3.1 – Garena Purchasing VN
// ═══════════════════════════════════════════════════════════

/* ── CONFIG ── */
const CATALOG_CFG = {
  // ID trang tính chính (có sheet DATA)
  MAIN_SS_ID: '1Nr5JVquC87Lh4IlPnvSJbbGmvPbntG0YlFnh77VZl6o',
  MAIN_SHEET: 'DATA',

  // ID sổ kho — sheet HANG_TON
  // Headers thực tế: MHH | KHO | TEAM | TEN_HANG | DVT | SO_LUONG_NHAP | SO_LUONG_XUAT | SO_LUONG_TON | DON_GIA | THUE_SUAT | TONG_TIEN | SO_PR | NCC | BIN | PM
  WH_SS_ID: '15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc',
  WH_SHEET: 'HANG_TON',

  // Sheet báo cáo truy cập (tự tạo nếu chưa có)
  LOG_SHEET: 'CATALOG_ACCESS_LOG',

  // Whitelist email — [] = tất cả @garena.vn được vào
  WHITELIST: [],

  // Email trong danh sach nay duoc xem toan bo don hang tracking.
  TRACKING_VIEW_ALL_WHITELIST: [
    'tuyenchinh.vo@garena.vn',
    'minhtri@garena.vn'
  ],

  // Cột được phép xem từ sheet DATA (bảo mật)
  ALLOWED_COLS: [
    'MA_DH','TIEN_TRINH','EMAIL','TEN','TEAM','TEN_DU_AN',
    'LOAI_HH','TEN_HANG','MO_TA_NGAN',
    'SO_LUONG','DON_GIA','VAT','TONG_TIEN','DVT','NCC',
    'SO_PR','MA_HANG','MHH','NAM_SX','NGAY_YC','NGAY_NHAN','NGAY_THUC_NHAN',
    'THOI_HAN_TT','NHAP_KHO',
    'IMAGE_URL','DRIVE_FILE_ID'
  ]
};

/* ════════════════════════════════════════
   AUTH HELPER
════════════════════════════════════════ */
function catalogCheckAuth_() {
  const email = Session.getActiveUser().getEmail();
  if (!email) throw new Error('Không thể xác thực tài khoản. Vui lòng đăng nhập Google.');
  if (!email.endsWith('@garena.vn') && !email.endsWith('@sea.com')) {
    throw new Error('Tài khoản không được phép truy cập. Chỉ @garena.vn / @sea.com.');
  }
  if (CATALOG_CFG.WHITELIST.length > 0 && !CATALOG_CFG.WHITELIST.includes(email)) {
    throw new Error('Tài khoản của bạn chưa được cấp quyền xem danh mục này.');
  }
  return email;
}

/* ════════════════════════════════════════
   MAIN SHEET HELPER
════════════════════════════════════════ */
function catalogGetSheet_() {
  return SpreadsheetApp
    .openById(CATALOG_CFG.MAIN_SS_ID)
    .getSheetByName(CATALOG_CFG.MAIN_SHEET);
}

function catalogNormEmail_(v) {
  return String(v || '').trim().toLowerCase();
}

function catalogNormKey_(v) {
  return String(v || '').trim().toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/Đ/g, 'D').replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function catalogHeaderMap_(headers) {
  const H = {};
  headers.forEach((h, i) => {
    const key = catalogNormKey_(h);
    if (key && H[key] === undefined) H[key] = i;
  });
  return H;
}

function catalogCol_(H, names) {
  for (const name of names) {
    const key = catalogNormKey_(name);
    if (H[key] !== undefined) return H[key];
  }
  return -1;
}

function catalogGet_(row, H, names) {
  const c = catalogCol_(H, names);
  return c >= 0 ? row[c] : '';
}

function catalogNum_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const s = String(v || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return isFinite(n) ? n : 0;
}

function catalogDateText_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy');
  return String(v).trim();
}

function catalogDateSort_(v) {
  if (!v) return 0;
  if (v instanceof Date) return v.getTime();
  const s = String(v).trim();
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    const y = Number(m[3].length === 2 ? '20' + m[3] : m[3]);
    return new Date(y, Number(m[2]) - 1, Number(m[1])).getTime() || 0;
  }
  const t = new Date(s).getTime();
  return isNaN(t) ? 0 : t;
}

function catalogTrackingCanViewAll_(email) {
  const list = (CATALOG_CFG.TRACKING_VIEW_ALL_WHITELIST || []).map(catalogNormEmail_);
  return list.includes(catalogNormEmail_(email));
}

function catalogTrackingRowWhitelist_(row, H) {
  const raw = String(catalogGet_(row, H, [
    'TRACKING_WHITELIST', 'VIEW_WHITELIST', 'EMAIL_WHITELIST',
    'WHITELIST', 'DS_EMAIL_XEM', 'EMAIL_DUOC_XEM', 'SHARED_WITH'
  ]) || '');
  return raw.split(/[,\n;]+/).map(catalogNormEmail_).filter(Boolean);
}

function catalogTrackingRowEmail_(row, H) {
  return catalogNormEmail_(catalogGet_(row, H, [
    'EMAIL', 'MAIL', 'USER_EMAIL', 'EMAIL_USER', 'EMAIL_DAT_HANG',
    'NGUOI_DAT_EMAIL', 'EMAIL_NGUOI_YC', 'MAIL_NGUOI_YC'
  ]));
}

function catalogReadMyData_() {
  const email = catalogCheckAuth_();
  const sheet = catalogGetSheet_();
  if (!sheet) throw new Error('Khong tim thay sheet DATA.');

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    return {
      email,
      canViewAll: catalogTrackingCanViewAll_(email),
      headers: data[0] || [],
      H: {},
      rows: [],
      debug: { activeEmail: email, totalDataRows: 0, emailMatches: 0, whitelistMatches: 0, allowedRows: 0 }
    };
  }

  const headers = data[0].map(h => String(h || '').trim());
  const H = catalogHeaderMap_(headers);
  const myEmail = catalogNormEmail_(email);
  const canViewAll = catalogTrackingCanViewAll_(email);
  const debug = {
    activeEmail: email,
    canViewAll,
    totalDataRows: data.length - 1,
    emailMatches: 0,
    whitelistMatches: 0,
    allowedRows: 0,
    hasEmailCol: catalogCol_(H, ['EMAIL', 'MAIL', 'USER_EMAIL', 'EMAIL_USER', 'EMAIL_DAT_HANG', 'NGUOI_DAT_EMAIL', 'EMAIL_NGUOI_YC', 'MAIL_NGUOI_YC']) >= 0,
    hasTrackingWhitelistCol: catalogCol_(H, ['TRACKING_WHITELIST', 'VIEW_WHITELIST', 'EMAIL_WHITELIST', 'WHITELIST', 'DS_EMAIL_XEM', 'EMAIL_DUOC_XEM', 'SHARED_WITH']) >= 0
  };

  const rows = [];
  for (let r = 1; r < data.length; r++) {
    const row = data[r];
    const rowEmail = catalogTrackingRowEmail_(row, H);
    const rowWhitelist = catalogTrackingRowWhitelist_(row, H);
    const emailMatched = rowEmail === myEmail;
    const whitelistMatched = rowWhitelist.includes(myEmail);
    if (emailMatched) debug.emailMatches += 1;
    if (whitelistMatched) debug.whitelistMatches += 1;
    if (!canViewAll && !emailMatched && !whitelistMatched) continue;
    debug.allowedRows += 1;
    rows.push({ rowIndex: r + 1, values: row });
  }
  return { email, canViewAll, headers, H, rows, debug };
}

/* ════════════════════════════════════════
   GET ITEMS (filtered columns)
════════════════════════════════════════ */
function catalogGetItems() {
  let pack;
  try {
    pack = catalogReadMyData_();
  } catch(e) {
    return { success:false, message:e.message };
  }
  if (!pack.rows.length) return { success:true, data:[], debug:pack.debug };

  const headers = pack.headers.map(h => String(h).trim().toUpperCase());
  const allowed = CATALOG_CFG.ALLOWED_COLS.map(c => c.toUpperCase());
  const colMap = {};
  headers.forEach((h, i) => { if (allowed.includes(h)) colMap[h] = i; });

  const items = [];
  for (const packRow of pack.rows) {
    const row = packRow.values;
    const cTen = headers.indexOf('TEN_HANG');
    const cMa = headers.indexOf('MA_HANG');
    if ((cTen >= 0 && !row[cTen]) && (cMa >= 0 && !row[cMa])) continue;
    const item = { rowIndex: packRow.rowIndex };
    for (const col of allowed) {
      if (colMap[col] !== undefined) {
        let val = row[colMap[col]];
        if (val instanceof Date) val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'dd/MM/yyyy');
        item[col] = val !== undefined && val !== null ? val : '';
      }
    }
    items.push(item);
  }
  pack.debug.returnedItems = items.length;
  return { success:true, data:items, debug:pack.debug };
}
function catalogGetWarehouse() {
  catalogCheckAuth_();
  try {
    const ss    = SpreadsheetApp.openById(CATALOG_CFG.WH_SS_ID);
    const sheet = ss.getSheetByName(CATALOG_CFG.WH_SHEET);
    if (!sheet) return { success:false, message:'Không tìm thấy sheet HANG_TON.' };

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return { success:true, data:[] };

    const headers = data[0].map(h => String(h).trim().toUpperCase());
    const rows = [];
    for (let r = 1; r < data.length; r++) {
      const row = data[r];
      if (!row[0] && !row[1]) continue; // skip blank
      const obj = {};
      headers.forEach((h, i) => {
        let val = row[i];
        if (val instanceof Date) val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'dd/MM/yyyy');
        obj[h] = val !== undefined && val !== null ? val : '';
      });
      rows.push(obj);
    }
    return { success:true, data:rows };
  } catch(e) {
    return { success:false, message:'Lỗi đọc sổ kho: ' + e.message };
  }
}

/* ════════════════════════════════════════
   BOOTSTRAP — load tất cả 1 lần
════════════════════════════════════════ */
function catalogGetMyOrders() {
  let email;
  try {
    email = catalogCheckAuth_();
  } catch(e) {
    return { success:false, message:e.message };
  }

  const sheet = catalogGetSheet_();
  if (!sheet) return { success:false, message:'Khong tim thay sheet DATA.' };

  const data = sheet.getDataRange().getValues();
  const canViewAll = catalogTrackingCanViewAll_(email);
  if (data.length < 2) return { success:true, data:{ userEmail:email, canViewAll:canViewAll, orders:[], orderLines:[], stats:{} } };

  const H = catalogHeaderMap_(data[0].map(h => String(h || '').trim()));
  const myEmail = catalogNormEmail_(email);
  const ordersMap = {};
  const orderLines = [];
  const dbg = {
    activeEmail: email,
    canViewAll: canViewAll,
    totalDataRows: Math.max(0, data.length - 1),
    emailMatches: 0,
    whitelistMatches: 0,
    allowedRows: 0,
    hasTrackingWhitelistCol: catalogCol_(H, ['TRACKING_WHITELIST', 'VIEW_WHITELIST', 'EMAIL_WHITELIST', 'WHITELIST', 'DS_EMAIL_XEM', 'EMAIL_DUOC_XEM', 'SHARED_WITH']) >= 0,
    hasEmailCol: catalogCol_(H, ['EMAIL', 'MAIL', 'USER_EMAIL', 'EMAIL_USER', 'EMAIL_DAT_HANG', 'NGUOI_DAT_EMAIL', 'EMAIL_NGUOI_YC', 'MAIL_NGUOI_YC']) >= 0
  };

  for (let r = 1; r < data.length; r++) {
    const row = data[r];
    const rowEmail = catalogNormEmail_(catalogGet_(row, H, ['EMAIL', 'MAIL', 'USER_EMAIL', 'EMAIL_USER', 'EMAIL_DAT_HANG', 'NGUOI_DAT_EMAIL', 'EMAIL_NGUOI_YC', 'MAIL_NGUOI_YC']));
    const rowWhitelist = catalogTrackingRowWhitelist_(row, H);
    const emailMatched = rowEmail === myEmail;
    const whitelistMatched = rowWhitelist.includes(myEmail);
    if (emailMatched) dbg.emailMatches += 1;
    if (whitelistMatched) dbg.whitelistMatches += 1;
    const rowAllowed = emailMatched || whitelistMatched;
    if (!canViewAll && !rowAllowed) continue;
    dbg.allowedRows += 1;

    const maDh = String(catalogGet_(row, H, ['MA_DH', 'MA DON HANG', 'MÃ ĐƠN HÀNG', 'SO_DH', 'ORDER_ID']) || '').trim();
    const soPr = String(catalogGet_(row, H, ['SO_PR', 'PR', 'PR_NO']) || '').trim();
    const id = maDh || soPr || ('ROW-' + (r + 1));
    const qty = catalogNum_(catalogGet_(row, H, ['SO_LUONG', 'SỐ LƯỢNG', 'SL', 'QTY']));
    const price = catalogNum_(catalogGet_(row, H, ['DON_GIA', 'ĐƠN GIÁ', 'DON GIA', 'UNIT_PRICE']));
    const lineTotal = catalogNum_(catalogGet_(row, H, ['TONG_TIEN', 'TỔNG TIỀN', 'THANH_TIEN', 'THÀNH TIỀN'])) || qty * price;
    const status = String(catalogGet_(row, H, ['TIEN_TRINH', 'TRANG_THAI', 'STATUS']) || '').trim();
    const ngayYcRaw = catalogGet_(row, H, ['NGAY_YC', 'NGAY_TAO', 'CREATED_AT', 'REQUEST_DATE']);
    const ngayNhanRaw = catalogGet_(row, H, ['NGAY_NHAN', 'NGAY_CAN_NHAN', 'ETA', 'DELIVERY_DATE']);
    const supplier = String(catalogGet_(row, H, ['NCC', 'SUPPLIER', 'NHA_CUNG_UNG']) || '').trim();

    const line = {
      rowIndex: r + 1, orderId: id, maDh: maDh, email: rowEmail,
      requester: String(catalogGet_(row, H, ['TEN', 'TÊN', 'NGUOI_NHAN', 'NGƯỜI NHẬN', 'REQUESTER']) || '').trim(),
      team: String(catalogGet_(row, H, ['TEAM', 'DEPARTMENT', 'BO_PHAN']) || '').trim(),
      project: String(catalogGet_(row, H, ['TEN_DU_AN', 'TÊN DỰ ÁN', 'PROJECT']) || '').trim(),
      loaiHH: String(catalogGet_(row, H, ['LOAI_HH', 'LOẠI HH', 'NHOM_HANG']) || '').trim(),
      tenHang: String(catalogGet_(row, H, ['TEN_HANG', 'TÊN HÀNG', 'ITEM_NAME']) || '').trim(),
      moTaNgan: String(catalogGet_(row, H, ['MO_TA_NGAN', 'MÔ TẢ NGẮN', 'MO_TA']) || '').trim(),
      maHang: String(catalogGet_(row, H, ['MA_HANG', 'MHH', 'ITEM_CODE']) || '').trim(),
      dvt: String(catalogGet_(row, H, ['DVT', 'ĐVT', 'UOM']) || '').trim(),
      soLuong: qty, donGia: price,
      vat: String(catalogGet_(row, H, ['VAT', 'THUE_SUAT', 'THUẾ', 'TAX']) || '').trim(),
      tongTien: lineTotal, soPr: soPr, ncc: supplier,
      ngayYc: catalogDateText_(ngayYcRaw), ngayYcSort: catalogDateSort_(ngayYcRaw),
      ngayNhan: catalogDateText_(ngayNhanRaw), ngayNhanSort: catalogDateSort_(ngayNhanRaw),
      tienTrinh: status,
      nhapKho: String(catalogGet_(row, H, ['NHAP_KHO', 'NHẬP KHO', 'TRANG_THAI_NHAP_KHO']) || '').trim(),
      thoiHanTt: String(catalogGet_(row, H, ['THOI_HAN_TT', 'THỜI HẠN TT', 'PAYMENT_TERM']) || '').trim(),
      imageUrl: String(catalogGet_(row, H, ['IMAGE_URL', 'HINH_ANH', 'ẢNH']) || '').trim(),
      ghiChu: String(catalogGet_(row, H, ['GHI_CHU', 'GHI CHÚ', 'NOTE', 'NOTES', 'REMARK']) || '').trim()
    };
    orderLines.push(line);

    if (!ordersMap[id]) {
      ordersMap[id] = { id:id, maDh:maDh, soPr:soPr, email:rowEmail, requester:line.requester, team:line.team, project:line.project, status:status, ngayYc:line.ngayYc, ngayYcSort:line.ngayYcSort, ngayNhan:line.ngayNhan, ngayNhanSort:line.ngayNhanSort, itemCount:0, totalQty:0, totalAmount:0, suppliers:[], lineRows:[] };
    }
    const order = ordersMap[id];
    order.itemCount += 1;
    order.totalQty += qty;
    order.totalAmount += lineTotal;
    order.lineRows.push(r + 1);
    if (!order.status && status) order.status = status;
    if (!order.ngayYc && line.ngayYc) { order.ngayYc = line.ngayYc; order.ngayYcSort = line.ngayYcSort; }
    if (!order.ngayNhan && line.ngayNhan) { order.ngayNhan = line.ngayNhan; order.ngayNhanSort = line.ngayNhanSort; }
    if (supplier && !order.suppliers.includes(supplier)) order.suppliers.push(supplier);
  }

  const orders = Object.values(ordersMap).sort((a, b) => (b.ngayYcSort || 0) - (a.ngayYcSort || 0));
  const stats = orders.reduce((acc, o) => {
    const st = o.status || 'Chua cap nhat';
    acc.totalOrders += 1;
    acc.totalAmount += Number(o.totalAmount || 0);
    acc.statusCounts[st] = (acc.statusCounts[st] || 0) + 1;
    return acc;
  }, { totalOrders:0, totalLines:orderLines.length, totalAmount:0, statusCounts:{} });
  dbg.returnedOrders = orders.length;
  dbg.returnedLines = orderLines.length;
  return { success:true, data:{ userEmail:email, canViewAll:canViewAll, orders:orders, orderLines:orderLines, stats:stats, debug:dbg } };
}

function catalogBootstrap() {
  let email;
  try {
    email = catalogCheckAuth_();
  } catch(e) {
    return { success:false, message:e.message };
  }

  // Log truy cập bất đồng bộ (không block UI)
  try { catalogLogAccess_(email); } catch(e) { /* non-critical */ }

  // Load items từ sheet DATA
  const itemsRes = catalogGetItems();
  if (!itemsRes.success) return itemsRes;

  const ordersRes = catalogGetMyOrders();

  return {
    success: true,
    data: {
      userEmail: email,
      items:     itemsRes.data,
      whItems:   [],
      orders:    ordersRes.success ? ordersRes.data.orders : [],
      orderLines:ordersRes.success ? ordersRes.data.orderLines : [],
      orderStats:ordersRes.success ? ordersRes.data.stats : {},
      canViewAllOrders: ordersRes.success ? ordersRes.data.canViewAll : false,
      nccList:   []
    }
  };
}

/* ════════════════════════════════════════
   ACCESS LOG — ghi vào sheet báo cáo
════════════════════════════════════════ */
function catalogLogAccess_(email) {
  const ss    = SpreadsheetApp.openById(CATALOG_CFG.MAIN_SS_ID);
  let sheet   = ss.getSheetByName(CATALOG_CFG.LOG_SHEET);

  // Tạo sheet nếu chưa có
  if (!sheet) {
    sheet = ss.insertSheet(CATALOG_CFG.LOG_SHEET);
    sheet.getRange(1,1,1,5).setValues([[
      'Timestamp','Email','Tên người dùng','Trình duyệt / User Agent','Ghi chú'
    ]]);
    sheet.getRange(1,1,1,5)
      .setFontWeight('bold')
      .setBackground('#1a73e8')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1,160);
    sheet.setColumnWidth(2,220);
    sheet.setColumnWidth(3,160);
    sheet.setColumnWidth(4,300);
  }

  const now  = new Date();
  const name = email.split('@')[0];
  sheet.appendRow([
    Utilities.formatDate(now, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'),
    email,
    name,
    'Apps Script WebApp',
    'Product Catalog access'
  ]);
}

/* ════════════════════════════════════════
   ADMIN: Xem báo cáo truy cập
════════════════════════════════════════ */
function catalogGetAccessReport() {
  catalogCheckAuth_();
  const ss    = SpreadsheetApp.openById(CATALOG_CFG.MAIN_SS_ID);
  const sheet = ss.getSheetByName(CATALOG_CFG.LOG_SHEET);
  if (!sheet) return { success:true, data:[], message:'Chưa có log truy cập.' };

  const data    = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows    = data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h,i) => obj[String(h)] = row[i]);
    return obj;
  });
  return { success:true, data:rows };
}

/* ════════════════════════════════════════
   NCC LIST (compatibility)
════════════════════════════════════════ */
function catalogGetSuppliers() {
  try {
    if (typeof procureGetLookups === 'function') {
      const lookups = procureGetLookups();
      return { success:true, data: lookups.nccList || [] };
    }
  } catch(e) {}
  return { success:true, data:[] };
}

/* ════════════════════════════════════════
   AUTH CHECK — Lấy URL cấp quyền OAuth
   Gọi từ frontend SAU KHI catalogBootstrap fail
════════════════════════════════════════ */

/**
 * catalogGetAuthUrl()
 * Chỉ dùng ScriptApp — không gọi SpreadsheetApp, không throw.
 * Trả về { authUrl } để frontend mở tab OAuth.
 * Trong Web App "Execute as User", getAuthorizationStatus() không
 * phân biệt được REQUIRED/NOT_REQUIRED chính xác, nên hàm này
 * luôn trả về authUrl (user tự biết có cần click không).
 */
function catalogGetAuthUrl() {
  try {
    const authUrl = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL).getAuthorizationUrl();
    return { authUrl: authUrl };
  } catch(e) {
    return { authUrl: null, message: e.message };
  }
}