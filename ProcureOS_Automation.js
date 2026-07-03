/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║           ProcureOS_Automation.gs  —  v2.0                      ║
 * ║  Tự động hóa: tạo DDH/HĐ + báo cáo nhắc nhở hàng ngày          ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  CÀI ĐẶT (chỉ làm 1 lần):                                       ║
 * ║   1. Thêm file này vào Apps Script project                       ║
 * ║   2. Chạy hàm  setupProcureOSAutomation()  để đăng ký trigger    ║
 * ║   3. Hệ thống tự chạy mỗi ngày — không cần bấm gì nữa           ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  CẤU TRÚC FILE (để tự chỉnh):                                    ║
 * ║   [A] AUTO_CFG       — tất cả tham số cấu hình, chỉnh tại đây   ║
 * ║   [B] SETUP          — đăng ký / xóa trigger (chạy 1 lần)       ║
 * ║   [C] MAIN           — hàm chính, trigger gọi hàm này            ║
 * ║   [D] AUTO-CREATE    — logic tạo DDH/HĐ tự động                  ║
 * ║   [E] REPORT         — thu thập dữ liệu nhắc nhở                 ║
 * ║   [F] EMAIL          — tạo và gửi email HTML                     ║
 * ║   [G] TEST           — chạy thủ công để kiểm tra                 ║
 * ║   [H] HELPERS        — hàm tiện ích nội bộ                       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

// ════════════════════════════════════════════════════════════════════
// [A] CẤU HÌNH — CHỈNH TẠI ĐÂY
//     Mọi thay đổi về logic đều bắt đầu từ block này.
// ════════════════════════════════════════════════════════════════════
const AUTO_CFG = {

  // ── Trigger ────────────────────────────────────────────────────
  // Các khung giờ chạy mỗi ngày (0–23, có thể đặt 1 hoặc nhiều giờ).
  // Sau khi đổi: chạy lại setupProcureOSAutomation() để cập nhật.
  TRIGGER_HOURS : [8,13],   // ← đổi tại đây, VD: [9] hoặc [9, 13] hoặc [8, 12, 17]
  TRIGGER_MINUTE : 5,    // ← thêm key này cho phút
  TZ            : 'Asia/Ho_Chi_Minh',

  // ── Điều kiện tạo DDH/HĐ tự động ──────────────────────────────
  // Chỉ tạo khi tổng giá trị nhóm (MA_DH + NCC) ≥ ngưỡng này (VND)
  MIN_VALUE_AUTO_DOC : 20000000,

  // Chỉ tạo khi cột VENDOR_NO có dữ liệu (số PO từ hệ thống ERP)
  // true  = bắt buộc có VENDOR_NO mới tạo
  // false = bỏ qua điều kiện này
  REQUIRE_VENDOR_NO : true,

  // Trạng thái TIEN_TRINH cho phép tạo tài liệu
  // Thêm/bớt tên trạng thái tại đây để kiểm soát khi nào tạo
  AUTO_DOC_STATUSES : [
    'Chờ xử lý',
    'Đang xử lý',
    'Đang làm mẫu',
    'Đã báo giá',
    'Đã đặt hàng',
    'Đã nhận hàng',
  ],

  // Trạng thái "đã xong" — KHÔNG tạo tài liệu, KHÔNG gửi cảnh báo
  // Thêm biến thể viết hoa/thường nếu dữ liệu không nhất quán
  DONE_STATUSES : [
    'Đã thanh toán',
    'da thanh toan',
    'Hoàn tất',
    'hoan tat',
    'Hoàn thành',
    'hoan thanh',
    'Completed',
    'completed',
  ],

  // ── Logic chọn template ────────────────────────────────────────
  // Template DDH (Đơn Đặt Hàng) — khi có Master Contract hợp lệ
  DDH_TEMPLATE_ID : '1yuQ8eqPrlF1DUzJvcycriD3Pemo0P6-JVVR9WEXuVOo',
  // Template HĐ (Hợp Đồng)     — khi không có Master Contract
  HD_TEMPLATE_ID  : '1--LS7AfvNJYrLNqw1nY8mhhMsXSs91mvvx5MuN5XKUk',

  // Giá trị MASTER_CONTRACT được coi là "không có" → dùng template HĐ
  // Thêm các chuỗi placeholder khác nếu cần
  INVALID_MASTER_CONTRACT : [
    '',
    'Chọn Normal sourcing',
    'Normal sourcing',
    'N/A',
    'n/a',
  ],

  // ── Email báo cáo ──────────────────────────────────────────────
  REPORT_TO : 'minhtri@garena.vn',
  REPORT_CC : 'tuyenchinh.vo@garena.vn',

  // Nhắc nhận hàng: [3, 1, 0] = nhắc khi còn 3 ngày, 1 ngày, đúng ngày
  REMIND_DELIVERY_DAYS : [3, 1, 0],
  // Nhắc thanh toán: [7, 3, 0] = nhắc khi còn 7 ngày, 3 ngày, đúng hạn
  REMIND_PAYMENT_DAYS  : [7, 3, 0],

  // Hạn thanh toán mặc định = ngày nhận + X ngày
  // (nếu hệ thống đã có cột riêng cho hạn TT, điều chỉnh hàm _getPaymentDue_ bên dưới)
  PAYMENT_DAYS : 30,
};

