/**
 * ╔══════════════════════════════════════════════════════════════════════╗
 * ║   ProcureOS_AI_Agent.js  —  v1.0                                    ║
 * ║   Full AI Agent với OpenAI Function Calling                          ║
 * ║                                                                      ║
 * ║   THÊM FILE NÀY VÀO GAS PROJECT (file mới, không thay file cũ)      ║
 * ║                                                                      ║
 * ║   SETUP:                                                             ║
 * ║   1. Thêm file này vào Apps Script                                   ║
 * ║   2. Chạy setupOpenAIKey() nếu chưa có key                           ║
 * ║   3. Hàm procureAskAI() trong file này sẽ OVERRIDE hàm cũ           ║
 * ║      trong ProcureOS_Automation.js (GAS dùng hàm định nghĩa sau)    ║
 * ╚══════════════════════════════════════════════════════════════════════╝
 */

// ── Sheet IDs ────────────────────────────────────────────────────────────
var AI_SS_MAIN = '1Nr5JVquC87Lh4IlPnvSJbbGmvPbntG0YlFnh77VZl6o'; // DATA Purchasing
var AI_SS_WH   = '15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc'; // Kho hàng

// ── Shortcut mở sheet ────────────────────────────────────────────────────
function _aiMainSheet_()  { return SpreadsheetApp.openById(AI_SS_MAIN).getSheetByName('DATA'); }
function _aiWhSheet_()    {
  var ss = SpreadsheetApp.openById(AI_SS_WH);
  return ss.getSheets()[0]; // sheet đầu tiên của kho
}

// ════════════════════════════════════════════════════════════════════════
//  ENTRY POINT — gọi từ frontend qua google.script.run.procureAskAI()
// ════════════════════════════════════════════════════════════════════════
function procureAskAI(userMsg, history, sysCtx) {
  try {
    var apiKey = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
    if (!apiKey) {
      return { text: '⚠️ Chưa cấu hình OPENAI_API_KEY trong Script Properties.' };
    }

    var messages = _aioBuildMessages_(sysCtx, history, userMsg);
    var tools    = _aioGetTools_();

    // ── Vòng 1: AI quyết định làm gì ────────────────────────────────────
    var r1 = _aioCallOpenAI_(apiKey, messages, tools);
    if (r1.error) return { text: '❌ Lỗi API: ' + r1.error };

    var choice = r1.choices && r1.choices[0];
    if (!choice) return { text: '❌ Không có phản hồi.' };

    // ── Nếu AI muốn gọi tool ────────────────────────────────────────────
    if (choice.finish_reason === 'tool_calls' && choice.message && choice.message.tool_calls) {
      messages.push(choice.message); // thêm assistant message có tool_calls

      var toolResults = _aioExecuteTools_(choice.message.tool_calls);
      toolResults.forEach(function(tr) { messages.push(tr); });

      // Vòng 2: AI tổng hợp kết quả tool thành câu trả lời cuối
      var r2 = _aioCallOpenAI_(apiKey, messages, null); // không cần tools nữa
      if (r2.error) return { text: '❌ ' + r2.error };
      var finalText = r2.choices && r2.choices[0] && r2.choices[0].message && r2.choices[0].message.content;
      return { text: finalText || '✅ Xong!' };
    }

    // ── Trả lời trực tiếp (không cần tool) ──────────────────────────────
    var text = choice.message && choice.message.content;
    return { text: text || 'Không có phản hồi.' };

  } catch (e) {
    Logger.log('procureAskAI error: ' + e.message + '\n' + e.stack);
    return { text: '❌ Lỗi hệ thống: ' + e.message };
  }
}

// ════════════════════════════════════════════════════════════════════════
//  BUILD MESSAGES
// ════════════════════════════════════════════════════════════════════════
function _aioBuildMessages_(sysCtx, history, userMsg) {
  var systemPrompt = sysCtx || _aioFallbackSystem_();
  var messages = [{ role: 'system', content: systemPrompt }];

  if (history && history.length) {
    history.forEach(function(h) {
      if (h && h.role && h.content) {
        messages.push({ role: h.role, content: String(h.content) });
      }
    });
  }

  var lastMsg = messages[messages.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== userMsg) {
    messages.push({ role: 'user', content: userMsg });
  }

  return messages;
}

