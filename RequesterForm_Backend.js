/**
 * ═══════════════════════════════════════════════════════════════
 *  REQUESTER FORM — BACKEND  (RequesterForm_Backend.gs)
 *  Spreadsheet : 1Nr5JVquC87Lh4IlPnvSJbbGmvPbntG0YlFnh77VZl6o
 *  WebApp URL  : ...AKfycbxtSRjvMdGcoY54A5TjBPGDNGy4mLnsF.../exec
 *
 *  ROUTE — thêm vào doGet() trong MainMerged.gs:
 *    if (action === 'req') return reqFormServe_();
 * ═══════════════════════════════════════════════════════════════
 */

/* ─── CONFIG ─────────────────────────────────────────────────── */
var REQ_CONFIG = {
  // ✅ ID đúng — trang tính đang dùng
  SPREADSHEET_ID : '1Nr5JVquC87Lh4IlPnvSJbbGmvPbntG0YlFnh77VZl6o',
  SHEET_REQUEST  : 'Request',
  SHEET_DATA     : 'DATA',
  NOTIFY_EMAIL   : 'minhtri@garena.vn,tuyenchinh.vo@garena.vn',
  WEBAPP_TITLE   : 'Yeu Cau Mua Hang — Garena Purchasing',
  TZ             : 'Asia/Ho_Chi_Minh',

  REQ_COLUMNS: [
    'MA_YC','THOI_GIAN_TAO','TEN','EMAIL','TEAM','TEN_DU_AN',
    'NGAY_YC','NGAY_NHAN','DIEM_NHAN','LINK_THIET_KE','GHI_CHU',
    'STT_DONG','TEN_HANG','MO_TA','SO_LUONG','NGAN_SACH',
    'NCC_DE_XUAT','GHI_CHU_DONG',
    'TRANG_THAI','NGAY_XAC_NHAN','GHI_CHU_PUR'
  ]
};