// ════════════════════════════════════════════════════════════════════
// [B] SETUP — ĐĂNG KÝ TRIGGER
//     Chạy hàm này 1 lần từ editor để bật automation.
//     Chạy lại sau mỗi lần đổi TRIGGER_HOUR.
// ════════════════════════════════════════════════════════════════════
/**
 * Đăng ký time-driven trigger chạy runDailyAutomation() hàng ngày.
 * Cách dùng: Editor → chọn hàm này → nhấn Chạy.
 *
 * Để DỪNG automation: chạy removeProcureOSAutomation() bên dưới.
 * Để ĐỔI GIỜ: sửa TRIGGER_HOURS trong AUTO_CFG → chạy lại hàm này.
 */
function setupProcureOSAutomation() {
  // Xóa tất cả trigger cũ của runDailyAutomation trước khi tạo lại
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'runDailyAutomation') {
      ScriptApp.deleteTrigger(t);
    }
  });

  // Tạo 1 trigger cho mỗi giờ trong TRIGGER_HOURS
  var hours = AUTO_CFG.TRIGGER_HOURS;
  hours.forEach(function(hour) {
    ScriptApp.newTrigger('runDailyAutomation')
      .timeBased()
      .everyDays(1)
      .atHour(hour)
      .nearMinute(AUTO_CFG.TRIGGER_MINUTE || 0)   // ← thêm dòng này
      .inTimezone(AUTO_CFG.TZ)
      .create();
  });

  var msg = '✅ Đã đăng ký ' + hours.length + ' trigger: chạy lúc '
    + hours.map(function(h){ return h + ':00'; }).join(' và ') + ' mỗi ngày.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch(_) {}
}

/**
 * Dừng hoàn toàn automation (xóa trigger).
 * Dùng khi muốn tắt hệ thống tạm thời.
 */
function removeProcureOSAutomation() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'runDailyAutomation') {
      ScriptApp.deleteTrigger(t);
      removed++;
    }
  });
  var msg = removed > 0
    ? '🛑 Đã xóa ' + removed + ' trigger. Automation đã dừng.'
    : 'Không tìm thấy trigger nào để xóa.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch(_) {}
}

// ════════════════════════════════════════════════════════════════════
// [C] MAIN — HÀM CHÍNH
//     Trigger gọi hàm này mỗi ngày. Điều phối toàn bộ luồng.
//     Thứ tự: Tạo tài liệu → Thu thập dữ liệu → Gửi email
// ════════════════════════════════════════════════════════════════════
function runDailyAutomation() {
  try {
    Logger.log('▶ runDailyAutomation bắt đầu: ' + new Date());

    // Bước 1: Tự động tạo DDH/HĐ cho đơn đủ điều kiện
    var createdDocs = autoCreateDocuments_();
    Logger.log('  → Tạo tài liệu: ' + createdDocs.length + ' file');

    // Bước 2: Thu thập dữ liệu nhắc nhở (giao hàng + thanh toán)
    var reportData = buildReportData_();
    reportData.createdDocs = createdDocs;
    Logger.log('  → Quá hạn nhận: ' + reportData.overdueDelivery.length +
               ', Sắp nhận: '     + reportData.upcomingDelivery.length +
               ', Quá hạn TT: '   + reportData.overduePayment.length +
               ', Sắp TT: '       + reportData.upcomingPayment.length);

    // Bước 3: Gửi email tổng hợp
    sendDailyReport_(reportData);
    Logger.log('✅ runDailyAutomation hoàn thành.');

  } catch (err) {
    Logger.log('❌ runDailyAutomation lỗi: ' + err.message + '\n' + err.stack);
    try {
      MailApp.sendEmail({
        to     : AUTO_CFG.REPORT_TO,
        subject: '[ProcureOS] ❌ Lỗi automation ' + _todayStr_(),
        body   : 'Lỗi:\n' + err.message + '\n\nStack:\n' + err.stack
      });
    } catch(_) {}
  }
}

