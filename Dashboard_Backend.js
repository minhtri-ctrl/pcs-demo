/************************************************************
 * DASHBOARD_BACKEND.GS — Trang thống kê ProcureOS
 * ----------------------------------------------------------
 * Cung cấp dữ liệu tổng hợp cho Dashboard.html.
 * Tái sử dụng procureListRequests({}) (đọc sheet DATA 1 lần,
 * đã gom nhóm theo MA_DH) — KHÔNG đọc sheet trực tiếp,
 * bám theo pattern của procureGetDashboardStats().
 *
 * Quy ước: hàm client gọi qua google.script.run,
 * luôn trả { success, data, message }.
 ************************************************************/

/**
 * procureDashboardData — dữ liệu tổng hợp cho trang Dashboard.
 * @param {Object} [query] Bộ lọc chuyển thẳng vào procureListRequests (team, ...).
 * @return {{success:boolean, data?:Object, message?:string}}
 */
function procureDashboardData(query) {
  try {
    var req = procureListRequests(query || {});
    if (!req || req.success === false) {
      return { success: false, message: (req && req.message) || 'Không đọc được dữ liệu' };
    }
    var records = (req.data && req.data.records) || [];

    // ── KPI tổng quan ──
    var kpi = {
      totalOrders: records.length,
      totalSpend: 0,
      totalItems: 0,
      active: 0,
      overdue: 0,
      received: 0,
      completed: 0,
      suppliers: 0
    };

    // ── Các map gom nhóm ──
    var byTeam = {};      // team -> {orders, spend}
    var byStatus = {};    // tiến trình (raw) -> {orders, spend}
    var byHangMuc = {};   // hạng mục -> {orders, spend}
    var byMonth = {};     // YYYY-MM -> {orders, spend}
    var bySupplier = {};  // NCC -> {orders, spend}
    var supplierSeen = {};

    records.forEach(function (r) {
      var spend = Number(r.amount || 0);
      kpi.totalSpend += spend;
      kpi.totalItems += Number(r.itemCount || 0);

      if (['in_progress', 'quoted', 'waiting_user'].indexOf(r.status) >= 0) kpi.active++;
      if (r.overdue) kpi.overdue++;
      if (r.status === 'received') kpi.received++;
      if (r.status === 'completed') kpi.completed++;

      // Theo TEAM
      var team = String(r.team || '').trim() || '(Không có team)';
      _bump_(byTeam, team, spend);

      // Theo TIẾN TRÌNH (giữ nhãn tiếng Việt gốc)
      var st = String(r.statusRaw || '').trim() || '(Chưa có trạng thái)';
      _bump_(byStatus, st, spend);

      // Theo HẠNG MỤC
      var hm = String(r.hangMuc || '').trim() || '(Chưa phân loại)';
      _bump_(byHangMuc, hm, spend);

      // Theo THÁNG (từ ngày yêu cầu — createdAt dạng dd/MM/yyyy)
      var ym = _monthKeyFromDDMMYYYY_(r.createdAt) || _monthKeyFromDDMMYYYY_(r.neededBy);
      if (ym) _bump_(byMonth, ym, spend);

      // Theo NHÀ CUNG CẤP (một đơn có thể có nhiều NCC)
      (r.suppliers || []).forEach(function (ncc) {
        var name = String(ncc || '').trim();
        if (!name) return;
        _bump_(bySupplier, name, 0); // spend theo NCC lấy từ line-level bên dưới
        supplierSeen[name] = true;
      });

      // spend chính xác theo từng NCC lấy ở cấp dòng (line)
      (r.lines || []).forEach(function (ln) {
        var name = String(ln.ncc || '').trim();
        if (!name) return;
        _bump_(bySupplier, name, Number(ln.tongTien || 0));
        supplierSeen[name] = true;
      });
    });

    kpi.suppliers = Object.keys(supplierSeen).length;

    // ── Sắp xếp tháng theo thứ tự thời gian tăng dần ──
    var monthSeries = Object.keys(byMonth).sort().map(function (k) {
      return { key: k, label: _monthLabel_(k), orders: byMonth[k].orders, spend: byMonth[k].spend };
    });

    return {
      success: true,
      data: {
        generatedAt: Utilities.formatDate(new Date(), CONFIG.DATE_TZ || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'),
        kpi: kpi,
        byTeam:    _toSortedArray_(byTeam),
        byStatus:  _toSortedArray_(byStatus),
        byHangMuc: _toSortedArray_(byHangMuc),
        byMonth:   monthSeries,
        topSuppliers: _toSortedArray_(bySupplier).slice(0, 10)
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/* ================= HELPERS RIÊNG (suffix _) ================= */

/** Cộng dồn orders + spend vào map[key]. */
function _bump_(map, key, spend) {
  if (!map[key]) map[key] = { name: key, orders: 0, spend: 0 };
  map[key].orders += 1;
  map[key].spend += Number(spend || 0);
}

/** Chuyển map gom nhóm → mảng, sắp xếp giảm dần theo spend. */
function _toSortedArray_(map) {
  return Object.keys(map)
    .map(function (k) { return map[k]; })
    .sort(function (a, b) { return (b.spend || 0) - (a.spend || 0); });
}

/** Lấy key "YYYY-MM" từ chuỗi ngày dd/MM/yyyy (createdAt/neededBy đã format sẵn). */
function _monthKeyFromDDMMYYYY_(s) {
  if (!s) return '';
  var m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return '';
  var mm = ('0' + m[2]).slice(-2);
  return m[3] + '-' + mm;
}

/** "2026-06" → "06/2026" cho nhãn biểu đồ. */
function _monthLabel_(key) {
  var p = String(key).split('-');
  return p.length === 2 ? (p[1] + '/' + p[0]) : key;
}
