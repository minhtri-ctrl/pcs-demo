/**
 * ProcureOS bridge for MainMerged.gs
 * Reworked to expose UI-safe row-based actions for ProcureOS
 *
 * CHANGELOG (chuẩn2504 → updated):
 *  - procureListRequests: thêm imageUrl, driveFileId vào mỗi line
 *  - procureListWarehouse: thêm imageUrl, driveFileId vào mỗi record
 *  - sendActionForSelectedLines: gửi email theo danh sách rowIndex
 *  - procureCreateContractFromTemplate: tạo hợp đồng từ Google Docs template
 */

function openProcureOSWebApp() {
  const url = String(CONFIG.WEBAPP_BASE_URL || '').trim() + '?action=procureos';

  const html = HtmlService.createHtmlOutput(
    '<script>' +
    'window.open(' + JSON.stringify(url) + ', "_blank");' +
    'google.script.host.close();' +
    '</script>' +
    '<div style="font-family:Arial,sans-serif;padding:16px">Đang mở ProcureOS...</div>'
  ).setWidth(240).setHeight(90);

  SpreadsheetApp.getUi().showModalDialog(html, 'Mở ProcureOS');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function showProcureOSStandalone() {
  try {
    const html = HtmlService
      .createHtmlOutputFromFile("Procureos_app_v5")
      .setWidth(1400)
      .setHeight(900);

    SpreadsheetApp.getUi().showModelessDialog(html, "ProcureOS");
  } catch (err) {
    Logger.log("showProcureOSStandalone skipped: " + err.message);
  }
}

function procureHandleWebApp_() {
  return HtmlService
    .createHtmlOutputFromFile("Procureos_app_v5")
    .setTitle("ProcureOS");
}

function procureBootstrapV2() {
  try {
    // ── ĐỌC SHEET DATA 1 LẦN DUY NHẤT ──
    var req = procureListRequests({});
    if (!req || req.success === false) {
      return { success: false, message: (req && req.message) || 'Không đọc được dữ liệu' };
    }
    var records = (req.data && req.data.records) || [];

    // Tất cả tính từ records — không I/O thêm
    var statsData = procureBootstrap_calcStats_(records);
    var supData   = procureBootstrap_calcSuppliers_(records);
    var whData    = procureBootstrap_calcWarehouse_(records);
    var repData   = procureBootstrap_calcReports_(records);

    return {
      success: true,
      data: {
        userEmail: Session.getActiveUser().getEmail() || '',
        stats:     statsData,
        requests:  records,
        suppliers: supData,
        warehouse: whData,
        reports:   repData,
        lookups:   { nccList: [], teamList: [] }   // frontend lấy từ getInitData() riêng
      }
    };
  } catch (err) {
    Logger.log('procureBootstrapV2 ERROR: ' + err);
    return { success: false, message: err.message };
  }
}

// Helper: tính stats từ records đã load sẵn (không đọc sheet)
function procureBootstrap_calcStats_(records) {
  var total = 0, active = 0, overdue = 0, received = 0, completed = 0;
  records.forEach(function(r) {
    total += Number(r.amount || 0);
    if (['in_progress','quoted','waiting_user'].indexOf(r.status) >= 0) active++;
    if (r.overdue) overdue++;
    if (r.status === 'received')  received++;
    if (r.status === 'completed') completed++;
  });
  return { totalRequests: records.length, totalSpend: total,
           active: active, overdue: overdue, received: received, completed: completed };
}

// Helper: tính suppliers từ records đã load sẵn
function procureBootstrap_calcSuppliers_(records) {
  var map = {};
  records.forEach(function(r) {
    var orderId = String(r.id || '').trim();
    (r.lines || []).forEach(function(line) {
      var name = String(line.ncc || '').trim();
      if (!name) return;
      if (!map[name]) map[name] = { name: name, masterContract: String(line.masterContract || '').trim(),
                                    orders: 0, spend: 0, itemCount: 0, _orderSet: {} };
      map[name].spend += Number(line.tongTien || 0);
      map[name].itemCount++;
      if (orderId && !map[name]._orderSet[orderId]) {
        map[name]._orderSet[orderId] = true;
        map[name].orders++;
      }
    });
  });
  return Object.keys(map).map(function(k) {
    var item = map[k]; delete item._orderSet; return item;
  });
}

// Helper: tính warehouse data từ records (lines) — không đọc sheet lần 2
function procureBootstrap_calcWarehouse_(records) {
  var out = [];
  records.forEach(function(r) {
    (r.lines || []).forEach(function(line) {
      out.push({
        rowIndex:  line.rowIndex,
        maDh:      r.id       || '',
        maHang:    line.maHang    || '',
        tenHang:   line.tenHang   || '',
        team:      r.team         || '',
        ncc:       line.ncc       || '',
        soPr:      line.soPr      || '',
        nhapKho:   line.nhapKho   || '',
        tongTien:  line.tongTien  || 0,
        imageUrl:  line.imageUrl  || '',
        driveFileId: line.driveFileId || ''
      });
    });
  });
  return out;
}

// Helper: tính reports từ records đã load sẵn (không đọc sheet)
function procureBootstrap_calcReports_(records) {
  var byTeam = {}, byMonth = {};
  records.forEach(function(r) {
    var team = String(r.team || 'Khác').trim() || 'Khác';
    byTeam[team] = (byTeam[team] || 0) + Number(r.amount || 0);
    var dt  = procureParseDate_(r.createdAt);
    var key = dt ? Utilities.formatDate(dt, PUR_BACKEND.DATE_TZ || 'Asia/Ho_Chi_Minh', 'yyyy-MM') : 'Khác';
    byMonth[key] = (byMonth[key] || 0) + Number(r.amount || 0);
  });
  return { byTeam: byTeam, byMonth: byMonth };
}

function procureGetSchema() {
  var sh = _sheet();
  var headers = _headers_(sh);
  var map = {};
  headers.forEach(function (h, i) {
    map[String(h || '').trim()] = i + 1;
  });
  return { sheetName: PUR_BACKEND.SHEET_NAME, headers: headers, map: map };
}

function procureGetLookups() {
  try {
    var init = (typeof getInitData === 'function')
      ? getInitData()
      : { success: true, data: {} };

    if (!init || init.success === false) {
      return { success: false, message: (init && init.message) || 'getInitData lỗi' };
    }

    return {
      success: true,
      data: {
        email: (init.data && init.data.email) || Session.getActiveUser().getEmail() || '',
        teamList: (init.data && init.data.teamList) || [],
        nccList: (init.data && init.data.nccList) || []
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureMapStatus_(s) {
  s = String(s || '').toLowerCase();
  if (/da thanh toan|đã thanh toán/.test(s)) return 'completed';
  if (/da nhan hang|đã nhận hàng/.test(s)) return 'received';
  if (/da bao gia|đã báo giá|da dat hang|đã đặt hàng/.test(s)) return 'quoted';
  if (/cho|chờ/.test(s)) return 'waiting_user';
  if (/dang xu ly|đang xử lý|dang lam mau|sourcing|assigned/.test(s)) return 'in_progress';
  return 'draft';
}

function procureDateStr_(v) {
  if (!v) return '';
  if (typeof pur_formatDateForDisplay === 'function') return pur_formatDateForDisplay(v);
  if (Object.prototype.toString.call(v) === '[object Date]') {
    try {
      return Utilities.formatDate(v, PUR_BACKEND.DATE_TZ, PUR_BACKEND.DATE_DISPLAY);
    } catch (e) {}
  }
  return String(v);
}
function procureNormalizeVatPercent_(v) {
  var s = String(v || '').trim();
  if (!s) return 0;

  s = s.replace('%', '').replace(',', '.').trim();
  var n = Number(s);
  if (!isFinite(n)) return 0;

  // dữ liệu cũ: 0.08 -> 8
  if (n > 0 && n <= 1) return n * 100;

  return n;
}

function procureCalcLineMoney_(soLuong, donGia, vatPercent) {
  var sl = Number(soLuong || 0);
  var dg = Number(donGia || 0);
  var vat = Number(vatPercent || 0);

  var thanhTien = sl * dg;
  var tienThue = thanhTien * vat / 100;
  var tongTien = thanhTien + tienThue;

  return {
    thanhTien: thanhTien,
    tienThue: tienThue,
    tongTien: tongTien
  };
}
function procureParseDate_(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') return v;
  var s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) {
    var q = s.split('/');
    return new Date(+q[2], +q[1] - 1, +q[0]);
  }
  var d = new Date(s);
  return isNaN(d) ? null : d;
}

function procureIsOverdue_(neededBy, statusRaw) {
  if (!neededBy || /da nhan hang|đã nhận hàng|da thanh toan|đã thanh toán/i.test(String(statusRaw || ''))) return false;
  var dt = procureParseDate_(neededBy);
  if (!dt) return false;
  var t = new Date();
  t.setHours(0, 0, 0, 0);
  dt.setHours(0, 0, 0, 0);
  return dt < t;
}

/**
 * Helper: convert DRIVE_FILE_ID → thumbnail URL (nếu không có IMAGE_URL trực tiếp)
 */
function procureDriveIdToThumbUrl_(fileId) {
  var id = String(fileId || '').trim();
  if (!id) return '';
  // Google Drive thumbnail URL công khai
  return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w200';
}

/**
 * procureListRequests — UNCHANGED logic, CHỈ thêm imageUrl + driveFileId vào mỗi line
 */
function procureListRequests(query) {
  try {
    var res = (typeof searchRecords === 'function')
      ? searchRecords(query || {}, 1, 2000)
      : { success: false, message: 'searchRecords không tồn tại' };

    if (!res || res.success === false) {
      return {
        success: false,
        message: (res && res.message) || 'searchRecords lỗi'
      };
    }

    var grouped = {};

    (res.data.records || []).forEach(function (r) {
      var ma = String(r.MA_DH || '').trim();
      if (!ma) return;

      if (!grouped[ma]) {
        grouped[ma] = {
          id: ma,
          title: '',
          requester: '',
          email: '',
          team: '',
          project: '',
          hangMuc: '',
          statusRaw: '',
          status: 'draft',
          neededBy: '',
          createdAt: '',
          diemNhan: '',
          amount: 0,
          itemCount: 0,
          suppliers: [],
          overdue: false,
          lines: [],
          updatedAt: 0
        };
      }

      var a = grouped[ma];

      a.title = a.title || String(r.TEN_DU_AN || r.TEN_HANG || '(Chưa có tên)').trim();
      a.requester = a.requester || String(r.TEN || '').trim();
      a.email = a.email || String(r.EMAIL || '').trim();
      a.team = a.team || String(r.TEAM || '').trim();
      a.project = a.project || String(r.TEN_DU_AN || '').trim();
      a.hangMuc = a.hangMuc || String(r.HANG_MUC || r.LOAI_HH || '').trim();
      a.statusRaw = a.statusRaw || String(r.TIEN_TRINH || '').trim();
      a.status = procureMapStatus_(a.statusRaw);
      a.neededBy = a.neededBy || procureDateStr_(r.NGAY_NHAN);
      a.createdAt = a.createdAt || procureDateStr_(r.NGAY_YC);
      a.diemNhan = a.diemNhan || String(r.DIEM_NHAN || '').trim();
      a.amount += Number(r.TONG_TIEN || 0);
      a.itemCount++;

      if (r.NCC) {
        var n = String(r.NCC).trim();
        if (a.suppliers.indexOf(n) < 0) a.suppliers.push(n);
      }

      a.overdue = procureIsOverdue_(a.neededBy, a.statusRaw);

      // ── Resolve image URL (ưu tiên IMAGE_URL, fallback DRIVE_FILE_ID) ──
      var rawImageUrl = String(r.IMAGE_URL || '').trim();
      var rawDriveId  = String(r.DRIVE_FILE_ID || '').trim();
      var resolvedImageUrl = rawImageUrl ||
                             (rawDriveId ? procureDriveIdToThumbUrl_(rawDriveId) : '');

      a.lines.push({
        rowIndex:      Number(r._ROW_INDEX || r.rowIndex || 0),
        idItem:        r.ID_ITEM       || '',
        loaiHH:        r.LOAI_HH       || '',
        tenHang:       r.TEN_HANG      || '',
        moTaNgan:      r.MO_TA_NGAN    || '',
        soLuong:       r.SO_LUONG      || '',
        donGia:        Number(r.DON_GIA || 0),
        vat:           r.VAT           || '',
        tongTien:      Number(r.TONG_TIEN || 0),
        dvt:           r.DVT           || '',
        ncc:           r.NCC           || '',
        soPr:          r.SO_PR         || '',
        fileBg:        r.FILE_BG       || '',
        ghiChu:        r.GHI_CHU       || '',
        masterContract:r.MASTER_CONTRACT || '',
        maHang:        r.MA_HANG       || '',
        nhapKho:       r.NHAP_KHO      || '',
        tienTrinh:     r.TIEN_TRINH    || '',
        soHopDong:     r.SO_HOP_DONG   || '',
        draftHopDong:  r.DRAFT_HOP_DONG || '',
        // HĐ & Chiết khấu
        lyDoChon:      r.LY_DO_CHON    || '',
        hinhThucTt:    r.HINH_THUC_TT  || '',
        thoiHanTt:     r.THOI_HAN_TT   || '',
        ngayKyHd:      r.NGAY_KY_HD    || '',
        vendorNo:      r.VENDOR_NO      || '',
        chietKhau:     Number(r.CHIET_KHAU || 0),
        // ── NEW: ảnh sản phẩm ──
        imageUrl:      resolvedImageUrl,
        driveFileId:   rawDriveId
      });

      var d1 = procureParseDate_(r.NGAY_YC);
      var d2 = procureParseDate_(r.NGAY_NHAN);
      var candidate = d1 || d2 || null;
      var candidateTime = candidate ? candidate.getTime() : 0;

      if (candidateTime > a.updatedAt) {
        a.updatedAt = candidateTime;
      }
    });

    var records = Object.keys(grouped)
      .map(function (k) { return grouped[k]; })
      .sort(function (a, b) {
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });

    return {
      success: true,
      data: {
        records: records
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureGetDashboardStats() {
  var x = procureListRequests({});
  if (!x || x.success === false) return x;
  var rows = x.data.records || [];
  var total = 0, active = 0, overdue = 0, received = 0, completed = 0;
  rows.forEach(function (r) {
    total += Number(r.amount || 0);
    if (['in_progress', 'quoted', 'waiting_user'].indexOf(r.status) >= 0) active++;
    if (r.overdue) overdue++;
    if (r.status === 'received') received++;
    if (r.status === 'completed') completed++;
  });
  return {
    success: true,
    data: {
      totalRequests: rows.length,
      totalSpend: total,
      active: active,
      overdue: overdue,
      received: received,
      completed: completed
    }
  };
}

function procureListSuppliers() {
  var req = procureListRequests({});
  var lk = procureGetLookups();
  if (!req || req.success === false) return req;

  var map = {};

  // Khởi tạo từ DM_NCC / lookup trước
  ((lk.data && lk.data.nccList) || []).forEach(function (x) {
    var name = String(x.ncc || x.NCC || '').trim();
    if (name) {
      map[name] = {
        name: name,
        masterContract: String(x.master || x.MASTER_CONTRACT || '').trim(),
        orders: 0,
        spend: 0,
        itemCount: 0,
        _orderSet: {}
      };
    }
  });

  // ✅ CỘNG THEO TỪNG LINE, KHÔNG CỘNG THEO TOÀN ĐƠN
  (req.data.records || []).forEach(function (r) {
    var orderId = String(r.id || '').trim();

    (r.lines || []).forEach(function (line) {
      var name = String(line.ncc || '').trim();
      if (!name) return;

      if (!map[name]) {
        map[name] = {
          name: name,
          masterContract: String(line.masterContract || '').trim(),
          orders: 0,
          spend: 0,
          itemCount: 0,
          _orderSet: {}
        };
      }

      // cộng đúng theo line của NCC đó
      map[name].spend += Number(line.tongTien || 0);
      map[name].itemCount += 1;

      // đếm số đơn duy nhất có NCC này
      if (orderId && !map[name]._orderSet[orderId]) {
        map[name]._orderSet[orderId] = true;
        map[name].orders += 1;
      }

      // fallback master contract nếu lookup chưa có
      if (!map[name].masterContract && line.masterContract) {
        map[name].masterContract = String(line.masterContract || '').trim();
      }
    });
  });

  var records = Object.keys(map).map(function (k) {
    var item = map[k];
    delete item._orderSet;
    return item;
  });

  return { success: true, data: { records: records } };
}

/**
 * procureListWarehouse — thêm imageUrl, driveFileId cho mỗi record
 */
function procureListWarehouse() {
  try {
    var sh = _sheet();
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function (h, i) { H[String(h || '').trim().toUpperCase()] = i + 1; });
    var lr = sh.getLastRow();
    if (lr < 2) return { success: true, data: { records: [] } };

    var vals = sh.getRange(2, 1, lr - 1, sh.getLastColumn()).getValues();
    var out = [];
    vals.forEach(function (r, i) {
      var ma = H.MA_DH ? r[H.MA_DH - 1] : '';
      if (!ma) return;

      // ── Resolve image URL ──
      var rawImageUrl = H.IMAGE_URL    ? String(r[H.IMAGE_URL - 1]    || '').trim() : '';
      var rawDriveId  = H.DRIVE_FILE_ID? String(r[H.DRIVE_FILE_ID - 1]|| '').trim() : '';
      var resolvedImageUrl = rawImageUrl ||
                             (rawDriveId ? procureDriveIdToThumbUrl_(rawDriveId) : '');

      out.push({
        rowIndex:    i + 2,
        maDh:        String(ma || '').trim(),
        maHang:      H.MA_HANG   ? String(r[H.MA_HANG   - 1] || '').trim() : '',
        tenHang:     H.TEN_HANG  ? r[H.TEN_HANG  - 1] : '',
        team:        H.TEAM      ? r[H.TEAM      - 1] : '',
        ncc:         H.NCC       ? r[H.NCC       - 1] : '',
        soPr:        H.SO_PR     ? r[H.SO_PR     - 1] : '',
        nhapKho:     H.NHAP_KHO  ? String(r[H.NHAP_KHO  - 1] || '').trim() : '',
        tongTien:    H.TONG_TIEN ? Number(r[H.TONG_TIEN - 1] || 0) : 0,
        // ── NEW: ảnh ──
        imageUrl:    resolvedImageUrl,
        driveFileId: rawDriveId
      });
    });

    return { success: true, data: { records: out } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureGetReports() {
  try {
    var req = procureListRequests({});
    if (!req || req.success === false) return req;

    var byTeam = {}, byMonth = {};
    (req.data.records || []).forEach(function (r) {
      var team = String(r.team || 'Khác').trim() || 'Khác';
      byTeam[team] = (byTeam[team] || 0) + Number(r.amount || 0);

      var dt = procureParseDate_(r.createdAt);
      var key = dt ? Utilities.formatDate(dt, PUR_BACKEND.DATE_TZ || 'Asia/Ho_Chi_Minh', 'yyyy-MM') : 'Khác';
      byMonth[key] = (byMonth[key] || 0) + Number(r.amount || 0);
    });

    return { success: true, data: { byTeam: byTeam, byMonth: byMonth } };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function procureAskAI(prompt, history) {
  history = history || [];
  try {
    var apiKey = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY') || '';
    if (apiKey) {
      var stats = procureGetDashboardStats();
      var reports = procureGetReports();
      var sup = procureListSuppliers();
      var bt = (reports.data && reports.data.byTeam) || {};
      var supStr = (sup.data && sup.data.records)
        ? sup.data.records.slice(0, 8).map(function (s) { return s.name + '(' + s.orders + ' đơn)'; }).join(', ')
        : '';
      var sd = stats.data || {};
      var sysPrompt = 'Bạn là ProcureOS AI, trợ lý mua hàng Garena. Trả lời bằng tiếng Việt.\n' +
        'Dữ liệu: tổng đơn=' + (sd.totalRequests || 0) + ', active=' + (sd.active || 0) +
        ', quá hạn=' + (sd.overdue || 0) + ', tổng chi tiêu=' + (sd.totalSpend || 0) + 'đ.\n' +
        'Chi tiêu by team: ' + JSON.stringify(bt) + '\nNCC: ' + supStr + '\n' +
        'Nhiệm vụ: phân tích, trả lời đơn hàng, NCC, chi tiêu. Trả lời ngắn gọn, có emoji.';

      var msgs = (history || []).slice(-8);
      msgs.push({ role: 'user', content: String(prompt || '') });

      var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
        method: 'post',
        contentType: 'application/json',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        payload: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 900,
          system: sysPrompt,
          messages: msgs
        }),
        muteHttpExceptions: true
      });

      var data = JSON.parse(resp.getContentText() || '{}');
      var text = (data.content && data.content[0] && data.content[0].text) ? data.content[0].text : '';
      if (text) return { success: true, text: text, history: history };
    }
  } catch (err) {
    Logger.log('procureAskAI error: ' + err.message);
  }

  var ql = String(prompt || '').toLowerCase();
  var sd2 = {};
  try {
    var r2 = procureGetDashboardStats();
    if (r2.success) sd2 = r2.data;
  } catch (e) {}

  if (/qua han|overdue/.test(ql)) {
    return { success: true, text: 'Có ' + (sd2.overdue || 0) + ' đơn hàng quá hạn. Vào tab "Đơn hàng" để xem chi tiết.', history: history };
  }
  if (/chi tieu|spend/.test(ql)) {
    return { success: true, text: 'Tổng chi tiêu: ' + Number(sd2.totalSpend || 0).toLocaleString('vi-VN') + 'đ. Có ' + (sd2.totalRequests || 0) + ' đơn hàng.', history: history };
  }
  return {
    success: true,
    text: 'Tổng quan: ' + (sd2.totalRequests || 0) + ' đơn - ' + (sd2.active || 0) + ' đang xử lý - ' + (sd2.overdue || 0) + ' quá hạn. Cấu hình ANTHROPIC_API_KEY trong Script Properties để AI hoạt động đầy đủ.',
    history: history
  };
}

function _sheet() {
  try {
    var ss = (PUR_BACKEND && PUR_BACKEND.SPREADSHEET_ID)
      ? SpreadsheetApp.openById(PUR_BACKEND.SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(PUR_BACKEND.SHEET_NAME || 'DATA');
    if (!sh) throw new Error('Không thấy sheet: ' + (PUR_BACKEND.SHEET_NAME || 'DATA'));
    return sh;
  } catch (err) {
    var sh2 = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PUR_BACKEND.SHEET_NAME || 'DATA');
    if (!sh2) throw new Error('Không thấy sheet DATA: ' + err.message);
    return sh2;
  }
}

function procureGetSupplierDetail(name){
  try {
    if (typeof procureGetSupplierDetail_ === 'function') {
      return procureGetSupplierDetail_(name);
    }
    return { success:false, message:'Thiếu hàm procureGetSupplierDetail_' };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

function procureSaveSupplier(payload){
  try {
    if (typeof procureSaveSupplier_ === 'function') {
      return procureSaveSupplier_(payload);
    }
    return { success:false, message:'Thiếu hàm procureSaveSupplier_' };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

function procureGetItemDetail(rowIndex){
  try {
    if (typeof procureGetItemDetail_ === 'function') {
      return procureGetItemDetail_(rowIndex);
    }
    return { success:false, message:'Thiếu hàm procureGetItemDetail_' };
  } catch (err) {
    return { success:false, message:err.message };
  }
}

// ══════════════════════════════════════════════════════════════
//  NEW: sendActionForSelectedLines
//  Gửi email theo danh sách rowIndex (thay vì chỉ theo MA_DH)
//  Backward compatible: sendActionOne() vẫn giữ nguyên
// ══════════════════════════════════════════════════════════════
/**
 * Gửi action email cho từng rowIndex được chọn trong Mail Center.
 * @param {string} action  - 'confirm' | 'handover' | 'survey' | 'wh_remind'
 * @param {number[]} rows  - mảng rowIndex (1-based, từ sheet DATA)
 * @param {string} extraCc - CC bổ sung (optional)
 * @returns {{ success, results: [{rowIndex, ok, message}] }}
 */
function sendActionForSelectedLines(action, rows, extraCc) {
  try {
    action  = String(action || '').trim();
    rows    = Array.isArray(rows) ? rows : [];
    extraCc = String(extraCc || '').trim();

    if (!action) return { success: false, message: 'Thiếu action' };
    if (!rows.length) return { success: false, message: 'Không có dòng nào được chọn' };

    var sh = _sheet();
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    if (!H.MA_DH) return { success: false, message: 'Sheet DATA thiếu cột MA_DH' };

    // Gom các dòng theo MA_DH: nếu chọn nhiều dòng cùng đơn thì gửi 1 email,
    // nhưng nội dung hàng hóa chỉ gồm các dòng đã chọn.
    var grouped = {};
    rows.forEach(function(rowIndex) {
      var ri = parseInt(rowIndex, 10);
      if (!ri || ri <= 1) return;
      if (ri > sh.getLastRow()) return;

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
        if (typeof sendActionOneForRows_ === 'function') {
          var res = sendActionOneForRows_(action, ma, rowList, extraCc);
          results.push({
            maDh: ma,
            rowIndexes: rowList,
            ok: true,
            message: 'Đã gửi ' + action + ' cho ' + rowList.length + ' dòng đã chọn'
          });
        } else {
          // Fallback an toàn: không dùng sendActionOne(ma) vì sẽ gửi cả đơn.
          results.push({
            maDh: ma,
            rowIndexes: rowList,
            ok: false,
            message: 'Thiếu hàm sendActionOneForRows_ trong Mainmerge. Không gửi để tránh gửi cả đơn.'
          });
        }
      } catch(lineErr) {
        results.push({ maDh: ma, rowIndexes: rowList, ok: false, message: lineErr.message });
      }
    });

    var okCount   = results.filter(function(r){ return r.ok;  }).length;
    var failCount = results.filter(function(r){ return !r.ok; }).length;

    return {
      success: failCount === 0,
      message: 'Đã xử lý ' + results.length + ' nhóm đơn: ' + okCount + ' thành công, ' + failCount + ' lỗi',
      results: results
    };
  } catch(err) {
    return { success: false, message: err.message };
  }
}


/**
 * Lấy danh sách NCC + lines cho 1 đơn hàng (dùng trong tab Tạo HĐ)
 * @param {string} maDh
 * @returns {{ success, data: { nccList: [{ncc, lines:[{rowIndex,tenHang,tongTien}], total}] } }}
 */
function procureGetOrderNccLines(maDh) {
  try {
    maDh = String(maDh || '').trim();
    if (!maDh) return { success: false, message: 'Thiếu maDh' };

    var sh = _sheet();
    var headers = _headers_(sh);
    var H = {};
    headers.forEach(function(h, i){ H[String(h||'').trim().toUpperCase()] = i+1; });

    var lr   = sh.getLastRow();
    if (lr < 2) return { success: true, data: { nccList: [] } };

    var vals = sh.getRange(2, 1, lr-1, sh.getLastColumn()).getValues();
    var nccMap = {};

    vals.forEach(function(row, i) {
      var rowMa = H.MA_DH ? String(row[H.MA_DH - 1] || '').trim() : '';
      if (rowMa !== maDh) return;
      var rowDaXoa = H.DA_XOA ? String(row[H.DA_XOA - 1] || '').trim().toUpperCase() : '';
      if (rowDaXoa === 'TRUE') return;

      var ncc      = H.NCC      ? String(row[H.NCC      - 1] || '').trim() : '';
      var tenHang  = H.TEN_HANG ? String(row[H.TEN_HANG - 1] || '').trim() : '';
      var soLuong  = H.SO_LUONG ? Number(row[H.SO_LUONG - 1] || 0) : 0;
      var tongTien = H.TONG_TIEN? Number(row[H.TONG_TIEN- 1] || 0) : 0;
      var soHd     = H.SO_HOP_DONG ? String(row[H.SO_HOP_DONG - 1] || '').trim() : '';
      var draftHd  = H.DRAFT_HOP_DONG ? String(row[H.DRAFT_HOP_DONG - 1] || '').trim() : '';

      if (!ncc) ncc = '(Chưa có NCC)';

      var donGia = H.DON_GIA ? Number(row[H.DON_GIA - 1] || 0) : 0;
      var vatRaw = H.VAT     ? row[H.VAT - 1]                   : '';
      var vatPct = procureNormalizeVatPercent_(vatRaw);

      if (!nccMap[ncc]) nccMap[ncc] = { ncc: ncc, lines: [], total: 0, soHopDong: soHd, draftHopDong: draftHd };
      nccMap[ncc].lines.push({ rowIndex: i + 2, tenHang: tenHang, soLuong: soLuong, donGia: donGia, vat: vatPct, tongTien: tongTien });
      nccMap[ncc].total += tongTien;
      if (!nccMap[ncc].soHopDong && soHd) nccMap[ncc].soHopDong = soHd;
      if (!nccMap[ncc].draftHopDong && draftHd) nccMap[ncc].draftHopDong = draftHd;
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
 * BRIDGE PATCH 2604 v4
 * Function chính sendActionForSelectedLines nằm ở Mainmerge v4.
 * Bridge file giữ nguyên API và tương thích ProcureOS_app_v5.
 ************************************************************/

/************************************************************
 * PROCUREOS BRIDGE MAIL CENTER FIX v5
 * Thin wrapper: uu tien Mainmerge.sendActionForSelectedLines override v5.
 ************************************************************/
function procureosSendSelectedEmailLinesV5_(action, rows, extraCc) {
  return sendActionForSelectedLines(action, rows, extraCc);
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
// procureGetSupplierDetail_ — vFinal version defined below

// procureGetSupplierDetail (wrapper) — second copy removed
/************************************************************
 * CONTRACT TEMPLATE TABLE PATCH v14
 * Mục tiêu:
 * - Giữ nguyên cấu trúc Google Docs template.
 * - Tự nhân bản dòng hàng hóa có placeholder trong bảng mẫu.
 * - Nếu template có nhiều dòng placeholder thừa thì tự xóa, chỉ giữ số dòng = line được chọn.
 * - Replace các placeholder tổng tiền trong chính bảng mẫu.
 ************************************************************/

function procCt_escapeRegex_(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function procCt_replaceInTableRow_(row, key, value) {
  var v = String(value == null ? '' : value);
  var k = procCt_escapeRegex_(key);
  var patterns = [
    '\\\{\\\{\\s*' + k + '\\s*\\\}\\\}',
    '\\\{\\s*' + k + '\\s*\\\}'
  ];
  for (var c = 0; c < row.getNumCells(); c++) {
    var cell = row.getCell(c);
    patterns.forEach(function(p) {
      try { cell.replaceText(p, v); } catch (_) {}
    });
  }
}

function procCt_replaceBodyPlaceholder_(body, key, value) {
  var v = String(value == null ? '' : value);
  var k = procCt_escapeRegex_(key);
  [
    '\\\{\\\{\\s*' + k + '\\s*\\\}\\\}',
    '\\\{\\s*' + k + '\\s*\\\}'
  ].forEach(function(p) {
    try { body.replaceText(p, v); } catch (_) {}
  });
}

function procCt_tableHasItemPlaceholder_(table) {
  var text = '';
  try { text = table.getText(); } catch (_) { text = ''; }
  return /\{\{?\s*(TEN_HANG|SL|SO_LUONG|DON_GIA|DVT)\s*\}?\}/i.test(text);
}

function procCt_rowHasItemPlaceholder_(row) {
  var text = '';
  try { text = row.getText(); } catch (_) { text = ''; }
  return /\{\{?\s*(TEN_HANG|SL|SO_LUONG|DON_GIA|DVT)\s*\}?\}/i.test(text);
}

function procCt_findItemTemplateTable_(body) {
  var tables = [];
  try { tables = body.getTables(); } catch (_) { tables = []; }
  for (var t = 0; t < tables.length; t++) {
    var table = tables[t];
    if (!procCt_tableHasItemPlaceholder_(table)) continue;

    var rowIndexes = [];
    for (var r = 0; r < table.getNumRows(); r++) {
      var row = table.getRow(r);
      if (procCt_rowHasItemPlaceholder_(row)) rowIndexes.push(r);
    }
    if (rowIndexes.length) {
      return { table: table, templateRowIndex: rowIndexes[0], placeholderRowIndexes: rowIndexes };
    }
  }
  return null;
}

function procCt_moneyNoCurrency_(n) {
  var num = Math.round(Number(n || 0));
  return isFinite(num) ? num.toLocaleString('vi-VN') : '0';
}

function procCt_moneyVnd_(n) {
  return procCt_moneyNoCurrency_(n);
}

function procCt_uniqueVatLabel_(lines) {
  var seen = {};
  var arr = [];
  (lines || []).forEach(function(l) {
    var s = procCt_pct_(l.vatPct || 0);
    if (!seen[s]) { seen[s] = true; arr.push(s); }
  });
  return arr.length === 1 ? arr[0] : arr.join(' / ');
}

function procCt_numToVietnamese_(num) {
  num = Math.round(Number(num || 0));
  if (!isFinite(num) || num <= 0) return 'Không đồng';
  var dv = ['', 'nghìn', 'triệu', 'tỷ'];
  var cs = ['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
  function read3(n, full) {
    var tram = Math.floor(n / 100), chuc = Math.floor((n % 100) / 10), donvi = n % 10;
    var s = [];
    if (full || tram > 0) {
      s.push(cs[tram] + ' trăm');
      if (chuc === 0 && donvi > 0) s.push('lẻ');
    }
    if (chuc > 1) {
      s.push(cs[chuc] + ' mươi');
      if (donvi === 1) s.push('mốt');
      else if (donvi === 5) s.push('lăm');
      else if (donvi > 0) s.push(cs[donvi]);
    } else if (chuc === 1) {
      s.push('mười');
      if (donvi === 5) s.push('lăm');
      else if (donvi > 0) s.push(cs[donvi]);
    } else if (donvi > 0) {
      s.push(cs[donvi]);
    }
    return s.join(' ');
  }
  var groups = [];
  while (num > 0) { groups.push(num % 1000); num = Math.floor(num / 1000); }
  var parts = [];
  for (var i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    var full = i < groups.length - 1;
    var part = read3(groups[i], full);
    if (dv[i]) part += ' ' + dv[i];
    parts.push(part);
  }
  var out = parts.join(' ').replace(/\s+/g, ' ').trim();
  return out.charAt(0).toUpperCase() + out.slice(1) + ' đồng';
}

function procCt_buildLinesFromData_v14_(sh, maDh, ncc, selectedRows) {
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
    var hinhThucTtRaw = procCt_get_(row, H, ['HINH_THUC_TT', 'HÌNH THỨC TT', 'HINH THUC TT', 'HTTT', 'HINH_THUC_THANH_TOAN']);
    var depositDueRaw = procCt_get_(row, H, ['DEPOSIT_DUE_DAYS', 'SO_NGAY_TAM_UNG', 'NGAY_TAM_UNG']);
    var balanceDueRaw = procCt_get_(row, H, ['BALANCE_DUE_DAYS', 'SO_NGAY_THANH_TOAN_CON_LAI', 'NGAY_THANH_TOAN_CON_LAI']);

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
      hinhThucTt: String(hinhThucTtRaw || '').trim(),
      depositDueDays: procCt_toNumber_(depositDueRaw) || '',
      balanceDueDays: procCt_toNumber_(balanceDueRaw) || ''
    });
  });

  return rows;
}

function procCt_fillExistingItemTable_(body, lines) {
  var found = procCt_findItemTemplateTable_(body);
  if (!found) return false;

  var table = found.table;
  var templateIdx = found.templateRowIndex;
  var placeholderRows = found.placeholderRowIndexes || [templateIdx];

  // Xóa các dòng placeholder thừa trong template, giữ lại dòng đầu làm mẫu.
  placeholderRows.sort(function(a, b){ return b - a; }).forEach(function(idx) {
    if (idx !== templateIdx) {
      try { table.removeRow(idx); } catch (_) {}
    }
  });

  // Sau khi xóa dòng thừa, xác định lại vị trí dòng mẫu nếu cần.
  var cleanTemplateIdx = 0;
  for (var i = 0; i < table.getNumRows(); i++) {
    if (procCt_rowHasItemPlaceholder_(table.getRow(i))) { cleanTemplateIdx = i; break; }
  }

  var templateRow = table.getRow(cleanTemplateIdx);
  var templateCopy = templateRow.copy();

  // Thêm đủ số dòng theo dữ liệu chọn. Dòng mẫu hiện có dùng cho line đầu.
  for (var r = 1; r < lines.length; r++) {
    try { table.insertTableRow(cleanTemplateIdx + r, templateCopy.copy()); }
    catch (_) { table.appendTableRow(templateCopy.copy()); }
  }

  // Nếu vì lý do nào đó không có line thì xóa dòng mẫu.
  if (!lines.length) {
    try { table.removeRow(cleanTemplateIdx); } catch (_) {}
    return true;
  }

  for (var j = 0; j < lines.length; j++) {
    var line = lines[j];
    var row = table.getRow(cleanTemplateIdx + j);
    var data = {
      STT: j + 1,
      TEN_HANG: line.tenHang || '',
      DVT: line.dvt || '',
      DON_VI: line.dvt || '',
      SL: procCt_moneyVnd_(line.sl),
      SO_LUONG: procCt_moneyVnd_(line.sl),
      DON_GIA: procCt_moneyVnd_(line.donGia),
      VAT: procCt_pct_(line.vatPct),
      VAT_RATE: procCt_pct_(line.vatPct),
      THANH_TIEN: procCt_moneyVnd_(line.thanhTien),
      TONG_TIEN: procCt_moneyVnd_(line.tongTien)
    };

    // Nếu cột STT trong template là số tĩnh "1" chứ không phải {{STT}}, vẫn ép tăng 1,2,3...
    try {
      if (row.getNumCells() > 0) {
        var sttCellText = String(row.getCell(0).getText() || '').trim();
        if (!sttCellText || /^\d+$/.test(sttCellText) || /\{\{?\s*STT\s*\}?\}/i.test(sttCellText)) {
          row.getCell(0).setText(String(j + 1));
        }
      }
    } catch (_) {}

    Object.keys(data).forEach(function(k) { procCt_replaceInTableRow_(row, k, data[k]); });
  }

  return true;
}


function procCt_parsePaymentPercent_(raw) {
  var s = String(raw == null ? '' : raw).trim();

  // Trống / khoảng trắng = thanh toán 100%
  if (!s) return 100;

  s = s.replace(/\s+/g, '').replace('%', '').replace(',', '.');

  var m = s.match(/\d+(?:\.\d+)?/);
  if (!m) return 100;

  var n = Number(m[0]);
  if (!isFinite(n) || n <= 0) return 100;

  if (n > 0 && n <= 1) n = n * 100;
  if (n >= 100) return 100;

  return Math.round(n * 100) / 100;
}

function procCt_getPaymentMeta_(lines, totalTongTien) {
  var raw = '';
  var depositDueDays = '';
  var balanceDueDays = '';

  (lines || []).some(function(l) {
    var v = String(l.hinhThucTt || '').trim();
    if (!raw && v) raw = v;
    if (!depositDueDays && l.depositDueDays) depositDueDays = l.depositDueDays;
    if (!balanceDueDays && l.balanceDueDays) balanceDueDays = l.balanceDueDays;
    return !!raw && !!depositDueDays && !!balanceDueDays;
  });

  var depositPct = procCt_parsePaymentPercent_(raw);

  // Chỉ 1-99% mới là thanh toán từng đợt
  var isInstallment = depositPct > 0 && depositPct < 100;

  var balancePct = isInstallment ? Math.max(0, 100 - depositPct) : 0;
  var depositAmount = isInstallment ? Math.round(Number(totalTongTien || 0) * depositPct / 100) : 0;
  var balanceAmount = isInstallment ? Math.round(Number(totalTongTien || 0) - depositAmount) : 0;

  return {
    raw: raw,
    isInstallment: isInstallment,
    depositPercent: isInstallment ? depositPct : 0,
    balancePercent: balancePct,
    depositAmount: depositAmount,
    balanceAmount: balanceAmount,
    depositDueDays: depositDueDays || 14,
    balanceDueDays: balanceDueDays || 30
  };
}

function procCt_applyPaymentSection_(body, meta) {
  try {
    var idxOne = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*100%/i,
      0
    );

    var idxMulti = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*theo\s*từng\s*đợt/i,
      0
    );

    if (idxOne < 0 || idxMulti < 0) return;

    if (meta && meta.isInstallment) {
      procCt_removeBodyChildrenRange_(body, idxOne, idxMulti);
      return;
    }

    // Giữ 100%, chỉ xóa cụm từng đợt.
    // Điểm dừng là b. Hóa đơn, KHÔNG phải 1.3.
    var stopAt = -1;
    var n = body.getNumChildren();

    for (var i = idxMulti + 1; i < n; i++) {
      var s = String(procCt_childText_(body.getChild(i)) || '')
        .trim()
        .replace(/\s+/g, ' ');

      if (
        /^b[\.\)]?\s*H[oó]a\s*đơn/i.test(s) ||
        /^H[oó]a\s*đơn$/i.test(s) ||
        /^Đối\s+với\s+h[oó]a\s*đơn/i.test(s)
      ) {
        stopAt = i;
        break;
      }
    }

    // Không tìm được b. Hóa đơn thì không xóa để tránh mất b/c
    if (stopAt < 0) return;

    procCt_removeBodyChildrenRange_(body, idxMulti, stopAt);

  } catch (err) {
    Logger.log('procCt_applyPaymentSection_ skipped: ' + err.message);
  }
}

function procCt_childText_(child) {
  try { return String(child.getText ? child.getText() : '').trim(); } catch (_) { return ''; }
}

function procCt_findBodyChildIndexByRegex_(body, regex, startAt) {
  var n = body.getNumChildren();
  for (var i = startAt || 0; i < n; i++) {
    var txt = procCt_childText_(body.getChild(i));
    if (regex.test(txt)) return i;
  }
  return -1;
}

function procCt_removeBodyChildrenRange_(body, startIdx, endExclusive) {
  if (startIdx < 0 || endExclusive <= startIdx) return;
  for (var i = endExclusive - 1; i >= startIdx; i--) {
    try { body.removeChild(body.getChild(i)); } catch (_) {}
  }
}

/************************************************************
 * CONTRACT PATCH v16
 * - Add {{NGAY_NHAN}} from DATA (selected rows): prefer first non-empty NGAY_NHAN.
 * - Add supplier delivery contact placeholders from sheet NCC:
 *   {{NHAN_SU_PT}}, {{EMAIL_PT}}, {{DT_NS_PT}}
 * - Keep template structure, only replace placeholders / fill existing table.
 ************************************************************/

function procCt_formatContractDate_(v) {
  if (!v) return '';
  var tz = (typeof CONFIG !== 'undefined' && CONFIG.DATE_TZ) ? CONFIG.DATE_TZ : 'Asia/Ho_Chi_Minh';
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v)) {
    try { return Utilities.formatDate(v, tz, 'dd/MM/yyyy'); } catch (_) {}
  }
  var s = String(v || '').trim();
  if (!s) return '';
  var d = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    var p = s.split('-');
    d = new Date(+p[0], +p[1] - 1, +p[2]);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) {
    var q = s.split('/');
    var y = +q[2]; if (y < 100) y += 2000;
    d = new Date(y, +q[1] - 1, +q[0]);
  } else {
    d = new Date(s);
  }
  if (d && !isNaN(d)) {
    try { return Utilities.formatDate(d, tz, 'dd/MM/yyyy'); } catch (_) {}
  }
  return s;
}

function procCt_firstNonEmpty_(arr) {
  for (var i = 0; i < (arr || []).length; i++) {
    var v = arr[i];
    if (v !== null && v !== undefined && String(v).trim() !== '') return v;
  }
  return '';
}

function procCt_getProcureSpreadsheet_() {
  var id = '';
  try {
    id = String((PUR_BACKEND && PUR_BACKEND.SPREADSHEET_ID) || '').trim();
  } catch (_) {}

  if (id) return SpreadsheetApp.openById(id);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function procCt_readSupplierFromNccSheet_(supplierName) {
  var ss = procCt_getProcureSpreadsheet_();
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
      address: procCt_get_(row, H, ['DIA_CHI', 'ĐỊA CHỈ', 'DIA_CHI_NCC']),
      representative: procCt_get_(row, H, ['NGUOI_DAI_DIEN', 'NGƯỜI ĐẠI DIỆN', 'DAI_DIEN_NCC']),
      title: procCt_get_(row, H, ['CHUC_VU_DAI_DIEN_NCC', 'CHUC_VU', 'CHỨC VỤ', 'CHUC_VU_NCC']),
      phone: procCt_get_(row, H, ['SO_DIEN_THOAI', 'SỐ ĐIỆN THOẠI', 'SDT', 'PHONE']),
      email: procCt_get_(row, H, ['EMAIL', 'EMAIL_NCC', 'MAIL']),
      bankName: procCt_get_(row, H, ['NGAN_HANG', 'NGÂN HÀNG', 'BANK']),
      bankAccount: procCt_get_(row, H, ['SO_TAI_KHOAN', 'SỐ TÀI KHOẢN', 'STK', 'TAI_KHOAN']),
      bankBranch: procCt_get_(row, H, ['CHI_NHANH_NGAN_HANG', 'CHI_NHANH_NH', 'CHI NHÁNH NGÂN HÀNG', 'BANK_BRANCH']),
      masterContract: procCt_get_(row, H, ['MASTER_CONTRACT', 'HOP_DONG_KHUNG', 'HỢP ĐỒNG KHUNG']),
      masterContractNo: procCt_get_(row, H, ['MASTER_CONTRACT_NO', 'SO_HOP_DONG_KHUNG', 'CONTRACT_NO'])
    };
  }

  return { name: supplierName };
}

function procCt_buildLinesFromData_v16_(sh, maDh, ncc, selectedRows) {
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
    var ngayKyHdRaw = procCt_get_(row, H, ['NGAY_KY_HD', 'NGÀY KÝ HĐ', 'NGAY_KY_HOP_DONG', 'NGÀY KÝ HỢP ĐỒNG', 'NGAY_KY', 'NGÀY KÝ']);
    var hinhThucTtRaw = procCt_get_(row, H, ['HINH_THUC_TT', 'HÌNH THỨC TT', 'HINH THUC TT', 'HTTT', 'HINH_THUC_THANH_TOAN']);
    var depositDueRaw = procCt_get_(row, H, ['DEPOSIT_DUE_DAYS', 'SO_NGAY_TAM_UNG', 'NGAY_TAM_UNG']);
    var balanceDueRaw = procCt_get_(row, H, ['BALANCE_DUE_DAYS', 'SO_NGAY_THANH_TOAN_CON_LAI', 'NGAY_THANH_TOAN_CON_LAI']);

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
      ngayKyHdRaw: ngayKyHdRaw,
      ngayKyHd: procCt_formatContractDate_(ngayKyHdRaw),
      hinhThucTt: String(hinhThucTtRaw || '').trim(),
      depositDueDays: procCt_toNumber_(depositDueRaw) || '',
      balanceDueDays: procCt_toNumber_(balanceDueRaw) || ''
    });
  });

  return rows;
}


function procureGetSupplierDetail_(name) {
  try {
    var supplierName = String(name || '').trim();
    if (!supplierName) throw new Error('Thiếu tên NCC');
 
    // ── 1. Lấy thông tin hồ sơ NCC từ sheet NCC ──────────────────────────
    var nccData = procCt_readSupplierFromNccSheet_(supplierName);
 
    // ── 2. Lấy tất cả đơn hàng, lọc theo NCC ─────────────────────────────
    var reqResult = procureListRequests({});
    var records   = (reqResult && reqResult.success && reqResult.data)
                    ? (reqResult.data.records || [])
                    : [];
 
    // Chuẩn hoá tên để so sánh không phân biệt hoa/thường/khoảng trắng
    var norm = function(s) {
      return String(s || '').trim().toLowerCase()
             .normalize('NFC')
             .replace(/\s+/g, ' ');
    };
    var supNorm = norm(supplierName);
 
    var items    = [];
    var spend    = 0;
    var orderSet = {};
 
    records.forEach(function(r) {
      var orderId = String(r.id || '').trim();
      (r.lines || []).forEach(function(line) {
        if (norm(line.ncc) !== supNorm) return;
 
        var amount = Number(line.tongTien || 0);
        items.push({
          maDh:    orderId,
          project: String(r.project || '').trim(),
          tenHang: String(line.tenHang || '').trim(),
          soPr:    String(line.soPr   || '').trim(),
          maHang:  String(line.maHang || '').trim(),
          amount:  amount
        });
 
        spend += amount;
        if (orderId) orderSet[orderId] = true;
      });
    });
 
    var orders = Object.keys(orderSet).length;
 
    // Sắp xếp: đơn hàng mới nhất (mã lớn hơn) lên trước
    items.sort(function(a, b) {
      return String(b.maDh).localeCompare(String(a.maDh));
    });
 
    // ── 3. Trả về object đầy đủ cho openSupModal ─────────────────────────
    return {
      success: true,
      data: {
        // Hồ sơ NCC
        name:            nccData.name            || supplierName,
        taxCode:         nccData.taxCode         || '',
        address:         nccData.address         || '',
        representative:  nccData.representative  || '',
        chucVu:          nccData.title           || '',
        title:           nccData.title           || '',
        phone:           nccData.phone           || '',
        email:           nccData.email           || '',
        bankName:        nccData.bankName        || '',
        bankAccount:     nccData.bankAccount     || '',
        bankBranch:      nccData.bankBranch      || '',
        masterContract:  nccData.masterContract  || '',
        deliveryPerson:  nccData.deliveryPerson  || '',
        deliveryEmail:   nccData.deliveryEmail   || '',
        deliveryPhone:   nccData.deliveryPhone   || '',
        supplierFound:   !!nccData.rowIndex,
 
        // Thống kê từ DATA sheet
        orders:  orders,
        spend:   spend,
        items:   items          // ← đây là phần bị thiếu trong phiên bản cũ
      }
    };
 
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/************************************************************
 * CONTRACT TEMPLATE IMAGE PATCH v18
 * - Giữ nguyên cấu trúc template.
 * - Chỉ chèn hình ảnh sản phẩm bên dưới Điều III nếu dòng DATA có IMAGE_URL/DRIVE_FILE_ID.
 * - Chỉ áp dụng cho các dòng hàng đã chọn trong tab Tạo Hợp Đồng.
 ************************************************************/

function procCt_buildLinesFromData_vFinal_(sh, maDh, ncc, selectedRows) {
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
    var ngayKyHdRaw = procCt_get_(row, H, ['NGAY_KY_HD', 'NGÀY KÝ HĐ', 'NGAY_KY_HOP_DONG', 'NGÀY KÝ HỢP ĐỒNG', 'NGAY_KY', 'NGÀY KÝ']);
    var hinhThucTtRaw = procCt_get_(row, H, ['HINH_THUC_TT', 'HÌNH THỨC TT', 'HINH THUC TT', 'HTTT', 'HINH_THUC_THANH_TOAN']);
    var depositDueRaw = procCt_get_(row, H, ['DEPOSIT_DUE_DAYS', 'SO_NGAY_TAM_UNG', 'NGAY_TAM_UNG']);
    var balanceDueRaw = procCt_get_(row, H, ['BALANCE_DUE_DAYS', 'SO_NGAY_THANH_TOAN_CON_LAI', 'NGAY_THANH_TOAN_CON_LAI']);
    var imageUrlRaw = procCt_get_(row, H, ['IMAGE_URL', 'HINH_ANH', 'HÌNH ẢNH', 'LINK_ANH', 'IMAGE', 'IMG_URL']);
    var driveFileIdRaw = procCt_get_(row, H, ['DRIVE_FILE_ID', 'IMAGE_FILE_ID', 'FILE_ID_ANH', 'ANH_FILE_ID']);
    var vendorNoRaw = procCt_get_(row, H, ['VENDOR_NO', 'SO_VENDOR', 'VENDOR', 'VENDOR NUMBER']);
    var daiDienCtyKyRaw = procCt_get_(row, H, ['DAI_DIEN_CTY_KY', 'ĐẠI DIỆN CTY KÝ', 'DAI DIEN CTY KY']);
    var chucVuDaiDienCtyRaw = procCt_get_(row, H, ['CHUC_VU_DAI_DIEN_CTY', 'CHỨC VỤ ĐẠI DIỆN CTY', 'CHUC VU DAI DIEN CTY']);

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
      ngayKyHdRaw: ngayKyHdRaw,
      ngayKyHd: procCt_formatContractDate_(ngayKyHdRaw),
      hinhThucTt: String(hinhThucTtRaw || '').trim(),
      depositDueDays: procCt_toNumber_(depositDueRaw) || '',
      balanceDueDays: procCt_toNumber_(balanceDueRaw) || '',
      imageUrl: String(imageUrlRaw || '').trim(),
      driveFileId: String(driveFileIdRaw || '').trim(),
      vendorNo: String(vendorNoRaw || '').trim(),
      daiDienCtyKy:     String(daiDienCtyKyRaw || '').trim(),
      chucVuDaiDienCty: String(chucVuDaiDienCtyRaw || '').trim()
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


function procCt_getContractRootFolder_(dataSheet) {
  var folderId = '';
  try {
    folderId = (typeof PUR_BACKEND !== 'undefined' && PUR_BACKEND && PUR_BACKEND.DRIVE_FOLDER_ID)
      ? String(PUR_BACKEND.DRIVE_FOLDER_ID || '').trim()
      : '';
  } catch (_) {}

  if (folderId) {
    try { return DriveApp.getFolderById(folderId); } catch (e) {
      Logger.log('procCt_getContractRootFolder_ invalid DRIVE_FOLDER_ID: ' + e.message);
    }
  }

  try {
    var ss = dataSheet ? dataSheet.getParent() : SpreadsheetApp.getActiveSpreadsheet();
    var ssFile = DriveApp.getFileById(ss.getId());
    var parents = ssFile.getParents();
    if (parents.hasNext()) return parents.next();
  } catch (err) {
    Logger.log('procCt_getContractRootFolder_ spreadsheet parent fallback skipped: ' + err.message);
  }

  return DriveApp.getRootFolder();
}

function procCt_getOrCreateChildFolder_(parentFolder, folderName) {
  folderName = String(folderName || '').trim();
  if (!folderName) throw new Error('Thiếu tên folder cần tạo.');
  var it = parentFolder.getFoldersByName(folderName);
  return it.hasNext() ? it.next() : parentFolder.createFolder(folderName);
}

/**
 * Debug nhanh dữ liệu đầu vào tạo hợp đồng. Chạy thủ công trong Apps Script nếu nút tạo HĐ không trả kết quả.
 */
function procureDebugContractCreateInput(maDh, ncc) {
  try {
    var sh = (typeof _sheet === 'function') ? _sheet() : _getSheet_(CONFIG.SHEET_DATA);
    var lines = procCt_buildLinesFromData_vFinal_(sh, String(maDh || '').trim(), String(ncc || '').trim(), []);
    var supplier = procCt_readSupplierFromNccSheet_(String(ncc || '').trim());
    var rootFolder = procCt_getContractRootFolder_(sh);
    return {
      success: true,
      spreadsheetId: sh.getParent().getId(),
      sheetName: sh.getName(),
      maDh: maDh,
      ncc: ncc,
      matchedLines: lines.length,
      firstRows: lines.slice(0, 5).map(function(l){ return { rowIndex: l.rowIndex, tenHang: l.tenHang, tongTien: l.tongTien }; }),
      supplierFound: !!supplier.rowIndex,
      supplierName: supplier.name || '',
      rootFolderName: rootFolder.getName(),
      rootFolderId: rootFolder.getId()
    };
  } catch (err) {
    return { success: false, message: err.message, stack: err.stack || '' };
  }
}


/**
 * FINAL CONTRACT helpers: dùng tên riêng để tránh bị ghi đè bởi các hàm trùng trong Mainmerge.
 */
function procCt_getProcureSpreadsheet_vFinal_() {
  var id = '';
  try { id = String((PUR_BACKEND && PUR_BACKEND.SPREADSHEET_ID) || '').trim(); } catch (_) {}
  if (id) return SpreadsheetApp.openById(id);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function procCt_readSupplierFromNccSheet_vFinal_(supplierName) {
  var ss = procCt_getProcureSpreadsheet_vFinal_();
  var sh = ss.getSheetByName('NCC');
  if (!sh) return { name: supplierName, _notFoundReason: 'Không thấy sheet NCC trong file ' + ss.getId() };
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return { name: supplierName, _notFoundReason: 'Sheet NCC chưa có dữ liệu' };
  var H = procCt_headerMap_(values[0]);
  var cName = procCt_col_(H, ['NCC', 'TEN_CONG_TY', 'TEN_NCC', 'NHA_CUNG_CAP', 'NHÀ CUNG CẤP']);
  if (!cName) return { name: supplierName, _notFoundReason: 'Sheet NCC thiếu cột NCC/TEN_NCC' };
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
      address: procCt_get_(row, H, ['DIA_CHI', 'ĐỊA CHỈ', 'DIA_CHI_NCC']),
      representative: procCt_get_(row, H, ['NGUOI_DAI_DIEN', 'NGƯỜI ĐẠI DIỆN', 'DAI_DIEN_NCC']),
      title: procCt_get_(row, H, ['CHUC_VU_DAI_DIEN_NCC', 'CHUC_VU', 'CHỨC VỤ', 'CHUC_VU_NCC']),
      phone: procCt_get_(row, H, ['SO_DIEN_THOAI', 'SỐ ĐIỆN THOẠI', 'SDT', 'PHONE']),
      email: procCt_get_(row, H, ['EMAIL', 'EMAIL_NCC', 'MAIL']),
      bankName: procCt_get_(row, H, ['NGAN_HANG', 'NGÂN HÀNG', 'BANK']),
      bankAccount: procCt_get_(row, H, ['SO_TAI_KHOAN', 'SỐ TÀI KHOẢN', 'STK', 'TAI_KHOAN']),
      bankBranch: procCt_get_(row, H, ['CHI_NHANH_NGAN_HANG', 'CHI_NHANH_NH', 'CHI NHÁNH NGÂN HÀNG', 'BANK_BRANCH']),
      masterContract: procCt_get_(row, H, ['MASTER_CONTRACT', 'HOP_DONG_KHUNG', 'HỢP ĐỒNG KHUNG']),
      masterContractNo: procCt_get_(row, H, ['MASTER_CONTRACT_NO', 'SO_HOP_DONG_KHUNG', 'CONTRACT_NO']),
      deliveryPerson: procCt_get_(row, H, [
        'NHAN_SU_PT', 'NHÂN SỰ PT', 'NHAN_SU_PHU_TRACH', 'NHÂN SỰ PHỤ TRÁCH',
        'NGUOI_PHU_TRACH', 'NGƯỜI PHỤ TRÁCH', 'NHAN_SU_GIAO_NHAN',
        'NHÂN SỰ PHỤ TRÁCH GIAO NHẬN HÀNG HÓA CỦA NHÀ CUNG CẤP',
        'NHAN_SU_PHU_TRACH_GIAO_NHAN_HANG_HOA_CUA_NHA_CUNG_CAP'
      ]),
      deliveryEmail: procCt_get_(row, H, [
        'EMAIL_PT', 'EMAIL_NS_PT', 'EMAIL_PHU_TRACH', 'EMAIL_GIAO_NHAN',
        'EMAIL NHÂN SỰ PHỤ TRÁCH', 'EMAIL NHAN SU PHU TRACH'
      ]),
      deliveryPhone: procCt_get_(row, H, [
        'DT_NS_PT', 'ĐT_NS_PT', 'SDT_NS_PT', 'SO_DIEN_THOAI_NS_PT',
        'DIEN_THOAI_NS_PT', 'SĐT_NS_PT', 'SDT_PHU_TRACH', 'SO_DIEN_THOAI_PHU_TRACH',
        'DIEN_THOAI_GIAO_NHAN', 'SỐ ĐIỆN THOẠI NHÂN SỰ PHỤ TRÁCH',
        'SO DIEN THOAI NHAN SU PHU TRACH'
      ])
    };
  }
  return { name: supplierName, _notFoundReason: 'Không match NCC: ' + supplierName };
}

function procureCreateContractFromTemplate_vFinal(payload) {
  try {
    payload = payload || {};
    var maDh = String(payload.maDh || '').trim();
    var ncc = String(payload.ncc || '').trim();
    var selectedRows = Array.isArray(payload.selectedRows) ? payload.selectedRows.map(function(r){ return parseInt(r, 10); }).filter(Boolean) : [];

    if (!maDh) return { success: false, message: 'Thiếu mã đơn hàng (maDh)' };
    if (!ncc) return { success: false, message: 'Thiếu tên NCC (ncc)' };

    var TEMPLATE_ID = String(payload.templateId || '1--LS7AfvNJYrLNqw1nY8mhhMsXSs91mvvx5MuN5XKUk').trim();
    if (!TEMPLATE_ID) return { success: false, message: 'Thiếu Google Docs template ID.' };

    var sh = (typeof _sheet === 'function') ? _sheet() : _getSheet_(CONFIG.SHEET_DATA);
    var lines = procCt_buildLinesFromData_vFinal_(sh, maDh, ncc, selectedRows);
    if (!lines.length) {
      return { success: false, message: 'Không tìm thấy dòng hàng phù hợp MA_DH=' + maDh + ', NCC=' + ncc };
    }

    var supplier = procCt_readSupplierFromNccSheet_vFinal_(ncc);
    var totalThanhTien = lines.reduce(function(sum, l){ return sum + Number(l.thanhTien || 0); }, 0);
    var totalTienThue = lines.reduce(function(sum, l){ return sum + Number(l.tienThue || 0); }, 0);
    var totalTongTien = lines.reduce(function(sum, l){ return sum + Number(l.tongTien || 0); }, 0);
    var paymentMeta = procCt_getPaymentMeta_STRICT_WEBAPP_(lines, totalTongTien);
    var today = new Date();
    var tz = (typeof CONFIG !== 'undefined' && CONFIG.DATE_TZ) ? CONFIG.DATE_TZ : 'Asia/Ho_Chi_Minh';
    var ngayNhan = procCt_firstNonEmpty_(lines.map(function(l){ return l.ngayNhan; }));
    var ngayKyHd = procCt_formatContractDate_(
      procCt_firstNonEmpty_(lines.map(function(l) { return l.ngayKyHd; }))
    ) || Utilities.formatDate(today, tz, 'dd/MM/yyyy');

    var templateFile = DriveApp.getFileById(TEMPLATE_ID);

    // Lưu hợp đồng đúng luồng:
    // [Root dữ liệu mua hàng] / MA_DH / PO / Contract
    // Root ưu tiên PUR_BACKEND.DRIVE_FOLDER_ID; nếu để trống sẽ lấy folder chứa file Google Sheet đang chạy.
    var rootFolder = procCt_getContractRootFolder_(sh);
    var orderFolder = procCt_getOrCreateChildFolder_(rootFolder, maDh);
    var poFolder = procCt_getOrCreateChildFolder_(orderFolder, 'PO');
    var contractFolder = procCt_getOrCreateChildFolder_(poFolder, 'Contract');

    var safeNcc = String(ncc || '').replace(/[\\/:*?"<>|#%{}~&]/g, ' ').replace(/\s+/g, ' ').trim();
    var fileDate = Utilities.formatDate(today, tz, 'yyyyMMdd-HHmm');
    var newFileName = 'HD_' + maDh + '_' + safeNcc + '_' + fileDate;
    var newFile = templateFile.makeCopy(newFileName, contractFolder);
    var docId = newFile.getId();
    var doc = DocumentApp.openById(docId);
    var body = doc.getBody();
    var scalarData = {
      MA_DH: maDh,
      MA_DON_HANG: maDh,
      NCC: supplier.name || ncc,
      TEN_NCC: supplier.name || ncc,
      MA_SO_THUE: supplier.taxCode || '',
      MST: supplier.taxCode || '',
      DIA_CHI: supplier.address || '',
      NGUOI_DAI_DIEN: supplier.representative || '',
      DAI_DIEN_NCC: supplier.representative || '',
      CHUC_VU_DAI_DIEN_NCC: supplier.title || '',
      CHUC_VU: supplier.title || '',
      SO_DIEN_THOAI: supplier.phone || '',
      SDT: supplier.phone || '',
      EMAIL: supplier.email || '',
      EMAIL_NCC: supplier.email || '',
      NGAN_HANG: supplier.bankName || '',
      SO_TAI_KHOAN: supplier.bankAccount || '',
      CHI_NHANH_NGAN_HANG: supplier.bankBranch || '',
      CHI_NHANH_NH: supplier.bankBranch || '',
      MASTER_CONTRACT: supplier.masterContract || '',
      NGAY_NHAN: ngayNhan || '',
      NGAY_GIAO_HANG: ngayNhan || '',
      NHAN_SU_PT: supplier.deliveryPerson || '',
      EMAIL_PT: supplier.deliveryEmail || '',
      DT_NS_PT: supplier.deliveryPhone || '',
      SDT_NS_PT: supplier.deliveryPhone || '',
      NHAN_SU_GIAO_NHAN: supplier.deliveryPerson || '',
      EMAIL_GIAO_NHAN: supplier.deliveryEmail || '',
      DIEN_THOAI_GIAO_NHAN: supplier.deliveryPhone || '',
      SO_DONG_HANG: lines.length,
      TOTAL_THANH_TIEN: procCt_moneyVnd_(totalThanhTien),
      TOTAL_TIEN_THUE: procCt_moneyVnd_(totalTienThue),
      TOAL_TIEN_THUE: procCt_moneyVnd_(totalTienThue),
      TOTAL_TONG_TIEN: procCt_moneyVnd_(totalTongTien),
      THANH_TIEN: procCt_moneyVnd_(totalThanhTien),
      TONG_TIEN: procCt_moneyVnd_(totalTongTien),
      TOTAL: procCt_moneyVnd_(totalTongTien) + ' đồng',
      VAT_RATE: procCt_uniqueVatLabel_(lines),
      BANG_CHU_TONG_TIEN: procCt_numToVietnamese_(totalTongTien),
      NGAY_TAO: Utilities.formatDate(today, tz, 'dd/MM/yyyy'),
      NGAY_HOP_DONG: Utilities.formatDate(today, tz, 'dd/MM/yyyy'),
      HINH_THUC_TT: paymentMeta.raw || '',
      DEPOSIT_PERCENT: paymentMeta.isInstallment ? paymentMeta.depositPercent : '',
      BALANCE_PERCENT: paymentMeta.isInstallment ? paymentMeta.balancePercent : '',
      DEPOSIT_AMOUNT: paymentMeta.isInstallment ? procCt_moneyVnd_(paymentMeta.depositAmount) : '',
      BALANCE_AMOUNT: paymentMeta.isInstallment ? procCt_moneyVnd_(paymentMeta.balanceAmount) : '',
      DEPOSIT_AMOUNT_IN_WORDS: paymentMeta.isInstallment ? procCt_numToVietnamese_(paymentMeta.depositAmount) : '',
      BALANCE_AMOUNT_IN_WORDS: paymentMeta.isInstallment ? procCt_numToVietnamese_(paymentMeta.balanceAmount) : '',
      DEPOSIT_DUE_DAYS: paymentMeta.isInstallment ? paymentMeta.depositDueDays : '',
      BALANCE_DUE_DAYS: paymentMeta.isInstallment ? paymentMeta.balanceDueDays : '',
      VENDOR_NO: procCt_firstNonEmpty_(lines.map(function(l){ return l.vendorNo; })),
      MASTER_CONTRACT_NO: supplier.masterContractNo || '',
      TODAY: ngayKyHd,
      NGAY_KY_HD: ngayKyHd,
      NGAY_KY_HOP_DONG: ngayKyHd,
      DAI_DIEN_CTY_KY: (function() {
        // Ưu tiên 1: lấy từ cột DAI_DIEN_CTY_KY trong DATA (nếu đã fill)
        var fromData = procCt_firstNonEmpty_(lines.map(function(l){ return l.daiDienCtyKy; }));
        if (fromData) return fromData;
        // Ưu tiên 2: tự suy từ TEAM
        var team = String(procCt_firstNonEmpty_(lines.map(function(l){ return l.team; })) || '').trim().toUpperCase();
        return (['AOV','FCO','PPT'].indexOf(team) >= 0) ? 'Nguyễn Đắc Bá Nhật' : 'Vũ Chí Công';
      })(),
      CHUC_VU_DAI_DIEN_CTY: (function() {
        // Ưu tiên 1: lấy từ cột CHUC_VU_DAI_DIEN_CTY trong DATA (nếu đã fill)
        var fromData = procCt_firstNonEmpty_(lines.map(function(l){ return l.chucVuDaiDienCty; }));
        if (fromData) return fromData;
        // Ưu tiên 2: tự suy từ TEAM
        var team = String(procCt_firstNonEmpty_(lines.map(function(l){ return l.team; })) || '').trim().toUpperCase();
        return (['AOV','FCO','PPT'].indexOf(team) >= 0) ? 'Giám đốc vận hành game' : 'Tổng giám đốc';
      })()
    };

    var filledExistingTable = procCt_fillExistingItemTable_(body, lines);
    procCt_applyPaymentSection_STRICT_WEBAPP_(body, paymentMeta);
    Object.keys(scalarData).forEach(function(k) { procCt_replaceBodyPlaceholder_(body, k, scalarData[k]); });

    if (!filledExistingTable) {
      var insertedTable = procCt_insertItemTable_(body, lines);
      if (!insertedTable) {
        var textTable = lines.map(function(l, idx) {
          return [idx + 1, l.tenHang || '', l.dvt || '', procCt_moneyVnd_(l.sl), procCt_moneyVnd_(l.donGia), procCt_pct_(l.vatPct), procCt_moneyVnd_(l.tongTien)].join(' | ');
        }).join('\n');
        ['ITEM_TABLE', 'BANG_HANG_HOA', 'CHI_TIET_HANG_HOA', 'BANG_CHI_TIET_HANG_HOA'].forEach(function(ph){ procCt_replaceBodyPlaceholder_(body, ph, textTable); });
      }
    }

    var insertedImages = procCt_insertProductImagesAfterDesignClause_(body, lines);

    doc.saveAndClose();
    var docUrl = 'https://docs.google.com/document/d/' + docId + '/edit';

    var headers = _headers_(sh);
    var H = procCt_headerMap_(headers);
    var colHd = procCt_col_(H, ['DRAFT_HOP_DONG', 'DRAFT HOP DONG', 'DRAFT_HĐ', 'DRAFT_HD', 'DRAFT HỢP ĐỒNG']);
    if (!colHd) {
      colHd = sh.getLastColumn() + 1;
      sh.getRange(1, colHd).setValue('DRAFT_HOP_DONG');
    }
    lines.forEach(function(l) { sh.getRange(l.rowIndex, colHd).setValue(docUrl); });
    try { if (typeof clearTrackingCache_ === 'function') clearTrackingCache_(maDh); } catch (_) {}

    return {
      success: true,
      message: 'Đã tạo hợp đồng cho ' + ncc + ' từ ' + lines.length + ' dòng hàng đã chọn' + (insertedImages ? ', đã chèn ' + insertedImages + ' hình ảnh sản phẩm.' : '.'),
      docId: docId,
      docUrl: docUrl,
      updatedRows: lines.length,
      updatedColumn: 'DRAFT_HOP_DONG',
      draftDocUrl: docUrl,
      imageCount: insertedImages,
      supplierFound: !!supplier.rowIndex,
      filledExistingTable: filledExistingTable,
      ngayNhan: ngayNhan || '',
      supplierDeliveryContact: {
        person: supplier.deliveryPerson || '',
        email: supplier.deliveryEmail || '',
        phone: supplier.deliveryPhone || ''
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
/************************************************************
 * FINAL FIX PAYMENT SECTION - MANUAL CONTRACT
 ************************************************************/

function procCt_parsePaymentPercent_(raw) {
  var s = String(raw == null ? '' : raw).trim();

  // Trống = thanh toán 100%
  if (!s) return 100;

  s = s.replace(/\s+/g, '').replace('%', '').replace(',', '.');

  var m = s.match(/\d+(?:\.\d+)?/);
  if (!m) return 100;

  var n = Number(m[0]);
  if (!isFinite(n) || n <= 0) return 100;

  if (n > 0 && n <= 1) n = n * 100;
  if (n >= 100) return 100;

  return Math.round(n * 100) / 100;
}

function procCt_getPaymentMeta_(lines, totalTongTien) {
  var raw = '';
  var depositDueDays = '';
  var balanceDueDays = '';

  (lines || []).some(function(l) {
    var v = String(l.hinhThucTt || '').trim();
    if (!raw && v) raw = v;
    if (!depositDueDays && l.depositDueDays) depositDueDays = l.depositDueDays;
    if (!balanceDueDays && l.balanceDueDays) balanceDueDays = l.balanceDueDays;
    return !!raw && !!depositDueDays && !!balanceDueDays;
  });

  var depositPct = procCt_parsePaymentPercent_(raw);

  // CHỈ 1-99 mới là từng đợt. Trống / 100 / 100% đều là 100%.
  var isInstallment = depositPct > 0 && depositPct < 100;

  return {
    raw: raw,
    isInstallment: isInstallment,
    depositPercent: isInstallment ? depositPct : 0,
    balancePercent: isInstallment ? Math.max(0, 100 - depositPct) : 0,
    depositAmount: isInstallment ? Math.round(Number(totalTongTien || 0) * depositPct / 100) : 0,
    balanceAmount: isInstallment ? Math.round(Number(totalTongTien || 0) * (100 - depositPct) / 100) : 0,
    depositDueDays: depositDueDays || 14,
    balanceDueDays: balanceDueDays || 30
  };
}

function procCt_applyPaymentSection_(body, meta) {
  try {
    var idxOne = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*100%/i,
      0
    );

    var idxMulti = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*theo\s*từng\s*đợt/i,
      0
    );

    if (idxOne < 0 || idxMulti < 0) return;

    if (meta && meta.isInstallment) {
      procCt_removeBodyChildrenRange_(body, idxOne, idxMulti);
      return;
    }

    // Giữ 100%, xóa block từng đợt nhưng dừng trước b/c.
    var stopAt = -1;
    var n = body.getNumChildren();

    for (var i = idxMulti + 1; i < n; i++) {
      var s = String(procCt_childText_(body.getChild(i)) || '')
        .trim()
        .replace(/\s+/g, ' ');

      if (
        /^b[\.\)]?\s*H[oó]a\s*đơn/i.test(s) ||
        /^H[oó]a\s*đơn/i.test(s) ||
        /^Đối\s+với\s+h[oó]a\s*đơn/i.test(s)
      ) {
        stopAt = i;
        break;
      }
    }

    if (stopAt < 0) {
      Logger.log('PAYMENT FINAL FIX: không tìm thấy b. Hóa đơn, dừng xóa để tránh mất b/c.');
      return;
    }

    procCt_removeBodyChildrenRange_(body, idxMulti, stopAt);

  } catch (err) {
    Logger.log('procCt_applyPaymentSection_ FINAL FIX skipped: ' + err.message);
  }
}

/************************************************************
 * STRICT WEBAPP CONTRACT PAYMENT FIX v20260514
 * Mục tiêu:
 * - WebApp tạo HĐ thủ công dùng logic riêng, không dùng các hàm tên chung.
 * - HINH_THUC_TT trống / 100 / 100% / 100 % => thanh toán 100%.
 * - Chỉ 1-99% mới là thanh toán từng đợt.
 * - Khi giữ 100%, chỉ xóa cụm "theo từng đợt", dừng trước điều khoản b/c.
 ************************************************************/

function procCt_normPaymentText_STRICT_WEBAPP_(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, ' ');
}

function procCt_parsePaymentPercent_STRICT_WEBAPP_(raw) {
  var s = procCt_normPaymentText_STRICT_WEBAPP_(raw);

  if (!s) return 0; // mặc định TT sau 100%

  if (s.indexOf('truoc 100') >= 0) return 100;
  if (s.indexOf('sau 100') >= 0) return 0;
  if (s.indexOf('truoc 50') >= 0 && s.indexOf('sau 50') >= 0) return 50;
  if (s.indexOf('truoc 30') >= 0 && s.indexOf('sau 70') >= 0) return 30;
  if (s.indexOf('truoc 70') >= 0 && s.indexOf('sau 30') >= 0) return 70;
  if (s.indexOf('tung phan') >= 0 || s.indexOf('tien do') >= 0) return 50;
  if (s === 'khac') return 0;

  s = s.replace(/\s+/g, '').replace(',', '.');
  var m = s.match(/\d+(?:\.\d+)?/);
  if (!m) return 0;

  var n = Number(m[0]);
  if (!isFinite(n) || n <= 0) return 0;
  if (n > 0 && n <= 1) n = n * 100;
  if (n >= 100) return 100;

  return Math.round(n * 100) / 100;
}

function procCt_getPaymentMeta_STRICT_WEBAPP_(lines, totalTongTien) {
  var raw = '';
  var depositDueDays = '';
  var balanceDueDays = '';

  (lines || []).some(function(l) {
    var v = String(l && l.hinhThucTt || '').trim();
    if (!raw && v) raw = v;
    if (!depositDueDays && l && l.depositDueDays) depositDueDays = l.depositDueDays;
    if (!balanceDueDays && l && l.balanceDueDays) balanceDueDays = l.balanceDueDays;
    return !!raw && !!depositDueDays && !!balanceDueDays;
  });

  var norm = procCt_normPaymentText_STRICT_WEBAPP_(raw);
  var depositPct = procCt_parsePaymentPercent_STRICT_WEBAPP_(raw);

  var isProgress =
    norm.indexOf('tung phan') >= 0 ||
    norm.indexOf('tien do') >= 0;

  var isInstallment = isProgress || (depositPct > 0 && depositPct < 100);

  var balancePct = isInstallment ? Math.max(0, 100 - depositPct) : 0;
  var depositAmount = isInstallment ? Math.round(Number(totalTongTien || 0) * depositPct / 100) : 0;
  var balanceAmount = isInstallment ? Math.round(Number(totalTongTien || 0) - depositAmount) : 0;

  return {
    raw: raw,
    parsedPercent: depositPct,
    isInstallment: isInstallment,
    mode: isInstallment ? 'INSTALLMENT' : 'ONE_HUNDRED_PERCENT',
    depositPercent: isInstallment ? depositPct : 0,
    balancePercent: balancePct,
    depositAmount: depositAmount,
    balanceAmount: balanceAmount,
    depositDueDays: depositDueDays || 14,
    balanceDueDays: balanceDueDays || 30
  };
}

function procCt_isPaymentInvoiceMarker_STRICT_WEBAPP_(text) {
  var s = String(text || '').trim().replace(/\s+/g, ' ');
  if (!s) return false;

  // Google Docs có thể tách "b." và "Hóa đơn" thành 2 element khác nhau.
  if (/^b[\.]?\s*$/i.test(s)) return true;
  if (/^b[\.]?\s*H[oó]a\s*đơn/i.test(s)) return true;
  if (/^H[oó]a\s*đơn\b/i.test(s)) return true;
  if (/^Đối\s+với\s+h[oó]a\s*đơn/i.test(s)) return true;
  return false;
}

function procCt_findPaymentStopIndex_STRICT_WEBAPP_(body, idxMulti) {
  var n = body.getNumChildren();
  for (var i = idxMulti + 1; i < n; i++) {
    var txt = procCt_childText_(body.getChild(i));
    if (procCt_isPaymentInvoiceMarker_STRICT_WEBAPP_(txt)) return i;
  }
  return -1;
}

function procCt_applyPaymentSection_STRICT_WEBAPP_(body, meta) {
  try {
    var idxOne = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*100%/i,
      0
    );

    var idxMulti = procCt_findBodyChildIndexByRegex_(
      body,
      /Công\s*Ty\s*thanh\s*toán\s*cho\s*Nhà\s*Cung\s*Cấp\s*theo\s*từng\s*đợt/i,
      0
    );

    Logger.log('PAYMENT STRICT: raw=' + (meta && meta.raw) +
      ', parsed=' + (meta && meta.parsedPercent) +
      ', mode=' + (meta && meta.mode) +
      ', idxOne=' + idxOne + ', idxMulti=' + idxMulti);

    if (idxOne < 0 || idxMulti < 0) return;

    if (meta && meta.isInstallment) {
      // Giữ thanh toán từng đợt, xóa riêng cụm 100%.
      procCt_removeBodyChildrenRange_(body, idxOne, idxMulti);
      return;
    }

    // Giữ thanh toán 100%, chỉ xóa cụm từng đợt và tuyệt đối dừng trước điều khoản b/c.
    var stopAt = procCt_findPaymentStopIndex_STRICT_WEBAPP_(body, idxMulti);

    if (stopAt < 0) {
      // Nếu không xác định được b. Hóa đơn thì không xóa gì để tránh mất b/c.
      Logger.log('PAYMENT STRICT: không tìm thấy mốc b. Hóa đơn, không xóa cụm từng đợt để tránh mất b/c.');
      return;
    }

    procCt_removeBodyChildrenRange_(body, idxMulti, stopAt);
  } catch (err) {
    Logger.log('procCt_applyPaymentSection_STRICT_WEBAPP_ skipped: ' + err.message);
  }
}

/************************************************************
 * Compatibility wrapper cuối file.
 ************************************************************/
function procureCreateContractFromTemplate(payload) {
  return procureCreateContractFromTemplate_vFinal(payload);
}
function procureManualCreateDocUsingAutomationRoute(payload) {
  // Webapp thủ công gọi hàm này — dùng đúng cùng flow với automation.
  // Tự định nghĩa _callCreateDoc_ inline để không phụ thuộc ProcureOS_Automation.gs.
  return procureCreateContractFromTemplate_vFinal(payload || {});
}
function openProductViewer() {
  const html = HtmlService
    .createHtmlOutputFromFile('product-viewer')
    .setWidth(1400).setHeight(880);
  SpreadsheetApp.getUi().showModelessDialog(html, '🛒 Tra cứu hàng hóa');
}