// ════════════════════════════════════════════════════════════════════
// [D] AUTO-CREATE — TỰ ĐỘNG TẠO DDH / HĐ
//
//  Điều kiện tạo (tất cả phải thỏa):
//   ✓ TONG_TIEN của nhóm (MA_DH + NCC) ≥ MIN_VALUE_AUTO_DOC
//   ✓ VENDOR_NO có dữ liệu (nếu REQUIRE_VENDOR_NO = true)
//   ✓ TIEN_TRINH thuộc AUTO_DOC_STATUSES (không phải DONE_STATUSES)
//   ✓ DRAFT_HOP_DONG chưa có link (tránh tạo trùng)
//
//  Chọn template:
//   • MASTER_CONTRACT hợp lệ → DDH_TEMPLATE_ID
//   • MASTER_CONTRACT trống / "Chọn Normal sourcing" → HD_TEMPLATE_ID
// ════════════════════════════════════════════════════════════════════
function autoCreateDocuments_() {
  var sh      = _sheet();
  var headers = _headers_(sh);
  var H       = _headerMap_(headers);
  var lr      = sh.getLastRow();
  if (lr < 2) return [];

  var cols = sh.getLastColumn();
  var vals = sh.getRange(2, 1, lr - 1, cols).getValues();

  // ── Nhóm các dòng theo MA_DH + NCC ──
  var groups = {};
  vals.forEach(function(row, i) {
    var maDh       = _get_(row, H, 'MA_DH');
    var ncc        = _get_(row, H, 'NCC');
    var tienTrinh  = _get_(row, H, 'TIEN_TRINH');
    var tongTien   = Number(_get_(row, H, 'TONG_TIEN') || 0);
    var draftHd    = _get_(row, H, 'DRAFT_HOP_DONG');
    var masterCt   = _get_(row, H, 'MASTER_CONTRACT');
    var vendorNo   = _get_(row, H, 'VENDOR_NO');

    if (!maDh || !ncc) return;

    var key = maDh + '|||' + ncc;
    if (!groups[key]) {
      groups[key] = {
        maDh          : maDh,
        ncc           : ncc,
        tienTrinh     : tienTrinh,
        total         : 0,
        draftHd       : '',
        masterContract: '',
        vendorNo      : '',
        rowIndices    : []
      };
    }

    groups[key].total += tongTien;
    groups[key].rowIndices.push(i + 2);
    if (!groups[key].draftHd     && draftHd)   groups[key].draftHd      = draftHd;
    if (!groups[key].masterContract && masterCt) groups[key].masterContract = masterCt;
    if (!groups[key].vendorNo    && vendorNo)   groups[key].vendorNo     = vendorNo;

    // Ưu tiên trạng thái phù hợp nhất (Đã đặt hàng > Đang xử lý...)
    if (AUTO_CFG.AUTO_DOC_STATUSES.indexOf(tienTrinh) >= 0) {
      groups[key].tienTrinh = tienTrinh;
    }
  });

  var created = [];

  Object.values(groups).forEach(function(g) {

    // ── Kiểm tra từng điều kiện ──

    // 1. Trạng thái "đã xong" → bỏ qua hoàn toàn
    if (_isDone_(g.tienTrinh)) {
      Logger.log('  Skip (done) ' + g.maDh + ' / ' + g.ncc + ' | ' + g.tienTrinh);
      return;
    }

    // 2. Trạng thái không thuộc danh sách cho phép
    if (AUTO_CFG.AUTO_DOC_STATUSES.indexOf(g.tienTrinh) < 0) {
      Logger.log('  Skip (status) ' + g.maDh + ' / ' + g.ncc + ' | ' + g.tienTrinh);
      return;
    }

    // 3. Tổng tiền dưới ngưỡng
    if (g.total < AUTO_CFG.MIN_VALUE_AUTO_DOC) {
      Logger.log('  Skip (value) ' + g.maDh + ' | ' + g.total);
      return;
    }

    // 4. Chưa có VENDOR_NO (nếu bắt buộc)
    if (AUTO_CFG.REQUIRE_VENDOR_NO && !g.vendorNo) {
      Logger.log('  Skip (no vendor_no) ' + g.maDh + ' / ' + g.ncc);
      return;
    }

    // 5. Đã có file → không tạo trùng
    if (g.draftHd && /^https?:\/\//i.test(g.draftHd)) {
      Logger.log('  Skip (has doc) ' + g.maDh + ' / ' + g.ncc);
      return;
    }

    // ── Chọn loại tài liệu ──
    // DDH: khi MASTER_CONTRACT có giá trị hợp lệ (không rỗng, không phải placeholder)
    var masterCtTrim = String(g.masterContract || '').trim();
    var isValidMaster = masterCtTrim !== '' &&
      AUTO_CFG.INVALID_MASTER_CONTRACT.indexOf(masterCtTrim) < 0;

    var docType    = isValidMaster ? 'ddh' : 'hd';
    var templateId = docType === 'ddh' ? AUTO_CFG.DDH_TEMPLATE_ID : AUTO_CFG.HD_TEMPLATE_ID;
    var docLabel   = docType === 'ddh' ? 'Đơn Đặt Hàng' : 'Hợp Đồng';

    Logger.log('  Tạo ' + docLabel + ': ' + g.maDh + ' / ' + g.ncc +
               ' | VendorNo=' + g.vendorNo + ' | Master=' + masterCtTrim);

    try {
      var result = _callCreateDoc_({
        maDh        : g.maDh,
        ncc         : g.ncc,
        selectedRows: g.rowIndices,
        templateId  : templateId
      });

      if (result && result.success) {
        created.push({
          maDh    : g.maDh,
          ncc     : g.ncc,
          docType : docType,
          docLabel: docLabel,
          url     : result.docUrl || result.draftDocUrl || '',
          total   : g.total,
          lines   : g.rowIndices.length
        });
        Logger.log('  ✅ Đã tạo: ' + (result.docUrl || result.draftDocUrl));
      } else {
        Logger.log('  ⚠️ Thất bại: ' + (result && result.message));
      }
    } catch (err) {
      Logger.log('  ❌ Lỗi: ' + err.message);
    }
  });

  return created;
}