function _aioFallbackSystem_() {
  return 'Bạn là ProcureOS AI, trợ lý mua hàng thông minh của Garena Việt Nam. '
    + 'Luôn trả lời tiếng Việt, ngắn gọn, thân thiện, dùng emoji. '
    + 'Bạn có thể: tìm kiếm đơn hàng, tạo đơn mới, cập nhật trạng thái, '
    + 'tra cứu NCC, xem kho hàng, tạo báo cáo. '
    + 'Nếu cần thực hiện hành động, hãy dùng tools. '
    + 'Hỏi lại nếu thông tin chưa đủ để thực hiện (đặc biệt khi tạo đơn).';
}

// ════════════════════════════════════════════════════════════════════════
//  CALL OPENAI API
// ════════════════════════════════════════════════════════════════════════
function _aioCallOpenAI_(apiKey, messages, tools) {
  try {
    var payload = {
      model: 'gpt-4o-mini',
      max_tokens: 2000,
      temperature: 0.3,
      messages: messages
    };
    if (tools && tools.length) {
      payload.tools = tools;
      payload.tool_choice = 'auto';
    }

    var resp = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    var code = resp.getResponseCode();
    var body = JSON.parse(resp.getContentText());

    if (code !== 200) {
      return { error: (body.error && body.error.message) || 'HTTP ' + code };
    }
    return body;

  } catch (e) {
    return { error: e.message };
  }
}

// ════════════════════════════════════════════════════════════════════════
//  EXECUTE TOOLS — nhận tool_calls từ AI, chạy từng tool, trả kết quả
// ════════════════════════════════════════════════════════════════════════
function _aioExecuteTools_(toolCalls) {
  var results = [];
  toolCalls.forEach(function(tc) {
    var fnName = tc['function'] && tc['function'].name;
    var args   = {};
    try { args = JSON.parse(tc['function'].arguments || '{}'); } catch(_) {}

    var result;
    try {
      switch (fnName) {
        case 'search_orders':       result = _toolSearchOrders_(args);     break;
        case 'get_order_detail':    result = _toolGetOrderDetail_(args);   break;
        case 'create_order':        result = _toolCreateOrder_(args);      break;
        case 'update_order_status': result = _toolUpdateStatus_(args);     break;
        case 'get_supplier_info':   result = _toolGetSupplier_(args);      break;
        case 'generate_report':     result = _toolGenerateReport_(args);   break;
        case 'get_warehouse_status':result = _toolGetWarehouse_(args);     break;
        default:                    result = { error: 'Tool không tồn tại: ' + fnName };
      }
    } catch (e) {
      result = { error: fnName + ' lỗi: ' + e.message };
    }

    results.push({
      role: 'tool',
      tool_call_id: tc.id,
      content: JSON.stringify(result)
    });
  });
  return results;
}