/* ─── SERVE HTML ─────────────────────────────────────────────── */
function reqFormServe_() {
  return HtmlService
    .createHtmlOutputFromFile('RequesterForm')
    .setTitle(REQ_CONFIG.WEBAPP_TITLE)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ═══════════════════════════════════════════════════════════════
   reqFormGetInitData
   Trả về: { email, teams[] }
═══════════════════════════════════════════════════════════════ */
function reqFormGetInitData() {
  try {
    var ss    = _reqSS_();
    var email = '';
    try { email = Session.getActiveUser().getEmail() || ''; } catch (_) {}

    var teams = _reqTeamList_(ss);
    return { success: true, data: { email: email, teams: teams } };
  } catch (err) {
    Logger.log('[reqFormGetInitData] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqFormSubmit  — Requester gửi yêu cầu
═══════════════════════════════════════════════════════════════ */
function reqFormSubmit(payload) {
  try {
    payload = payload || {};
    var lines = Array.isArray(payload.lines) ? payload.lines : [];

    if (!payload.TEN)   return { success: false, message: 'Thiếu họ tên.' };
    if (!payload.EMAIL) return { success: false, message: 'Thiếu email.' };
    if (!payload.TEAM)  return { success: false, message: 'Thiếu team.' };
    if (!lines.length)  return { success: false, message: 'Cần ít nhất 1 dòng hàng hóa.' };

    var ss  = _reqSS_();
    var sh  = _reqEnsureSheet_(ss);
    var now = _reqNow_();
    var maYc = _reqGenCode_(sh, payload.TEAM);

    var base = {
      MA_YC: maYc, THOI_GIAN_TAO: now,
      TEN: _s_(payload.TEN), EMAIL: _s_(payload.EMAIL), TEAM: _s_(payload.TEAM),
      TEN_DU_AN: _s_(payload.TEN_DU_AN), NGAY_YC: _s_(payload.NGAY_YC),
      NGAY_NHAN: _s_(payload.NGAY_NHAN), DIEM_NHAN: _s_(payload.DIEM_NHAN),
      LINK_THIET_KE: _s_(payload.LINK_THIET_KE), GHI_CHU: _s_(payload.GHI_CHU),
      TRANG_THAI: 'Moi', NGAY_XAC_NHAN: '', GHI_CHU_PUR: ''
    };

    var rows = lines.map(function(l, i) {
      var r = {};
      REQ_CONFIG.REQ_COLUMNS.forEach(function(c) { r[c] = base[c] !== undefined ? base[c] : ''; });
      r.STT_DONG     = i + 1;
      r.TEN_HANG     = _s_(l.TEN_HANG);
      r.MO_TA        = _s_(l.MO_TA);
      r.SO_LUONG     = _s_(l.SO_LUONG);
      r.NGAN_SACH    = _s_(l.NGAN_SACH);
      r.NCC_DE_XUAT  = _s_(l.NCC_DE_XUAT);
      r.GHI_CHU_DONG = _s_(l.GHI_CHU_DONG);
      // Chỉ in MA_YC / THOI_GIAN_TAO ở dòng đầu tiên
      if (i > 0) { r.MA_YC = ''; r.THOI_GIAN_TAO = ''; }
      return REQ_CONFIG.REQ_COLUMNS.map(function(c) { return r[c] !== undefined ? r[c] : ''; });
    });

    var startRow = sh.getLastRow() + 1;
    sh.getRange(startRow, 1, rows.length, REQ_CONFIG.REQ_COLUMNS.length).setValues(rows);

    // Gửi email notify (không throw nếu lỗi email)
    try { _reqMailNew_(payload, lines, maYc, now); } catch(e) { Logger.log('[mail] ' + e.message); }

    return { success: true, data: { MA_YC: maYc } };
  } catch (err) {
    Logger.log('[reqFormSubmit] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqBuyerGetPendingList  — Buyer xem danh sách
═══════════════════════════════════════════════════════════════ */
function reqBuyerGetPendingList() {
  try {
    var ss = _reqSS_();
    var sh = ss.getSheetByName(REQ_CONFIG.SHEET_REQUEST);

    // Sheet chưa tồn tại → trả rỗng, không lỗi
    if (!sh) return { success: true, data: [] };

    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return { success: true, data: [] };

    var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0]
                    .map(function(h) { return String(h || '').trim(); });

    // Index các cột cần dùng
    var iMa   = headers.indexOf('MA_YC');
    var iTG   = headers.indexOf('THOI_GIAN_TAO');
    var iTen  = headers.indexOf('TEN');
    var iEm   = headers.indexOf('EMAIL');
    var iTeam = headers.indexOf('TEAM');
    var iDA   = headers.indexOf('TEN_DU_AN');
    var iNN   = headers.indexOf('NGAY_NHAN');
    var iTT   = headers.indexOf('TRANG_THAI');
    var iGP   = headers.indexOf('GHI_CHU_PUR');

    // Nếu thiếu cột MA_YC thì sheet chưa init đúng
    if (iMa < 0) return { success: true, data: [] };

    var vals = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();

    // Gom theo MA_YC — MA_YC chỉ ghi ở dòng đầu của mỗi nhóm
    var map = {}, order = [];
    var lastMa = '';
    vals.forEach(function(row) {
      var ma = String(row[iMa] || '').trim();
      if (ma) { lastMa = ma; }            // dòng đầu nhóm
      if (!lastMa) return;                // skip dòng rác

      if (!map[lastMa]) {
        order.push(lastMa);
        map[lastMa] = {
          MA_YC        : lastMa,
          THOI_GIAN_TAO: iTG   >= 0 ? String(row[iTG]   || '') : '',
          TEN          : iTen  >= 0 ? String(row[iTen]  || '') : '',
          EMAIL        : iEm   >= 0 ? String(row[iEm]   || '') : '',
          TEAM         : iTeam >= 0 ? String(row[iTeam] || '') : '',
          TEN_DU_AN    : iDA   >= 0 ? String(row[iDA]   || '') : '',
          NGAY_NHAN    : iNN   >= 0 ? String(row[iNN]   || '') : '',
          TRANG_THAI   : iTT   >= 0 ? String(row[iTT]   || '') : '',
          GHI_CHU_PUR  : iGP   >= 0 ? String(row[iGP]   || '') : '',
          dong_count   : 0
        };
      }
      map[lastMa].dong_count++;
    });

    var list = order.map(function(ma) { return map[ma]; })
                    .sort(function(a, b) {
                      return String(b.THOI_GIAN_TAO).localeCompare(String(a.THOI_GIAN_TAO));
                    });

    return { success: true, data: list };
  } catch (err) {
    Logger.log('[reqBuyerGetPendingList] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqBuyerGetLines  — Lấy chi tiết dòng hàng của 1 MA_YC
   Frontend gọi lazy khi user click mở detail panel
   Trả về: { success, lines: [{STT, TEN_HANG, MO_TA, SO_LUONG,
             NGAN_SACH, NCC_DE_XUAT, GHI_CHU_DONG}] }
═══════════════════════════════════════════════════════════════ */
function reqBuyerGetLines(maYc) {
  try {
    if (!maYc) return { success: false, message: 'Thieu ma yeu cau.' };
    var ss = _reqSS_();
    var sh = ss.getSheetByName(REQ_CONFIG.SHEET_REQUEST);
    if (!sh) return { success: false, message: 'Khong tim thay sheet Request.' };

    var info = _reqFindGroup_(sh, maYc);
    if (!info) return { success: false, message: 'Khong tim thay: ' + maYc };

    // Bổ sung STT từ index
    var linesWithStt = info.lines.map(function(l, i) {
      return {
        STT          : i + 1,
        TEN_HANG     : l.TEN_HANG,
        MO_TA        : l.MO_TA,
        SO_LUONG     : l.SO_LUONG,
        NGAN_SACH    : l.NGAN_SACH,
        NCC_DE_XUAT  : l.NCC_DE_XUAT,
        GHI_CHU_DONG : l.GHI_CHU_DONG
      };
    });

    return { success: true, lines: linesWithStt };
  } catch (err) {
    Logger.log('[reqBuyerGetLines] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqBuyerConfirm  — Xác nhận + gửi email RQT
═══════════════════════════════════════════════════════════════ */
function reqBuyerConfirm(maYc, ghiChuPur) {
  try {
    if (!maYc) return { success: false, message: 'Thieu ma yeu cau.' };
    var ss = _reqSS_();
    var sh = ss.getSheetByName(REQ_CONFIG.SHEET_REQUEST);
    if (!sh) return { success: false, message: 'Khong tim thay sheet Request.' };

    var info = _reqFindGroup_(sh, maYc);
    if (!info) return { success: false, message: 'Khong tim thay: ' + maYc };

    var now = _reqNow_();
    var hdrs = _reqHeaders_(sh);
    var cTT  = hdrs.indexOf('TRANG_THAI')    + 1;
    var cNG  = hdrs.indexOf('NGAY_XAC_NHAN') + 1;
    var cGP  = hdrs.indexOf('GHI_CHU_PUR')   + 1;

    info.rowIdxs.forEach(function(ri) {
      if (cTT)  sh.getRange(ri, cTT).setValue('Da tiep nhan');
      if (cNG)  sh.getRange(ri, cNG).setValue(now);
      if (cGP && ghiChuPur) sh.getRange(ri, cGP).setValue(ghiChuPur);
    });

    try { _reqMailConfirm_(info.data, maYc, ghiChuPur, now, info.lines); } catch(e) { Logger.log('[mail] ' + e.message); }

    return { success: true, message: 'Da xac nhan ' + maYc };
  } catch (err) {
    Logger.log('[reqBuyerConfirm] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqBuyerTransferToData  — Chuyển Request → sheet DATA
═══════════════════════════════════════════════════════════════ */
function reqBuyerTransferToData(maYc) {
  try {
    if (!maYc) return { success: false, message: 'Thieu ma yeu cau.' };
    var ss   = _reqSS_();
    var shRq = ss.getSheetByName(REQ_CONFIG.SHEET_REQUEST);
    if (!shRq) return { success: false, message: 'Khong tim thay sheet Request.' };

    var info = _reqFindGroup_(shRq, maYc);
    if (!info) return { success: false, message: 'Khong tim thay: ' + maYc };
    if (info.data.TRANG_THAI === 'Da chuyen DATA')
      return { success: false, message: maYc + ' da chuyen truoc do.' };

    var shData = ss.getSheetByName(REQ_CONFIG.SHEET_DATA);
    if (!shData) return { success: false, message: 'Khong tim thay sheet DATA.' };

    // Sinh MA_DH mới — dùng nextMaDh() đã có trong MainMerged nếu tồn tại
    var maDh;
    try {
      maDh = (typeof nextMaDh === 'function') ? nextMaDh(info.data.TEAM) : _reqFallbackMaDh_(info.data.TEAM);
    } catch(_) {
      maDh = _reqFallbackMaDh_(info.data.TEAM);
    }

    var now = _reqNow_();
    var dataHdrs = _reqHeaders_(shData);

    // Map sang DATA columns — tự tạo cột thiếu
    var mapping = {
      'MA_DH'              : maDh,
      'THOI_GIAN_TAO'      : now,
      'TEN_NGUOI_YEU_CAU'  : info.data.TEN,
      'EMAIL'              : info.data.EMAIL,
      'TEAM'               : info.data.TEAM,
      'TEN_DU_AN'          : info.data.TEN_DU_AN,
      'NGAY_YC'            : info.data.NGAY_YC,
      'NGAY_NHAN'          : info.data.NGAY_NHAN,
      'DIEM_NHAN'          : info.data.DIEM_NHAN,
      'LINK_THIET_KE'      : info.data.LINK_THIET_KE,
      'GHI_CHU'            : info.data.GHI_CHU,
      'MA_YC_REF'          : maYc,
      'TIEN_TRINH'         : 'Chờ xử lý',
      'TINH_TRANG'         : 'Chờ xử lý'
    };

    // Đảm bảo cột mapping tồn tại
    Object.keys(mapping).forEach(function(col) {
      if (dataHdrs.indexOf(col) < 0) {
        shData.getRange(1, shData.getLastColumn() + 1)
              .setValue(col).setFontWeight('bold')
              .setBackground('#1e3a5f').setFontColor('#fff');
        dataHdrs.push(col);
      }
    });

    // Ghi từng dòng hàng
    var rowsToWrite = info.lines.map(function(line) {
      var dataRow = new Array(dataHdrs.length).fill('');
      Object.keys(mapping).forEach(function(col) {
        var idx = dataHdrs.indexOf(col);
        if (idx >= 0) dataRow[idx] = mapping[col];
      });
      var lineMap = {
        'TEN_HANG'    : line.TEN_HANG,
        'MO_TA'       : line.MO_TA,
        'SL'          : line.SO_LUONG,
        'SO_LUONG'    : line.SO_LUONG,
        'NGAN_SACH'   : line.NGAN_SACH,
        'NCC_DE_XUAT' : line.NCC_DE_XUAT,
        'GHI_CHU_DONG': line.GHI_CHU_DONG
      };
      Object.keys(lineMap).forEach(function(col) {
        var idx = dataHdrs.indexOf(col);
        if (idx >= 0 && lineMap[col]) dataRow[idx] = lineMap[col];
      });
      return dataRow;
    });

    if (rowsToWrite.length) {
      shData.getRange(shData.getLastRow() + 1, 1, rowsToWrite.length, dataHdrs.length)
            .setValues(rowsToWrite);
    }

    // Cập nhật TRANG_THAI trong Request
    var rqHdrs = _reqHeaders_(shRq);
    var cTT = rqHdrs.indexOf('TRANG_THAI') + 1;
    if (cTT) {
      info.rowIdxs.forEach(function(ri) {
        shRq.getRange(ri, cTT).setValue('Da chuyen DATA');
      });
    }

    return { success: true, message: 'Da chuyen sang DATA voi ma ' + maDh, data: { MA_DH: maDh } };
  } catch (err) {
    Logger.log('[reqBuyerTransferToData] ' + err.message);
    return { success: false, message: err.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   reqInitSheet  — Chạy 1 lần để tạo sheet Request nếu chưa có
   Vào GAS Editor → chọn hàm reqInitSheet → Chạy
═══════════════════════════════════════════════════════════════ */
function reqInitSheet() {
  var ss = _reqSS_();
  var sh = _reqEnsureSheet_(ss);
  Logger.log('Sheet "' + REQ_CONFIG.SHEET_REQUEST + '" da san sang. Dong cuoi: ' + sh.getLastRow());
}

/* ═══════════════════════════════════════════════════════════════
   PRIVATE HELPERS
═══════════════════════════════════════════════════════════════ */

/** Lấy Spreadsheet — LUÔN dùng openById để chắc chắn đúng file */
function _reqSS_() {
  // Thử getActiveSpreadsheet trước (nếu script gắn với đúng file)
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active && active.getId() === REQ_CONFIG.SPREADSHEET_ID) return active;
  } catch (_) {}
  // Fallback: openById
  return SpreadsheetApp.openById(REQ_CONFIG.SPREADSHEET_ID);
}

/** Tạo hoặc lấy sheet Request, đảm bảo header đầy đủ */
function _reqEnsureSheet_(ss) {
  var sh = ss.getSheetByName(REQ_CONFIG.SHEET_REQUEST);
  if (!sh) {
    sh = ss.insertSheet(REQ_CONFIG.SHEET_REQUEST);
    sh.getRange(1, 1, 1, REQ_CONFIG.REQ_COLUMNS.length)
      .setValues([REQ_CONFIG.REQ_COLUMNS])
      .setFontWeight('bold')
      .setBackground('#1e3a5f')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
    Logger.log('[reqEnsureSheet] Tao moi sheet: ' + REQ_CONFIG.SHEET_REQUEST);
    return sh;
  }
  // Đảm bảo cột mới được thêm nếu chưa có
  var existing = _reqHeaders_(sh);
  REQ_CONFIG.REQ_COLUMNS.forEach(function(col) {
    if (existing.indexOf(col) < 0) {
      var newIdx = sh.getLastColumn() + 1;
      sh.getRange(1, newIdx)
        .setValue(col).setFontWeight('bold')
        .setBackground('#1e3a5f').setFontColor('#fff');
      existing.push(col);
    }
  });
  return sh;
}

/** Lấy array header của sheet */
function _reqHeaders_(sh) {
  var lc = sh.getLastColumn();
  if (lc < 1) return [];
  return sh.getRange(1, 1, 1, lc).getValues()[0]
           .map(function(h) { return String(h || '').trim(); });
}

/** Tìm tất cả dòng trong sheet Request theo MA_YC
 *  Trả về { rowIdxs[], data{}, lines[] } hoặc null
 */
function _reqFindGroup_(sh, maYc) {
  var hdrs   = _reqHeaders_(sh);
  var lc     = hdrs.length;
  var lr     = sh.getLastRow();
  if (lr < 2 || lc < 1) return null;

  var iMa  = hdrs.indexOf('MA_YC');
  if (iMa < 0) return null;

  var vals = sh.getRange(2, 1, lr - 1, lc).getValues();
  var rowIdxs = [], firstData = null, lines = [];
  var lastMa = '';

  vals.forEach(function(row, i) {
    var ma = String(row[iMa] || '').trim();
    if (ma) lastMa = ma;
    if (lastMa !== maYc) return;

    rowIdxs.push(i + 2);   // sheet row (1-based + header)

    if (!firstData) {
      firstData = {};
      hdrs.forEach(function(h, j) { firstData[h] = String(row[j] || ''); });
    }

    var g = function(col) { var idx = hdrs.indexOf(col); return idx >= 0 ? String(row[idx]||'') : ''; };
    lines.push({
      TEN_HANG    : g('TEN_HANG'),
      MO_TA       : g('MO_TA'),
      SO_LUONG    : g('SO_LUONG'),
      NGAN_SACH   : g('NGAN_SACH'),
      NCC_DE_XUAT : g('NCC_DE_XUAT'),
      GHI_CHU_DONG: g('GHI_CHU_DONG')
    });
  });

  if (!rowIdxs.length) return null;
  return { rowIdxs: rowIdxs, data: firstData, lines: lines };
}

/** Sinh mã RQ-TEAM-YY-XXXX với LockService */
function _reqGenCode_(sh, team) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var yy     = String(new Date().getFullYear()).slice(-2);
    var prefix = 'RQ-' + (team || 'XX') + '-' + yy + '-';
    var max    = 0;

    /* ── Hàm quét 1 sheet theo tên cột MA_YC ── */
    /* ── Quét 1 sheet, tìm theo tên cột MA_YC hoặc MA_DH ── */
    function _scanSheet_(s) {
      if (!s || s.getLastRow() < 2) return;
      var hdrs = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0]
                  .map(function(h) { return String(h || '').trim().toUpperCase(); });
      // Request dùng MA_YC, DATA dùng MA_DH — chấp nhận cả hai
      var cMa = hdrs.indexOf('MA_YC');
      if (cMa < 0) cMa = hdrs.indexOf('MA_DH');
      if (cMa < 0) return;
      var seen = {};  // deduplicate: 1 đơn nhiều dòng hàng → chỉ đếm 1 lần
      s.getRange(2, cMa + 1, s.getLastRow() - 1, 1).getValues().forEach(function(r) {
        var v = String(r[0] || '').trim();
        if (!v || seen[v]) return;
        seen[v] = true;
        if (v.indexOf(prefix) === 0) {
          var n = parseInt(v.split('-').pop(), 10);
          if (!isNaN(n) && n > max) max = n;
        }
      });
    }

    var ss = _reqSS_();
    _scanSheet_(sh);                                          // sheet Request
    _scanSheet_(ss.getSheetByName(REQ_CONFIG.SHEET_DATA));   // sheet DATA

    return prefix + ('0000' + (max + 1)).slice(-4);
  } finally {
    lock.releaseLock();
  }
}

/** Fallback khi nextMaDh() không có */
function _reqFallbackMaDh_(team) {
  var yy   = String(new Date().getFullYear()).slice(-2);
  var seq  = ('0000' + Math.floor(Math.random() * 9000 + 1000)).slice(-4);
  return 'RQ-' + (team || 'XX') + '-' + yy + '-' + seq;
}

/** Lấy team list từ DM_TEAM hoặc DATA */
function _reqTeamList_(ss) {
  var src = ss.getSheetByName('DM_TEAM') || ss.getSheetByName('DATA');
  if (!src || src.getLastRow() < 2) return [];
  var hdrs = src.getRange(1, 1, 1, src.getLastColumn()).getValues()[0]
               .map(function(h) { return String(h || '').trim().toUpperCase(); });
  var col  = hdrs.indexOf('TEAM');
  if (col < 0) return [];
  var vals = src.getRange(2, col + 1, src.getLastRow() - 1, 1).getValues();
  var map  = {};
  vals.forEach(function(r) { var v = String(r[0] || '').trim(); if (v) map[v] = true; });
  return Object.keys(map).sort();
}

function _reqNow_() {
  return Utilities.formatDate(new Date(), REQ_CONFIG.TZ, 'dd/MM/yyyy HH:mm:ss');
}
function _s_(v) { return String(v || '').trim(); }

/* ═══════════════════════════════════════════════════════════════
   EMAIL
═══════════════════════════════════════════════════════════════ */
function _reqMailNew_(payload, lines, maYc, now) {
  var subject = '[ProcureOS] Yêu cầu mới: ' + maYc + ' — ' + _s_(payload.TEN_DU_AN);
  var html    = _reqHtml_('Yêu cầu mua hàng mới', '#2563eb', maYc, now, payload, lines, null, false);
  GmailApp.sendEmail(REQ_CONFIG.NOTIFY_EMAIL, subject, '', {
    htmlBody: html,
    name    : 'ProcureOS — Garena Purchasing',
    replyTo : _s_(payload.EMAIL)
  });
}

function _reqMailConfirm_(data, maYc, ghiChuPur, now, lines) {
  var toEmail = _s_(data.EMAIL);
  if (!toEmail) return;
  var subject = '[ProcureOS] Yêu cầu ' + maYc + ' đã được tiếp nhận';
  var note    = ghiChuPur
    ? 'Ghi chú từ Phòng Mua Hàng: <strong style="color:#92400e">' + _esc_(ghiChuPur) + '</strong>'
    : 'Phòng Mua Hàng đã ghi nhận và sẽ liên hệ sớm nhất có thể.';
  var html    = _reqHtml_('Yêu cầu đã được tiếp nhận', '#16a34a', maYc, now, data, lines || [], note, true);
  GmailApp.sendEmail(toEmail, subject, '', {
    htmlBody: html,
    name    : 'ProcureOS — Garena Purchasing',
    cc      : REQ_CONFIG.NOTIFY_EMAIL
  });
}

/** Builder HTML email — table layout, font đồng bộ, Gmail-safe */
function _reqHtml_(tieuDe, mauSac, maYc, thoiGian, p, lines, ghiChu, laXacNhan) {
  var font = 'Arial,Helvetica,sans-serif';
  var W    = '600';

  /* ── Format ngân sách ── */
  function fmtNs(val) {
    if (!val) return '&#8212;';
    var n = Number(String(val).replace(/[^\d.]/g, ''));
    return isNaN(n) || n === 0 ? _esc_(val) : n.toLocaleString('vi-VN') + '&nbsp;&#273;';
  }

  /* ── 1 dòng thông tin (label | value) ── */
  function _row_(label, val, highlight) {
    var valStyle = 'font-family:' + font + ';font-size:13px;font-weight:600;color:'
      + (highlight ? '#dc2626' : '#1e293b') + ';padding:7px 12px 7px 0;vertical-align:top';
    return '<tr>'
      + '<td style="font-family:' + font + ';font-size:12px;color:#94a3b8;'
      +   'padding:7px 16px 7px 0;white-space:nowrap;vertical-align:top;width:140px">'
      +   label + '</td>'
      + '<td style="' + valStyle + '">' + (val || '&#8212;') + '</td>'
      + '</tr>';
  }

  /* ── Nhãn trạng thái ── */
  var nhanTT = laXacNhan
    ? '<span style="display:inline-block;background:#dcfce7;color:#15803d;font-size:11px;'
    +   'font-weight:700;padding:3px 12px;border-radius:20px;font-family:' + font + '">'
    +   '&#10003;&nbsp; &#272;&#227; ti&#7871;p nh&#7853;n</span>'
    : '<span style="display:inline-block;background:#dbeafe;color:#1d4ed8;font-size:11px;'
    +   'font-weight:700;padding:3px 12px;border-radius:20px;font-family:' + font + '">'
    +   'M&#7899;i &#8212; ch&#7901; x&#7917; l&#253;</span>';

  /* ── Link thiết kế ── */
  var linkTK = p.LINK_THIET_KE
    ? '<a href="' + _esc_(p.LINK_THIET_KE) + '" style="color:#2563eb;font-weight:600;'
    +   'font-family:' + font + '">Xem file &#8599;</a>'
    : '&#8212;';

  /* ── Format ngày → DD/MM/YYYY ── */
  function fmtDate(val) {
    if (!val) return '&#8212;';
    var s = String(val).trim();
    // Đã đúng định dạng DD/MM/YYYY
    if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) return s.split(' ')[0];
    // ISO: YYYY-MM-DD
    var m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    // Date object toString: "Tue Jul 07 2026 ..."
    var d = new Date(s);
    if (!isNaN(d.getTime())) {
      var dd = ('0' + d.getDate()).slice(-2);
      var mo = ('0' + (d.getMonth()+1)).slice(-2);
      return dd + '/' + mo + '/' + d.getFullYear();
    }
    return s;
  }

  var ngayNhanHtml = p.NGAY_NHAN
    ? '<strong style="color:#dc2626;font-size:14px;font-family:' + font + '">'
    +   fmtDate(p.NGAY_NHAN) + '</strong>'
    : '&#8212;';

  /* ── Bảng hàng hóa ── */
  var bangHang = '';
  if (lines && lines.length) {
    var dongHang = lines.map(function(l, i) {
      var bg = i % 2 === 0 ? '#f8fafc' : '#ffffff';
      var moTa = l.MO_TA || l.DON_VI || '';
      return '<tr style="background:' + bg + '">'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;text-align:center;'
        +   'color:#94a3b8;font-size:12px;font-family:' + font + '">' + (i+1) + '</td>'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;'
        +   'color:#1e293b;font-family:' + font + ';font-size:13px">' + _esc_(l.TEN_HANG||'') + '</td>'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;color:#475569;'
        +   'font-family:' + font + ';font-size:12px">' + _esc_(moTa) + '</td>'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;text-align:center;'
        +   'font-weight:700;color:#1e293b;font-family:' + font + ';font-size:13px">'
        +   _esc_(String(l.SO_LUONG||'&#8212;')) + '</td>'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;text-align:right;'
        +   'color:#16a34a;font-weight:700;font-family:' + font + ';font-size:13px">'
        +   fmtNs(l.NGAN_SACH) + '</td>'
        + '<td style="padding:9px 10px;border-bottom:1px solid #e2e8f0;color:#64748b;'
        +   'font-family:' + font + ';font-size:12px">' + _esc_(l.NCC_DE_XUAT||'') + '</td>'
        + '</tr>';
    }).join('');

    bangHang = '<tr><td colspan="2" style="padding:0">'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0"'
      +   ' style="border-collapse:collapse;border-top:1px solid #e2e8f0">'
      + '<tr><td style="padding:18px 28px 10px">'
      +   '<div style="font-family:' + font + ';font-size:12px;font-weight:700;color:#64748b;'
      +     'text-transform:uppercase;letter-spacing:.6px;margin-bottom:12px">'
      +     'Danh s&#225;ch h&#224;ng h&#243;a y&#234;u c&#7847;u</div>'
      +   '<table width="100%" cellpadding="0" cellspacing="0" border="0"'
      +     ' style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden">'
      +   '<tr style="background:#1e3a5f">'
      +     '<th style="padding:9px 10px;text-align:center;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700;width:32px">#</th>'
      +     '<th style="padding:9px 10px;text-align:left;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700">T&#234;n h&#224;ng</th>'
      +     '<th style="padding:9px 10px;text-align:left;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700">M&#244; t&#7843;</th>'
      +     '<th style="padding:9px 10px;text-align:center;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700;white-space:nowrap">S&#7889; l&#432;&#7907;ng</th>'
      +     '<th style="padding:9px 10px;text-align:right;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700;white-space:nowrap">Ng&#226;n s&#225;ch</th>'
      +     '<th style="padding:9px 10px;text-align:left;color:#fff;font-family:' + font + ';'
      +       'font-size:11px;font-weight:700;white-space:nowrap">NCC &#273;&#7873; xu&#7845;t</th>'
      +   '</tr>'
      +   '<tbody>' + dongHang + '</tbody>'
      +   '</table>'
      + '</td></tr>'
      + '</table>'
      + '</td></tr>';
  }

  return '<!DOCTYPE html><html lang="vi"><head>'
    + '<meta charset="UTF-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '</head>'
    + '<body style="margin:0;padding:0;background:#f1f5f9;font-family:' + font + '">'

    /* ── Outer wrapper ── */
    + '<table width="100%" cellpadding="0" cellspacing="0" border="0"'
    +   ' style="background:#f1f5f9;padding:24px 12px">'
    + '<tr><td align="center">'

    /* ── Card ── */
    + '<table width="' + W + '" cellpadding="0" cellspacing="0" border="0"'
    +   ' style="max-width:' + W + 'px;border-radius:10px;overflow:hidden;'
    +   'box-shadow:0 2px 16px rgba(0,0,0,.10);background:#ffffff">'

    /* ── Header ── */
    + '<tr><td style="background:' + mauSac + ';padding:22px 28px">'
    +   '<div style="font-family:' + font + ';font-size:19px;font-weight:700;'
    +     'color:#ffffff;letter-spacing:-.2px">' + tieuDe + '</div>'
    +   '<div style="font-family:' + font + ';font-size:11px;color:rgba(255,255,255,.72);'
    +     'margin-top:5px">Garena Purchasing VN &nbsp;&#183;&nbsp; ProcureOS</div>'
    + '</td></tr>'

    /* ── Mã yêu cầu + Thời gian (table 2 cột, Gmail-safe) ── */
    + '<tr><td style="background:#ffffff;border-left:5px solid ' + mauSac + ';padding:18px 24px">'
    +   '<table width="100%" cellpadding="0" cellspacing="0" border="0">'
    +   '<tr>'
    +     '<td style="vertical-align:middle">'
    +       '<div style="font-family:' + font + ';font-size:11px;color:#94a3b8;'
    +         'text-transform:uppercase;letter-spacing:.6px;margin-bottom:5px">M&#227; y&#234;u c&#7847;u</div>'
    +       '<div style="font-family:\'Courier New\',Courier,monospace;font-size:22px;'
    +         'font-weight:900;color:' + mauSac + ';letter-spacing:1.5px">' + _esc_(maYc) + '</div>'
    +       '<div style="margin-top:8px">' + nhanTT + '</div>'
    +     '</td>'
    +     '<td style="vertical-align:middle;text-align:right;white-space:nowrap;'
    +       'padding-left:16px;border-left:1px solid #f1f5f9">'
    +       '<div style="font-family:' + font + ';font-size:11px;color:#94a3b8;'
    +         'margin-bottom:5px">Th&#7901;i gian g&#7917;i</div>'
    +       '<div style="font-family:' + font + ';font-size:14px;font-weight:700;'
    +         'color:#1e293b">' + _esc_(thoiGian) + '</div>'
    +     '</td>'
    +   '</tr>'
    +   '</table>'
    + '</td></tr>'

    /* ── Thông tin người yêu cầu ── */
    + '<tr><td style="background:#ffffff;padding:20px 28px;border-top:1px solid #f1f5f9">'
    +   '<div style="font-family:' + font + ';font-size:12px;font-weight:700;color:#64748b;'
    +     'text-transform:uppercase;letter-spacing:.6px;margin-bottom:14px;'
    +     'padding-bottom:8px;border-bottom:2px solid #e2e8f0">'
    +     'Th&#244;ng tin ng&#432;&#7901;i y&#234;u c&#7847;u</div>'
    +   '<table width="100%" cellpadding="0" cellspacing="0" border="0">'
    +     _row_('H&#7885; t&#234;n',         _esc_(p.TEN       || ''))
    +     _row_('Email',
                '<a href="mailto:' + _esc_(p.EMAIL||'') + '" style="color:#2563eb;'
              + 'font-family:' + font + ';font-size:13px">' + _esc_(p.EMAIL||'') + '</a>')
    +     _row_('Team',              _esc_(p.TEAM      || ''))
    +     _row_('D&#7921; &#225;n',  _esc_(p.TEN_DU_AN || ''))
    +     _row_('&#272;i&#7875;m nh&#7853;n', _esc_(p.DIEM_NHAN || ''))
    +     _row_('C&#7847;n nh&#7853;n tr&#432;&#7899;c', ngayNhanHtml, true)
    +     _row_('File thi&#7871;t k&#7871;', linkTK)
    +     (p.GHI_CHU ? _row_('Ghi ch&#250;', _esc_(p.GHI_CHU)) : '')
    +   '</table>'
    + '</td></tr>'

    /* ── Bảng hàng hóa ── */
    + bangHang

    /* ── Phản hồi Phòng Mua Hàng (luôn hiện trong email xác nhận) ── */
    + (laXacNhan
        ? '<tr><td style="background:#fffbeb;padding:14px 28px;border-top:3px solid #fde68a">'
        +   '<div style="font-family:' + font + ';font-size:11px;color:#b45309;font-weight:700;'
        +     'text-transform:uppercase;letter-spacing:.6px;margin-bottom:7px">'
        +     'Ph&#7843;n h&#7891;i t&#7915; Ph&#242;ng Mua H&#224;ng</div>'
        +   '<div style="font-family:' + font + ';font-size:13px;color:#78350f;line-height:1.6">'
        +     (ghiChu && ghiChu.trim()
                ? _esc_(ghiChu.trim())
                : 'Ch&#250;ng t&#244;i &#273;&#227; ti&#7871;p nh&#7853;n &#273;&#417;n h&#224;ng v&#224; s&#7869; ph&#7843;n h&#7891;i th&#244;ng tin cho b&#7841;n trong v&#242;ng <strong>3 ng&#224;y l&#224;m vi&#7879;c</strong>.')
        +   '</div>'
        + '</td></tr>'
        : '')

    /* ── Footer ── */
    + '<tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;'
    +   'padding:14px 28px;text-align:center">'
    +   '<div style="font-family:' + font + ';font-size:11px;color:#94a3b8">'
    +     'Email t&#7921; &#273;&#7897;ng t&#7915; ProcureOS &nbsp;&#183;&nbsp; Garena Purchasing VN'
    +   '</div>'
    +   '<div style="font-family:' + font + ';font-size:11px;color:#cbd5e1;margin-top:3px">'
    +     'Vui l&#242;ng kh&#244;ng tr&#7843; l&#7901;i tr&#7921;c ti&#7871;p email n&#224;y'
    +   '</div>'
    + '</td></tr>'

    + '</table>'   /* /card */
    + '</td></tr>'
    + '</table>'   /* /outer */
    + '</body></html>';
}
function _esc_(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}