// ════════════════════════════════════════════════════════════════════
// [E] REPORT — THU THẬP DỮ LIỆU NHẮC NHỞ
//
//  Quét DATA sheet, phân loại mỗi đơn vào 4 nhóm:
//   • overdueDelivery  — quá ngày nhận hàng, chưa nhận
//   • upcomingDelivery — sắp đến ngày nhận (≤ max REMIND_DELIVERY_DAYS)
//   • overduePayment   — quá hạn thanh toán
//   • upcomingPayment  — sắp đến hạn TT (≤ max REMIND_PAYMENT_DAYS)
//
//  Đơn thuộc DONE_STATUSES bị bỏ qua hoàn toàn.
// ════════════════════════════════════════════════════════════════════
function buildReportData_() {
  var sh      = _sheet();
  var headers = _headers_(sh);
  var H       = _headerMap_(headers);
  var lr      = sh.getLastRow();
  var today   = _today_();

  var report = {
    date             : _todayStr_(),
    overdueDelivery  : [],
    upcomingDelivery : [],
    overduePayment   : [],
    upcomingPayment  : [],
    createdDocs      : [],
    stats            : { totalOrders: 0, totalValue: 0, pendingOrders: 0 }
  };

  if (lr < 2) return report;

  var vals = sh.getRange(2, 1, lr - 1, sh.getLastColumn()).getValues();

  // Nhóm theo MA_DH
  var orderMap = {};
  vals.forEach(function(row) {
    var maDh     = _get_(row, H, 'MA_DH');
    var tienTrinh = _get_(row, H, 'TIEN_TRINH');
    var tongTien  = Number(_get_(row, H, 'TONG_TIEN') || 0);
    var ngayNhan  = _parseDate_(_get_(row, H, 'NGAY_NHAN'));
    var tenDuAn   = _get_(row, H, 'TEN_DU_AN');
    var team      = _get_(row, H, 'TEAM');
    var email     = _get_(row, H, 'EMAIL');
    var ten       = _get_(row, H, 'TEN');
    var ncc       = _get_(row, H, 'NCC');
    var tenHang   = _get_(row, H, 'TEN_HANG');

    if (!maDh) return;

    if (!orderMap[maDh]) {
      orderMap[maDh] = {
        maDh, tienTrinh, total: 0, ngayNhan,
        tenDuAn, team, email, ten, ncc, items: []
      };
    }

    orderMap[maDh].total += tongTien;
    if (ngayNhan && !orderMap[maDh].ngayNhan) orderMap[maDh].ngayNhan = ngayNhan;
    if (tienTrinh) orderMap[maDh].tienTrinh = tienTrinh;
    if (ncc || tenHang) orderMap[maDh].items.push({ ncc, hang: tenHang, tien: tongTien });
  });

  var maxRemindDelivery = Math.max.apply(null, AUTO_CFG.REMIND_DELIVERY_DAYS);
  var maxRemindPayment  = Math.max.apply(null, AUTO_CFG.REMIND_PAYMENT_DAYS);

  Object.values(orderMap).forEach(function(o) {
    report.stats.totalOrders++;
    report.stats.totalValue += o.total;

    // Bỏ qua đơn đã hoàn tất
    if (_isDone_(o.tienTrinh)) return;

    report.stats.pendingOrders++;
    if (!o.ngayNhan) return;

    var hanTT          = _getPaymentDue_(o.ngayNhan);
    var daysToDelivery = _daysDiff_(today, o.ngayNhan);
    var daysToPayment  = _daysDiff_(today, hanTT);
    var row            = _buildRow_(o, hanTT);

    // ── Nhắc nhận hàng ──
    if (o.tienTrinh !== 'Đã nhận hàng') {
      if (daysToDelivery < 0) {
        report.overdueDelivery.push(Object.assign({}, row, { days: daysToDelivery }));
      } else if (daysToDelivery <= maxRemindDelivery) {
        report.upcomingDelivery.push(Object.assign({}, row, { days: daysToDelivery }));
      }
    }

    // ── Nhắc thanh toán ──
    if (daysToPayment < 0) {
      report.overduePayment.push(Object.assign({}, row, { days: daysToPayment }));
    } else if (daysToPayment <= maxRemindPayment) {
      report.upcomingPayment.push(Object.assign({}, row, { days: daysToPayment }));
    }
  });

  // Sắp xếp: quá hạn nhiều nhất lên trước
  [report.overdueDelivery, report.overduePayment].forEach(function(arr) {
    arr.sort(function(a, b) { return a.days - b.days; });
  });
  [report.upcomingDelivery, report.upcomingPayment].forEach(function(arr) {
    arr.sort(function(a, b) { return a.days - b.days; });
  });

  return report;
}