// ════════════════════════════════════════════════════════════════════════
//  TOOL DEFINITIONS — định nghĩa tools cho OpenAI
// ════════════════════════════════════════════════════════════════════════
function _aioGetTools_() {
  return [
    {
      type: 'function',
      function: {
        name: 'search_orders',
        description: 'Tìm kiếm đơn hàng trong hệ thống theo tên hàng, NCC, team, trạng thái, khoảng ngày, khoảng giá. Dùng khi cần tìm đơn cụ thể hoặc lọc danh sách.',
        parameters: {
          type: 'object',
          properties: {
            keyword:     { type: 'string',  description: 'Từ khóa: tên hàng, tên dự án, mã đơn' },
            ncc:         { type: 'string',  description: 'Tên nhà cung cấp (một phần cũng được)' },
            team:        { type: 'string',  description: 'Tên team' },
            status:      { type: 'string',  description: 'Trạng thái tiến trình' },
            date_from:   { type: 'string',  description: 'Từ ngày tạo (DD/MM/YYYY)' },
            date_to:     { type: 'string',  description: 'Đến ngày tạo (DD/MM/YYYY)' },
            price_min:   { type: 'number',  description: 'Tổng tiền tối thiểu (VND)' },
            price_max:   { type: 'number',  description: 'Tổng tiền tối đa (VND)' },
            overdue_only:{ type: 'boolean', description: 'Chỉ lấy đơn quá hạn' }
          }
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_order_detail',
        description: 'Lấy chi tiết đầy đủ một đơn hàng: tất cả mặt hàng, NCC, giá, trạng thái từng dòng.',
        parameters: {
          type: 'object',
          properties: {
            order_id: { type: 'string', description: 'Mã đơn hàng' }
          },
          required: ['order_id']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'create_order',
        description: 'Tạo đơn hàng mới vào hệ thống. Chỉ gọi khi user đã cung cấp đủ: tên đơn, team, danh sách hàng. Nếu thiếu thông tin quan trọng hãy hỏi lại trước.',
        parameters: {
          type: 'object',
          properties: {
            ten_du_an:     { type: 'string', description: 'Tên dự án / đơn hàng' },
            team:          { type: 'string', description: 'Team yêu cầu' },
            email_yc:      { type: 'string', description: 'Email người yêu cầu (để trống nếu không có)' },
            diem_nhan:     { type: 'string', description: 'Địa điểm nhận hàng' },
            ngay_nhan:     { type: 'string', description: 'Ngày cần nhận hàng (DD/MM/YYYY)' },
            hang_muc:      { type: 'string', description: 'Hạng mục chi tiêu' },
            items: {
              type: 'array',
              description: 'Danh sách mặt hàng',
              items: {
                type: 'object',
                properties: {
                  ten_hang:  { type: 'string', description: 'Tên mặt hàng' },
                  so_luong:  { type: 'number', description: 'Số lượng' },
                  dvt:       { type: 'string', description: 'Đơn vị tính' },
                  don_gia:   { type: 'number', description: 'Đơn giá (VND, 0 nếu chưa có)' },
                  ncc:       { type: 'string', description: 'NCC đề xuất' },
                  ghi_chu:   { type: 'string', description: 'Ghi chú' }
                },
                required: ['ten_hang', 'so_luong']
              }
            }
          },
          required: ['ten_du_an', 'team', 'items']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'update_order_status',
        description: 'Cập nhật trạng thái tiến trình của một dòng hàng hóa trong đơn. Cần biết rowIndex (lấy từ get_order_detail hoặc search_orders).',
        parameters: {
          type: 'object',
          properties: {
            order_id:   { type: 'string', description: 'Mã đơn hàng (để ghi log)' },
            row_index:  { type: 'number', description: 'Số dòng trong sheet (rowIndex)' },
            tien_trinh: { type: 'string', description: 'Trạng thái mới (Mới / Đang xử lý / Đã đặt hàng / Đang giao hàng / Đã nhận hàng / Hoàn thành)' }
          },
          required: ['row_index', 'tien_trinh']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_supplier_info',
        description: 'Lấy thông tin chi tiết một NCC: tổng đơn, chi tiêu, công nợ còn lại, danh sách đơn đang chạy.',
        parameters: {
          type: 'object',
          properties: {
            supplier_name: { type: 'string', description: 'Tên nhà cung cấp (một phần cũng được)' }
          },
          required: ['supplier_name']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'generate_report',
        description: 'Tạo báo cáo tổng hợp chi tiêu, công nợ hoặc tình trạng đơn hàng.',
        parameters: {
          type: 'object',
          properties: {
            report_type: {
              type: 'string',
              enum: ['by_team', 'by_supplier', 'by_month', 'by_category', 'overdue_summary', 'payment_summary'],
              description: 'Loại báo cáo: by_team=theo team, by_supplier=theo NCC, by_month=theo tháng, by_category=theo hạng mục, overdue_summary=tổng hợp quá hạn, payment_summary=tổng hợp công nợ thanh toán'
            },
            period:  { type: 'string', description: 'Kỳ báo cáo: "tháng 5", "Q2", "2024", "2024-05"...' },
            team:    { type: 'string', description: 'Lọc theo team cụ thể' }
          },
          required: ['report_type']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_warehouse_status',
        description: 'Kiểm tra tình trạng kho hàng: hàng chờ nhập, đã nhập, tình trạng theo NCC hoặc team.',
        parameters: {
          type: 'object',
          properties: {
            filter: {
              type: 'string',
              enum: ['pending', 'received', 'all'],
              description: 'pending=chờ nhập kho, received=đã nhập, all=tất cả'
            },
            team: { type: 'string', description: 'Lọc theo team' },
            ncc:  { type: 'string', description: 'Lọc theo NCC' }
          }
        }
      }
    }
  ];
}

// ════════════════════════════════════════════════════════════════════════
//  TOOL IMPLEMENTATIONS
// ════════════════════════════════════════════════════════════════════════

// ── 1. TÌM KIẾM ĐƠN HÀNG ───────────────────────────────────────────────
function _toolSearchOrders_(args) {
  var sh = _aiMainSheet_();
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var H = {}; headers.forEach(function(h, i){ H[String(h||'').toUpperCase()] = i; });

  var data = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
  var kw   = _aioNorm_(args.keyword  || '');
  var ncc  = _aioNorm_(args.ncc      || '');
  var team = _aioNorm_(args.team     || '');
  var sta  = _aioNorm_(args.status   || '');

  var results = [];
  data.forEach(function(row, ri) {
    var maDh     = String(row[H['MA_DH']] || row[H['MÃ ĐƠN HÀNG']] || '').trim();
    if (!maDh) return;
    var tenHang  = _aioNorm_(String(row[H['TEN_HANG']] || ''));
    var tenDuAn  = _aioNorm_(String(row[H['TEN_DU_AN']] || ''));
    var nccVal   = _aioNorm_(String(row[H['NCC']] || ''));
    var teamVal  = _aioNorm_(String(row[H['TEAM']] || ''));
    var staVal   = _aioNorm_(String(row[H['TIEN_TRINH']] || ''));
    var ngayYc   = row[H['NGAY_YC']] || row[H['NGÀY YC']] || '';
    var tongTien = Number(row[H['TONG_TIEN']] || row[H['TỔNG TIỀN']] || 0);

    // Filter
    if (kw  && !tenHang.includes(kw) && !tenDuAn.includes(kw) && !_aioNorm_(maDh).includes(kw)) return;
    if (ncc  && !nccVal.includes(ncc))  return;
    if (team && !teamVal.includes(team)) return;
    if (sta  && !staVal.includes(sta))  return;

    if (args.price_min && tongTien < args.price_min) return;
    if (args.price_max && tongTien > args.price_max) return;

    if (args.date_from || args.date_to) {
      var d = _aioParseDate_(ngayYc);
      if (d) {
        if (args.date_from && d < _aioParseDate_(args.date_from)) return;
        if (args.date_to   && d > _aioParseDate_(args.date_to))   return;
      }
    }

    if (args.overdue_only) {
      var ngayNhan = row[H['NGAY_NHAN']] || '';
      var hd = _aioParseDate_(ngayNhan);
      if (!hd || hd >= new Date()) return;
      if (/hoàn thành|completed|đã nhận/i.test(staVal)) return;
    }

    results.push({
      rowIndex:   ri + 2,
      maDh:       maDh,
      tenDuAn:    String(row[H['TEN_DU_AN']] || ''),
      tenHang:    String(row[H['TEN_HANG']] || ''),
      team:       String(row[H['TEAM']] || ''),
      ncc:        String(row[H['NCC']] || ''),
      tienTrinh:  String(row[H['TIEN_TRINH']] || ''),
      tongTien:   tongTien,
      ngayNhan:   String(row[H['NGAY_NHAN']] || ''),
      ngayYc:     ngayYc instanceof Date ? Utilities.formatDate(ngayYc, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') : String(ngayYc)
    });
  });

  return { count: results.length, orders: results.slice(0, 50) }; // tối đa 50 kết quả
}

// ── 2. CHI TIẾT ĐƠN HÀNG ───────────────────────────────────────────────
function _toolGetOrderDetail_(args) {
  var orderId = String(args.order_id || '').trim().toUpperCase();
  if (!orderId) return { error: 'Thiếu mã đơn hàng' };

  var sh = _aiMainSheet_();
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var H = {}; headers.forEach(function(h, i){ H[String(h||'').toUpperCase()] = i; });

  var data = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
  var lines = [];

  data.forEach(function(row, ri) {
    var maDh = String(row[H['MA_DH']] || '').trim().toUpperCase();
    if (maDh !== orderId) return;
    lines.push({
      rowIndex:  ri + 2,
      tenHang:   String(row[H['TEN_HANG']] || ''),
      soLuong:   Number(row[H['SO_LUONG']] || 0),
      dvt:       String(row[H['DVT']] || ''),
      donGia:    Number(row[H['DON_GIA']] || 0),
      tongTien:  Number(row[H['TONG_TIEN']] || 0),
      ncc:       String(row[H['NCC']] || ''),
      tienTrinh: String(row[H['TIEN_TRINH']] || ''),
      ngayNhan:  String(row[H['NGAY_NHAN']] || ''),
      nhapKho:   String(row[H['NHAP_KHO']] || ''),
      ghiChu:    String(row[H['GHI_CHU']] || ''),
      team:      String(row[H['TEAM']] || ''),
      tenDuAn:   String(row[H['TEN_DU_AN']] || '')
    });
  });

  if (!lines.length) return { error: 'Không tìm thấy đơn: ' + orderId };

  var total = lines.reduce(function(s, l){ return s + l.tongTien; }, 0);
  return { orderId: orderId, lineCount: lines.length, totalAmount: total, lines: lines };
}

// ── 3. TẠO ĐƠN HÀNG ────────────────────────────────────────────────────
function _toolCreateOrder_(args) {
  if (!args.ten_du_an) return { error: 'Thiếu tên dự án' };
  if (!args.team)      return { error: 'Thiếu team' };
  if (!args.items || !args.items.length) return { error: 'Thiếu danh sách mặt hàng' };

  var header = {
    TEN_DU_AN:  args.ten_du_an,
    TEAM:       args.team,
    EMAIL:      args.email_yc || '',
    TEN:        args.email_yc ? args.email_yc.split('@')[0] : '',
    DIEM_NHAN:  args.diem_nhan || 'HCM Office',
    NGAY_NHAN:  args.ngay_nhan || '',
    HANG_MUC:   args.hang_muc || '',
    TIEN_TRINH: 'Mới'
  };

  var lines = args.items.map(function(item) {
    var sl = Number(item.so_luong || 0);
    var dg = Number(item.don_gia  || 0);
    var tt = sl * dg;
    return {
      TEN_HANG:  item.ten_hang || '',
      SO_LUONG:  sl,
      DVT:       item.dvt     || 'cái',
      DON_GIA:   dg,
      VAT:       0,
      TONG_TIEN: tt,
      NCC:       item.ncc     || '',
      GHI_CHU:   item.ghi_chu || ''
    };
  });

  // Gọi hàm createOrder() đã có sẵn trong MainMerged.js
  var result = createOrder(header, lines);

  if (result && result.success) {
    return {
      success: true,
      message: 'Tạo đơn thành công',
      orderId: (result.data && result.data.MA_DH) || result.maDh || '(xem sheet)',
      lineCount: lines.length
    };
  }
  return { success: false, error: (result && result.message) || 'Tạo đơn thất bại' };
}

// ── 4. CẬP NHẬT TRẠNG THÁI ─────────────────────────────────────────────
function _toolUpdateStatus_(args) {
  var rowIndex  = parseInt(args.row_index, 10);
  var tienTrinh = String(args.tien_trinh || '').trim();

  if (!rowIndex || rowIndex <= 1) return { error: 'rowIndex không hợp lệ' };
  if (!tienTrinh) return { error: 'Thiếu trạng thái mới' };

  // Gọi hàm sẵn có trong MainMerged.js
  var result = procureUpdateLineProgress({ rowIndex: rowIndex, tienTrinh: tienTrinh });

  return result && result.success
    ? { success: true, message: 'Cập nhật dòng ' + rowIndex + ' → ' + tienTrinh }
    : { success: false, error: (result && result.message) || 'Cập nhật thất bại' };
}

// ── 5. THÔNG TIN NHÀ CUNG CẤP ──────────────────────────────────────────
function _toolGetSupplier_(args) {
  var keyword = _aioNorm_(args.supplier_name || '');
  if (!keyword) return { error: 'Thiếu tên NCC' };

  var sh = _aiMainSheet_();
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var H = {}; headers.forEach(function(h, i){ H[String(h||'').toUpperCase()] = i; });

  var data = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();

  var matched    = {};  // key = tên NCC thật
  var totalSpend = 0;

  data.forEach(function(row, ri) {
    var ncc = String(row[H['NCC']] || '').trim();
    if (!ncc || !_aioNorm_(ncc).includes(keyword)) return;

    var maDh     = String(row[H['MA_DH']] || '');
    var tongTien = Number(row[H['TONG_TIEN']] || 0);
    var tienTrinh= String(row[H['TIEN_TRINH']] || '');
    var pay1     = Number(row[H['PAY_1']] || row[H['SO_PAYTMENT']] || 0);
    var pay2     = Number(row[H['PAY_2']] || 0);
    var paid     = pay1 + pay2;

    if (!matched[ncc]) {
      matched[ncc] = { name: ncc, orders: new Set(), totalSpend: 0, totalPaid: 0, activeLines: [] };
    }
    matched[ncc].orders.add(maDh);
    matched[ncc].totalSpend += tongTien;
    matched[ncc].totalPaid  += paid;
    if (!/hoàn thành|completed/i.test(tienTrinh)) {
      matched[ncc].activeLines.push({
        rowIndex: ri + 2,
        maDh: maDh,
        tenHang: String(row[H['TEN_HANG']] || ''),
        tongTien: tongTien,
        tienTrinh: tienTrinh
      });
    }
  });

  var suppliers = Object.values(matched).map(function(s) {
    return {
      name:       s.name,
      orderCount: s.orders.size,
      totalSpend: s.totalSpend,
      totalPaid:  s.totalPaid,
      congNo:     s.totalSpend - s.totalPaid,
      activeLines: s.activeLines.slice(0, 10)
    };
  });

  if (!suppliers.length) return { error: 'Không tìm thấy NCC: ' + args.supplier_name };
  return { suppliers: suppliers };
}

// ── 6. BÁO CÁO ─────────────────────────────────────────────────────────
function _toolGenerateReport_(args) {
  var sh = _aiMainSheet_();
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var H = {}; headers.forEach(function(h, i){ H[String(h||'').toUpperCase()] = i; });
  var data = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();

  var type   = args.report_type || 'by_team';
  var period = String(args.period || '');
  var teamF  = _aioNorm_(args.team || '');
  var now    = new Date();

  // Parse period filter
  var periodFilter = null;
  if (period) {
    var mMatch = period.match(/tháng\s*(\d+)/i);
    var yMatch = period.match(/(\d{4})/);
    if (mMatch) periodFilter = { month: parseInt(mMatch[1]) - 1 }; // 0-indexed
    if (yMatch) periodFilter = periodFilter || {};
    if (yMatch) periodFilter.year = parseInt(yMatch[1]);
    if (!periodFilter.year) periodFilter.year = now.getFullYear();
  }

  var totals = {};
  var grandTotal = 0;

  data.forEach(function(row) {
    var maDh     = String(row[H['MA_DH']] || '').trim();
    if (!maDh) return;

    var teamVal  = String(row[H['TEAM']] || '');
    var nccVal   = String(row[H['NCC']] || '');
    var catVal   = String(row[H['LOAI_HH']] || row[H['HANG_MUC']] || '');
    var tongTien = Number(row[H['TONG_TIEN']] || 0);
    var ngayYc   = row[H['NGAY_YC']];
    var tienTrinh= String(row[H['TIEN_TRINH']] || '');
    var pay1     = Number(row[H['PAY_1']] || row[H['SO_PAYTMENT']] || 0);
    var pay2     = Number(row[H['PAY_2']] || 0);

    if (teamF && _aioNorm_(teamVal) !== teamF) return;

    if (periodFilter && ngayYc instanceof Date) {
      if (periodFilter.year  && ngayYc.getFullYear() !== periodFilter.year)  return;
      if (periodFilter.month != null && ngayYc.getMonth() !== periodFilter.month) return;
    }

    var key;
    switch (type) {
      case 'by_team':     key = teamVal || '(Chưa có)'; break;
      case 'by_supplier': key = nccVal  || '(Chưa có)'; break;
      case 'by_month':
        key = ngayYc instanceof Date
          ? ('T' + (ngayYc.getMonth() + 1) + '/' + ngayYc.getFullYear())
          : '(Không rõ ngày)';
        break;
      case 'by_category': key = catVal  || '(Chưa có)'; break;
      case 'overdue_summary':
        var hd = _aioParseDate_(row[H['NGAY_NHAN']]);
        if (!hd || hd >= now || /hoàn thành|completed/i.test(tienTrinh)) return;
        key = teamVal || '(Chưa có)';
        break;
      case 'payment_summary':
        key = nccVal || '(Chưa có)';
        if (!totals[key]) totals[key] = { spend: 0, paid: 0, congNo: 0, count: 0 };
        totals[key].spend  += tongTien;
        totals[key].paid   += pay1 + pay2;
        totals[key].congNo += tongTien - (pay1 + pay2);
        totals[key].count  += 1;
        grandTotal += tongTien;
        return;
      default: key = teamVal;
    }

    if (!totals[key]) totals[key] = { spend: 0, count: 0 };
    totals[key].spend += tongTien;
    totals[key].count += 1;
    grandTotal += tongTien;
  });

  var rows = Object.keys(totals).sort(function(a, b) {
    return (totals[b].spend || 0) - (totals[a].spend || 0);
  }).map(function(k) {
    var v = totals[k];
    return Object.assign({ label: k }, v);
  });

  return {
    report_type: type,
    period:      period || 'Tất cả',
    grandTotal:  grandTotal,
    rowCount:    rows.length,
    rows:        rows.slice(0, 30)
  };
}

// ── 7. TÌNH TRẠNG KHO ──────────────────────────────────────────────────
function _toolGetWarehouse_(args) {
  try {
    var sh = _aiWhSheet_();
    var lastRow = sh.getLastRow();
    if (lastRow < 2) return { message: 'Kho chưa có dữ liệu', items: [] };

    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var H = {}; headers.forEach(function(h, i){ H[String(h||'').toUpperCase()] = i; });
    var data = sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).getValues();

    var filterType = args.filter || 'all';
    var teamF = _aioNorm_(args.team || '');
    var nccF  = _aioNorm_(args.ncc  || '');

    var items = [];
    data.forEach(function(row) {
      var maDh    = String(row[H['MA_DH']] || '').trim();
      if (!maDh) return;

      var nhapKho = String(row[H['NHAP_KHO']] || row[H['TRANG_THAI']] || '').trim();
      var teamVal = String(row[H['TEAM']] || '');
      var nccVal  = String(row[H['NCC']]  || '');
      var tenHang = String(row[H['TEN_HANG']] || '');

      var isPending  = !nhapKho || nhapKho === '' || nhapKho === 'Chờ';
      var isReceived = /đã nhập|nhập kho|received/i.test(nhapKho);

      if (filterType === 'pending'  && !isPending)  return;
      if (filterType === 'received' && !isReceived) return;
      if (teamF && !_aioNorm_(teamVal).includes(teamF)) return;
      if (nccF  && !_aioNorm_(nccVal ).includes(nccF))  return;

      items.push({
        maDh:    maDh,
        tenHang: tenHang,
        team:    teamVal,
        ncc:     nccVal,
        nhapKho: nhapKho || 'Chờ nhập',
        rowIndex: items.length + 2
      });
    });

    var pending  = items.filter(function(x){ return !x.nhapKho || x.nhapKho === 'Chờ nhập'; }).length;
    var received = items.length - pending;

    return {
      totalItems: items.length,
      pendingCount:  pending,
      receivedCount: received,
      items: items.slice(0, 40)
    };
  } catch (e) {
    return { error: 'Lỗi đọc kho: ' + e.message };
  }
}

// ════════════════════════════════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════════════════════════════════
function _aioNorm_(s) {
  return String(s || '').toLowerCase()
    .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g,'a')
    .replace(/[èéẹẻẽêềếệểễ]/g,'e')
    .replace(/[ìíịỉĩ]/g,'i')
    .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g,'o')
    .replace(/[ùúụủũưừứựửữ]/g,'u')
    .replace(/[ỳýỵỷỹ]/g,'y')
    .replace(/đ/g,'d')
    .trim();
}

function _aioParseDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  var s = String(v).trim();
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return new Date(+m[3], +m[2]-1, +m[1]);
  var d = new Date(s);
  return isNaN(d) ? null : d;
}

// ════════════════════════════════════════════════════════════════════════
//  SETUP KEY (chạy 1 lần)
// ════════════════════════════════════════════════════════════════════════
function setupOpenAIKey() {
  PropertiesService.getScriptProperties().setProperty('OPENAI_API_KEY', 'PASTE_YOUR_KEY_HERE');
  Logger.log('✅ OPENAI_API_KEY đã lưu.');
}