function _buildRow_(o, hanTT) {
  var nccList = o.items
    .map(function(x){ return x.ncc; })
    .filter(function(v, i, a){ return v && a.indexOf(v) === i; })
    .join(', ') || '—';
  return {
    maDh    : o.maDh,
    tenDuAn : o.tenDuAn || '—',
    team    : o.team    || '—',
    ten     : o.ten     || '—',
    email   : o.email   || '',
    ncc     : nccList,
    total   : o.total,
    status  : o.tienTrinh || '—',
    ngayNhan: _formatDate_(o.ngayNhan),
    hanTT   : _formatDate_(hanTT)
  };
}

// Hạn thanh toán = ngày nhận + PAYMENT_DAYS
// ✏️ Muốn đọc từ cột riêng: sửa hàm này để đọc từ sheet
function _getPaymentDue_(ngayNhan) {
  return new Date(ngayNhan.getTime() + AUTO_CFG.PAYMENT_DAYS * 86400000);
}

// ════════════════════════════════════════════════════════════════════
// [F] EMAIL — TẠO VÀ GỬI EMAIL BÁO CÁO
// ════════════════════════════════════════════════════════════════════
function sendDailyReport_(data) {
  var urgents = data.overdueDelivery.length + data.overduePayment.length;
  var subject = urgents > 0
    ? '[ProcureOS] ⚠️ ' + urgents + ' đơn cần xử lý gấp — ' + data.date
    : '[ProcureOS] Báo cáo mua hàng — ' + data.date;

  MailApp.sendEmail({
    to      : AUTO_CFG.REPORT_TO,
    cc      : AUTO_CFG.REPORT_CC,
    subject : subject,
    htmlBody: _buildEmailHtml_(data)
  });

  Logger.log('📧 Email gửi tới ' + AUTO_CFG.REPORT_TO + ' | ' + subject);
}

function _buildEmailHtml_(data) {
  var fmt  = function(n){ return Number(n || 0).toLocaleString('vi-VN') + ' đ'; };
  var pBg  = function(d){ return d < 0 ? '#fef2f2' : d <= 1 ? '#fff7ed' : d <= 3 ? '#fffbeb' : '#f0fdf4'; };
  var badge = function(d, u) {
    if (d < 0)  return '<span style="background:#fee2e2;color:#dc2626;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">Quá ' + Math.abs(d) + ' ' + u + '</span>';
    if (d === 0) return '<span style="background:#fff7ed;color:#ea580c;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">Hôm nay</span>';
    return '<span style="background:#fef9c3;color:#b45309;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">Còn ' + d + ' ' + u + '</span>';
  };

  function tRows(rows, df) {
    if (!rows.length) return '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:16px;font-style:italic">Không có mục nào</td></tr>';
    return rows.map(function(r) {
      return '<tr style="background:' + pBg(r.days) + ';border-bottom:1px solid #e2e8f0">' +
        '<td style="padding:8px 10px;font-weight:700;font-family:monospace;color:#1d4ed8;white-space:nowrap">' + r.maDh + '</td>' +
        '<td style="padding:8px 10px">' + r.tenDuAn + '</td>' +
        '<td style="padding:8px 10px;color:#64748b">' + r.team + '</td>' +
        '<td style="padding:8px 10px">' + r.ncc + '</td>' +
        '<td style="padding:8px 10px;text-align:right;font-weight:600">' + fmt(r.total) + '</td>' +
        '<td style="padding:8px 10px;text-align:center;white-space:nowrap">' + (df === 'delivery' ? r.ngayNhan : r.hanTT) + '</td>' +
        '<td style="padding:8px 10px;text-align:center">' + badge(r.days, 'ngày') + '</td>' +
      '</tr>';
    }).join('');
  }

  function sec(title, color, icon, rows, df) {
    return '<div style="margin-bottom:24px">' +
      '<h2 style="margin:0 0 10px;font-size:14px;color:' + color + '">' +
        icon + ' ' + title + ' <span style="background:' + color + ';color:#fff;border-radius:20px;padding:1px 10px;font-size:12px;margin-left:6px">' + rows.length + '</span></h2>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px">' +
      '<thead><tr style="background:#f8fafc;font-size:11.5px">' +
        '<th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #e2e8f0">Mã ĐH</th>' +
        '<th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #e2e8f0">Dự án</th>' +
        '<th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #e2e8f0">Team</th>' +
        '<th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #e2e8f0">NCC</th>' +
        '<th style="padding:7px 10px;text-align:right;color:#64748b;border-bottom:2px solid #e2e8f0">Giá trị</th>' +
        '<th style="padding:7px 10px;text-align:center;color:#64748b;border-bottom:2px solid #e2e8f0">' + (df === 'delivery' ? 'Ngày nhận' : 'Hạn TT') + '</th>' +
        '<th style="padding:7px 10px;text-align:center;color:#64748b;border-bottom:2px solid #e2e8f0">Tình trạng</th>' +
      '</tr></thead><tbody>' + tRows(rows, df) + '</tbody></table></div></div>';
  }

  // Phần tài liệu tự động
  var autoSec = '';
  if (data.createdDocs && data.createdDocs.length) {
    autoSec = '<div style="margin-bottom:24px">' +
      '<h2 style="margin:0 0 10px;font-size:14px;color:#16a34a">🤖 Tài liệu tự động tạo hôm nay <span style="background:#16a34a;color:#fff;border-radius:20px;padding:1px 10px;font-size:12px;margin-left:6px">' + data.createdDocs.length + '</span></h2>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px">' +
      '<thead><tr style="background:#f0fdf4"><th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #bbf7d0">Mã ĐH</th>' +
      '<th style="padding:7px 10px;text-align:left;color:#64748b;border-bottom:2px solid #bbf7d0">NCC</th>' +
      '<th style="padding:7px 10px;color:#64748b;border-bottom:2px solid #bbf7d0">Loại</th>' +
      '<th style="padding:7px 10px;text-align:right;color:#64748b;border-bottom:2px solid #bbf7d0">Giá trị</th>' +
      '<th style="padding:7px 10px;color:#64748b;border-bottom:2px solid #bbf7d0">File</th></tr></thead><tbody>' +
      data.createdDocs.map(function(d) {
        return '<tr style="border-bottom:1px solid #e2e8f0">' +
          '<td style="padding:7px 10px;font-weight:700;font-family:monospace;color:#1d4ed8">' + d.maDh + '</td>' +
          '<td style="padding:7px 10px">' + d.ncc + '</td>' +
          '<td style="padding:7px 10px">' + d.docLabel + '</td>' +
          '<td style="padding:7px 10px;text-align:right">' + fmt(d.total) + '</td>' +
          '<td style="padding:7px 10px"><a href="' + d.url + '" style="color:#2563eb">Mở file ↗</a></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  var urgents  = data.overdueDelivery.length + data.overduePayment.length;
  var webApp   = (typeof CONFIG !== 'undefined' && CONFIG.WEBAPP_BASE_URL) ? CONFIG.WEBAPP_BASE_URL : '#';
  var cardStyle = 'display:inline-block;min-width:120px;padding:12px 16px;border-radius:10px;text-align:center;margin:5px';

  return '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="font-family:Inter,Arial,sans-serif;background:#f8fafc;margin:0;padding:0">' +
    '<div style="max-width:860px;margin:0 auto;padding:20px 14px">' +

    // Header
    '<div style="background:#1e293b;border-radius:12px;padding:20px 24px;margin-bottom:20px;color:#fff">' +
      '<div style="font-size:10px;opacity:.6;margin-bottom:3px;letter-spacing:1px">GARENA PURCHASING</div>' +
      '<h1 style="margin:0 0 3px;font-size:18px">📊 Báo cáo mua hàng ngày</h1>' +
      '<div style="opacity:.7;font-size:12px">' + data.date + ' — Tự động gửi lúc ' + (AUTO_CFG.TRIGGER_HOURS||[AUTO_CFG.TRIGGER_HOUR]).join('h, ') + 'h</div>' +
      (urgents > 0
        ? '<div style="background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.4);border-radius:8px;padding:7px 12px;margin-top:12px;font-size:12.5px">⚠️ Có <strong>' + urgents + ' đơn</strong> cần xử lý gấp hôm nay</div>'
        : '<div style="background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.3);border-radius:8px;padding:7px 12px;margin-top:12px;font-size:12.5px">✅ Không có đơn nào quá hạn hôm nay</div>') +
    '</div>' +

    // Stats
    '<div style="background:#fff;border-radius:10px;padding:16px 20px;margin-bottom:16px;border:1px solid #e2e8f0">' +
      '<div style="font-size:11px;color:#94a3b8;font-weight:600;margin-bottom:10px;text-transform:uppercase">Tổng quan</div>' +
      '<div>' +
        '<div style="' + cardStyle + ';background:' + (urgents > 0 ? '#fef2f2' : '#f0fdf4') + ';border:1px solid ' + (urgents > 0 ? '#fecaca' : '#bbf7d0') + '">' +
          '<div style="font-size:24px;font-weight:800;color:' + (urgents > 0 ? '#dc2626' : '#16a34a') + '">' + urgents + '</div>' +
          '<div style="font-size:10px;color:#64748b">Cần xử lý gấp</div></div>' +
        '<div style="' + cardStyle + ';background:#f0f9ff;border:1px solid #bae6fd">' +
          '<div style="font-size:24px;font-weight:800;color:#0284c7">' + data.stats.pendingOrders + '</div>' +
          '<div style="font-size:10px;color:#64748b">Đang xử lý</div></div>' +
        '<div style="' + cardStyle + ';background:#f8fafc;border:1px solid #e2e8f0">' +
          '<div style="font-size:24px;font-weight:800;color:#334155">' + data.stats.totalOrders + '</div>' +
          '<div style="font-size:10px;color:#64748b">Tổng đơn</div></div>' +
        (data.createdDocs && data.createdDocs.length
          ? '<div style="' + cardStyle + ';background:#f0fdf4;border:1px solid #bbf7d0">' +
              '<div style="font-size:24px;font-weight:800;color:#16a34a">' + data.createdDocs.length + '</div>' +
              '<div style="font-size:10px;color:#64748b">File tự tạo hôm nay</div></div>' : '') +
      '</div>' +
    '</div>' +

    // Content
    '<div style="background:#fff;border-radius:10px;padding:20px 24px;border:1px solid #e2e8f0">' +
      autoSec +
      sec('Quá hạn nhận hàng — Liên hệ NCC ngay',   '#dc2626', '🚨', data.overdueDelivery,  'delivery') +
      sec('Sắp đến ngày nhận (≤' + Math.max.apply(null,AUTO_CFG.REMIND_DELIVERY_DAYS) + ' ngày)', '#ea580c', '📦', data.upcomingDelivery, 'delivery') +
      sec('Quá hạn thanh toán — Xử lý ngay',         '#7c3aed', '💸', data.overduePayment,   'payment') +
      sec('Sắp đến hạn thanh toán (≤' + Math.max.apply(null,AUTO_CFG.REMIND_PAYMENT_DAYS) + ' ngày)', '#2563eb', '💳', data.upcomingPayment,  'payment') +
    '</div>' +

    '<div style="text-align:center;padding:14px;color:#94a3b8;font-size:10.5px">' +
      'ProcureOS Auto · <a href="' + webApp + '" style="color:#94a3b8">Mở webapp</a>' +
    '</div>' +
    '</div></body></html>';
}

// ════════════════════════════════════════════════════════════════════
// [G] TEST — CHẠY THỦ CÔNG ĐỂ KIỂM TRA
//     Chạy trực tiếp từ editor, không cần đợi trigger.
// ════════════════════════════════════════════════════════════════════

/** Gửi email báo cáo ngay (không tạo tài liệu) */
function TEST_sendReportNow() {
  var data = buildReportData_();
  data.createdDocs = [];
  sendDailyReport_(data);
  Logger.log('✅ Email test đã gửi tới ' + AUTO_CFG.REPORT_TO);
}

/** Chạy toàn bộ automation ngay (bao gồm cả tạo tài liệu) */
function TEST_runNow() {
  runDailyAutomation();
}

/**
 * Kiểm tra đơn nào đủ / không đủ điều kiện (không tạo thật).
 * Xem kết quả trong "Nhật ký thực thi".
 */
function TEST_checkEligibleOrders() {
  var sh      = _sheet();
  var headers = _headers_(sh);
  var H       = _headerMap_(headers);
  var lr      = sh.getLastRow();
  if (lr < 2) { Logger.log('Sheet trống'); return; }

  var vals   = sh.getRange(2, 1, lr - 1, sh.getLastColumn()).getValues();
  var groups = {};

  vals.forEach(function(row, i) {
    var maDh      = _get_(row, H, 'MA_DH');
    var ncc       = _get_(row, H, 'NCC');
    var tienTrinh = _get_(row, H, 'TIEN_TRINH');
    var tongTien  = Number(_get_(row, H, 'TONG_TIEN') || 0);
    var draftHd   = _get_(row, H, 'DRAFT_HOP_DONG');
    var masterCt  = _get_(row, H, 'MASTER_CONTRACT');
    var vendorNo  = _get_(row, H, 'VENDOR_NO');
    if (!maDh || !ncc) return;
    var key = maDh + '|||' + ncc;
    if (!groups[key]) groups[key] = { maDh, ncc, tienTrinh, total: 0, draftHd:'', masterContract:'', vendorNo:'', rows:0 };
    groups[key].total += tongTien;
    groups[key].rows++;
    if (!groups[key].draftHd && draftHd) groups[key].draftHd = draftHd;
    if (!groups[key].masterContract && masterCt) groups[key].masterContract = masterCt;
    if (!groups[key].vendorNo && vendorNo) groups[key].vendorNo = vendorNo;
    if (AUTO_CFG.AUTO_DOC_STATUSES.indexOf(tienTrinh) >= 0) groups[key].tienTrinh = tienTrinh;
  });

  Logger.log('════ KIỂM TRA ĐIỀU KIỆN TẠO TÀI LIỆU ════');
  var ok = 0, skip = 0;
  Object.values(groups).forEach(function(g) {
    var reasons = [];
    if (_isDone_(g.tienTrinh))                                   reasons.push('Trạng thái đã xong: ' + g.tienTrinh);
    if (AUTO_CFG.AUTO_DOC_STATUSES.indexOf(g.tienTrinh) < 0 && !_isDone_(g.tienTrinh)) reasons.push('TT không hợp lệ: ' + g.tienTrinh);
    if (g.total < AUTO_CFG.MIN_VALUE_AUTO_DOC)                   reasons.push('Giá trị thấp: ' + g.total);
    if (AUTO_CFG.REQUIRE_VENDOR_NO && !g.vendorNo)               reasons.push('Thiếu VENDOR_NO');
    if (g.draftHd && /^https?:\/\//.test(g.draftHd))             reasons.push('Đã có file');

    if (reasons.length === 0) {
      var mc = String(g.masterContract || '').trim();
      var docType = (mc && AUTO_CFG.INVALID_MASTER_CONTRACT.indexOf(mc) < 0) ? 'DDH' : 'HĐ';
      Logger.log('✅ [' + docType + '] ' + g.maDh + ' / ' + g.ncc + ' | ' + g.total.toLocaleString('vi-VN') + 'đ | VN=' + g.vendorNo);
      ok++;
    } else {
      Logger.log('⏭️  ' + g.maDh + ' / ' + g.ncc + ' → ' + reasons.join('; '));
      skip++;
    }
  });
  Logger.log('Kết quả: ' + ok + ' đủ điều kiện, ' + skip + ' bỏ qua');
}

// ════════════════════════════════════════════════════════════════════
// [H] HELPERS — HÀM TIỆN ÍCH NỘI BỘ
// ════════════════════════════════════════════════════════════════════

/** Kiểm tra trạng thái có thuộc nhóm "đã xong" không (không phân biệt hoa/thường) */
function _isDone_(tienTrinh) {
  var s = String(tienTrinh || '').trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
  var doneNorm = AUTO_CFG.DONE_STATUSES.map(function(d) {
    return String(d).trim().toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
  });
  return doneNorm.indexOf(s) >= 0;
}

/** Wrapper gọi hàm tạo tài liệu — tự tìm tên đúng trong api_bridge */
function _callCreateDoc_(payload) {
  if (typeof procureCreateContractFromTemplate === 'function') {
    return procureCreateContractFromTemplate(payload);
  }
  if (typeof procureCreateContractFromTemplate_vFinal === 'function') {
    return procureCreateContractFromTemplate_vFinal(payload);
  }
  throw new Error(
    'Không tìm thấy hàm procureCreateContractFromTemplate trong Procureos_api_bridge.gs.'
  );
}

function _sheet() {
  var name = (typeof CONFIG !== 'undefined' && CONFIG.SHEET_DATA) ? CONFIG.SHEET_DATA : 'DATA';
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('Không tìm thấy sheet: ' + name);
  return sh;
}

function _headers_(sh) {
  var lc = sh.getLastColumn();
  return lc > 0 ? sh.getRange(1, 1, 1, lc).getValues()[0].map(function(h){ return String(h || '').trim(); }) : [];
}

function _headerMap_(headers) {
  var H = {};
  headers.forEach(function(h, i) { H[h.toUpperCase()] = i; });
  return H;
}

function _get_(row, H, key) {
  var aliases = {
    'MA_DH'          : ['MA_DH','MÃ ĐƠN HÀNG'],
    'NCC'            : ['NCC','NHÀ CUNG CẤP'],
    'TIEN_TRINH'     : ['TIEN_TRINH','TIẾN TRÌNH','TRANG_THAI','TRẠNG THÁI'],
    'TONG_TIEN'      : ['TONG_TIEN','TỔNG TIỀN'],
    'NGAY_NHAN'      : ['NGAY_NHAN','NGÀY NHẬN','NGAY_GIAO_HANG','NGÀY GIAO HÀNG'],
    'TEN_DU_AN'      : ['TEN_DU_AN','TÊN DỰ ÁN'],
    'TEAM'           : ['TEAM'],
    'EMAIL'          : ['EMAIL'],
    'TEN'            : ['TEN','TÊN'],
    'TEN_HANG'       : ['TEN_HANG','TÊN HÀNG'],
    'DRAFT_HOP_DONG' : ['DRAFT_HOP_DONG','DRAFT_HĐ','DRAFT HOP DONG'],
    'MASTER_CONTRACT': ['MASTER_CONTRACT'],
    'VENDOR_NO'      : ['VENDOR_NO','SO_VENDOR','VENDOR'],
  };
  var keys = aliases[key] || [key];
  for (var i = 0; i < keys.length; i++) {
    var idx = H[keys[i].toUpperCase()];
    if (idx !== undefined) return String(row[idx] || '').trim();
  }
  return '';
}

function _today_() {
  var d = new Date(); d.setHours(0,0,0,0); return d;
}
function _todayStr_() {
  return Utilities.formatDate(new Date(), AUTO_CFG.TZ, 'dd/MM/yyyy');
}
function _parseDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  var s = String(v).trim();
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (m) return new Date(+m[3], +m[2]-1, +m[1]);
  var d = new Date(s);
  return isNaN(d) ? null : d;
}
function _formatDate_(d) {
  if (!d || isNaN(d)) return '—';
  return Utilities.formatDate(d, AUTO_CFG.TZ, 'dd/MM/yyyy');
}
function _daysDiff_(today, target) {
  if (!target) return 9999;
  var t = new Date(target); t.setHours(0,0,0,0);
  return Math.round((t - today) / 86400000);
}
