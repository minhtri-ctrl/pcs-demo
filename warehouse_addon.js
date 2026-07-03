/**
 * ══════════════════════════════════════════════════════════════════
 *  WAREHOUSE ADDON v2 — Server-side đầy đủ cho ProcureOS
 *  Thêm vào Apps Script project (file mới: warehouse_addon_v2.gs)
 *
 *  Sheet KHO ID : 15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc
 *  Sheet DATA ID: 1G2GX_2AoCO-QeZU2VldGKFRyDV4FsRQsNCPQXex8zjA
 *
 *  Hàm public (gọi từ client):
 *    whGetInventoryData()   → tải XNT/PNK/PXK/HT/SKU
 *    whGetSkuList(type)     → danh sách SKU cho form PNK/PXK
 *    whGetStockOf(mhh, kho) → tồn kho của 1 mã
 *    whPostVoucher(payload) → ghi PNK/PXK → XNT → HANG_TON
 *    whRebuildAll()         → rebuild XNT + HANG_TON từ PNK/PXK
 * ══════════════════════════════════════════════════════════════════
 */

// ── CONFIG ──────────────────────────────────────────────────────
var WH_SS_ID   = '15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc';
var DATA_SS_ID = '1G2GX_2AoCO-QeZU2VldGKFRyDV4FsRQsNCPQXex8zjA';
var WH_TZ      = 'Asia/Bangkok';

var WH_SHEETS = {
  SKU: 'HANG_NHAP',
  PNK: 'PNK',
  PXK: 'PXK',
  XNT: 'XUẤT-NHẬP-TỒN',
  HT:  'HANG_TON'
};

var WH_HEADERS = {
  DOC: ['SO_CT','NGAY_CT','KHO','TEN','EMAIL','MHH','TEN_HANG','DVT','SO_LUONG','DON_GIA',
        'THUE_SUAT','TIEN_THUE','THANH_TIEN','TONG_SAU_THUE','GHI_CHU','CREATED_BY','CREATED_AT',
        'TEAM','SO_PR','NCC','BIN','QDNB_TBKM','TICKET_XK','PM','IMAGE_URL'],
  XNT: ['NGAY_CT','SO_CT','LOAI','KHO','TEN','EMAIL','MHH','TEN_HANG','DVT','SL_NHAP','SL_XUAT',
        'DON_GIA','THANH_TIEN','VAT_PCT','TONG_SAU_THUE','TON','REF_SHEET','CREATED_AT',
        'TEAM','SO_PR','NCC','QDNB_TBKM','TICKET_XK','BIN','PM','GHI','IMAGE_URL'],
  HT:  ['MHH','KHO','TEAM','TEN_HANG','DVT','SO_LUONG_NHAP','SO_LUONG_XUAT','SO_LUONG_TON',
        'DON_GIA','THUE_SUAT','TONG_TIEN','SO_PR','NCC','BIN','PM','IMAGE_URL']
};

// ── HELPERS ──────────────────────────────────────────────────────
function _whSS_()   { return SpreadsheetApp.openById(WH_SS_ID); }
function _whSh_(n)  {
  var ss = _whSS_();
  var sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); }
  return sh;
}
function _whNow_()  { return Utilities.formatDate(new Date(), WH_TZ, 'yyyy-MM-dd HH:mm:ss'); }
function _whYmd_(d) {
  try { return Utilities.formatDate(d instanceof Date ? d : new Date(d), WH_TZ, 'yyyy-MM-dd'); }
  catch(e) { return String(d||''); }
}
function _whNum_(v) {
  if (typeof v === 'number') return v;
  var s = String(v||'').replace(/\./g,'').replace(/,/g,'').replace(/[^\d.\-]/g,'');
  var n = parseFloat(s); return isNaN(n) ? 0 : n;
}
function _whPct_(v) {
  if (typeof v === 'number') return v > 1 ? v/100 : v;
  var s = String(v||'').replace('%','').replace(',','.').trim();
  var n = parseFloat(s); if (isNaN(n)) return 0;
  return n > 1 ? n/100 : n;
}
function _whNorm_(s) {
  return String(s||'').toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^A-Z0-9]/g,'');
}
function _whEnsureHeaders_(sh, headers) {
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
}
function _whGetAll_(sh) {
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 1 || lc < 1) return { header: [], rows: [] };
  var data = sh.getRange(1, 1, lr, lc).getValues();
  var header = data[0].map(function(h){ return String(h||'').trim(); });
  var rows = data.slice(1).filter(function(r){
    return r.some(function(c){ return c !== '' && c !== null && c !== undefined; });
  });
  return { header: header, rows: rows };
}
function _whBuildIdx_(header) {
  var m = new Map();
  header.forEach(function(h, i){ m.set(String(h||'').trim().toUpperCase(), i); });
  return m;
}
function _whIdxBySynonyms_(headerArr, synonyms) {
  var norm = headerArr.map(function(h){ return _whNorm_(h); });
  for (var i = 0; i < synonyms.length; i++) {
    var k = _whNorm_(synonyms[i]);
    var at = norm.indexOf(k);
    if (at >= 0) return at;
  }
  return -1;
}

// ── NEXT SO CT ───────────────────────────────────────────────────
function _whNextSoCT_(type) {
  var sh = _whSh_(type === 'PNK' ? WH_SHEETS.PNK : WH_SHEETS.PXK);
  var now = new Date();
  var yy  = String(now.getFullYear()).slice(-2);
  var mm  = String(now.getMonth() + 1).padStart(2, '0');
  if (now.getDate() >= 25) {
    var nm = now.getMonth() + 2;
    if (nm > 12) { nm = 1; yy = String(now.getFullYear() + 1).slice(-2); }
    mm = String(nm).padStart(2, '0');
  }
  var prefix = type + '-' + yy + mm + '-';
  var maxSeq = 0;
  var lr = sh.getLastRow();
  if (lr >= 2) {
    var cts = sh.getRange(2, 1, lr - 1, 1).getValues().flat();
    cts.forEach(function(ct) {
      var m = String(ct||'').match(new RegExp('^' + type + '-' + yy + mm + '-(\\d{4})$'));
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1]));
    });
  }
  return prefix + String(maxSeq + 1).padStart(4, '0');
}

// ── READ SHEET → {headers, rows} ─────────────────────────────────
function _whReadSheet_(sheetName) {
  try {
    var sh = _whSh_(sheetName);
    var lr = sh.getLastRow(), lc = sh.getLastColumn();
    if (lr < 2 || lc < 1) return { headers: [], rows: [] };
    var data = sh.getRange(1, 1, lr, lc).getValues();
    var headers = data[0].map(function(h){ return String(h||'').trim(); });
    var rows = data.slice(1).map(function(r){
      return headers.map(function(h, i){
        var v = r[i];
        if (v instanceof Date) {
          try { return Utilities.formatDate(v, WH_TZ, 'yyyy-MM-dd'); } catch(e) { return ''; }
        }
        return (v === null || v === undefined) ? '' : v;
      });
    }).filter(function(r){ return r.some(function(c){ return String(c||'').trim() !== ''; }); });
    return { headers: headers, rows: rows };
  } catch(err) {
    Logger.log('[WH] _whReadSheet_(' + sheetName + '): ' + err.message);
    return { headers: [], rows: [], error: err.message };
  }
}

// ══════════════════════════════════════════════════════════════════
//  PUBLIC: whGetInventoryData
//  Trả toàn bộ 5 sheet cho client
// ══════════════════════════════════════════════════════════════════
function whGetInventoryData() {
  try {
    return {
      ok: true,
      xnt: _whReadSheet_(WH_SHEETS.XNT),
      pnk: _whReadSheet_(WH_SHEETS.PNK),
      pxk: _whReadSheet_(WH_SHEETS.PXK),
      ht:  _whReadSheet_(WH_SHEETS.HT),
      sku: _whReadSheet_(WH_SHEETS.SKU)
    };
  } catch(err) {
    return { ok: false, error: err.message };
  }
}

// ══════════════════════════════════════════════════════════════════
//  PUBLIC: whGetSkuList(type)
//  Trả danh sách SKU cho form PNK (từ HANG_NHAP) / PXK (từ HANG_TON)
// ══════════════════════════════════════════════════════════════════
function whGetSkuList(type) {
  try {
    if (type === 'PXK') {
      var ht = _whGetAll_(_whSh_(WH_SHEETS.HT));
      if (!ht.header.length) return [];
      var H = ht.header;
      var iM   = _whIdxBySynonyms_(H, ['MHH','MÃ HH','MA HH','MÃ HÀNG','MA HANG','SKU']);
      var iT   = _whIdxBySynonyms_(H, ['TEN_HANG','TÊN HÀNG','TEN HANG','HẠNG MỤC']);
      var iU   = _whIdxBySynonyms_(H, ['DVT','ĐVT','DON VI TINH']);
      var iQ   = _whIdxBySynonyms_(H, ['SO_LUONG_TON','SỐ LƯỢNG TỒN','SO LUONG TON','TON']);
      var iDG  = _whIdxBySynonyms_(H, ['DON_GIA','ĐƠN GIÁ','DON GIA','GIA']);
      var iV   = _whIdxBySynonyms_(H, ['THUE_SUAT','THUẾ SUẤT','THUE SUAT','VAT']);
      var iTeam= _whIdxBySynonyms_(H, ['TEAM','BỘ PHẬN']);
      var iPR  = _whIdxBySynonyms_(H, ['SO_PR','SỐ PR','SO PR']);
      var iN   = _whIdxBySynonyms_(H, ['NCC','NHÀ CUNG CẤP','NHA CUNG CAP']);
      var iPM  = _whIdxBySynonyms_(H, ['PM','PROJECT MANAGER']);
      var iIMG = _whIdxBySynonyms_(H, ['IMAGE_URL','HINH_ANH','LINK_ANH','IMAGE']);
      return ht.rows.filter(function(r){ return _whNum_(r[iQ]) > 0; }).map(function(r){
        return {
          mhh: String(r[iM]||''), name: String(r[iT]||''), uom: String(r[iU]||''),
          price: _whNum_(r[iDG]), vatPct: _whPct_(r[iV]),
          vendor: String(r[iN]||''), team: String(r[iTeam]||''), so_pr: String(r[iPR]||''),
          qtyDefault: _whNum_(r[iQ]), pm: String(iPM >= 0 ? (r[iPM]||'') : ''), qdnb: '',
          imageUrl: String(iIMG >= 0 ? (r[iIMG]||'') : '')
        };
      });
    } else {
      // PNK: từ HANG_NHAP
      var sk = _whGetAll_(_whSh_(WH_SHEETS.SKU));
      if (!sk.header.length) return [];
      var H = sk.header;
      var iM   = _whIdxBySynonyms_(H, ['MHH','MÃ HH','MA HH','MÃ HÀNG','SKU','ITEM CODE']);
      var iT   = _whIdxBySynonyms_(H, ['TEN_HANG','TÊN HÀNG','TEN HANG','LOAI_HH','HẠNG MỤC']);
      var iU   = _whIdxBySynonyms_(H, ['DVT','ĐVT','DON VI TINH']);
      var iDG  = _whIdxBySynonyms_(H, ['DON_GIA','ĐƠN GIÁ','DON GIA','GIA']);
      var iV   = _whIdxBySynonyms_(H, ['THUE_SUAT','THUẾ SUẤT','THUE SUAT','VAT','VAT %']);
      var iN   = _whIdxBySynonyms_(H, ['NCC','NHÀ CUNG CẤP','NHA CUNG CAP']);
      var iTeam= _whIdxBySynonyms_(H, ['TEAM','BỘ PHẬN']);
      var iPR  = _whIdxBySynonyms_(H, ['SO_PR','SỐ PR','SO PR']);
      var iPM  = _whIdxBySynonyms_(H, ['PM','PROJECT MANAGER']);
      var iRQ  = _whIdxBySynonyms_(H, ['EML NV REQUEST','EMAIL NV REQUEST','EMAIL','REQUESTER EMAIL','REQUESTOR']);
      var iQD  = _whIdxBySynonyms_(H, ['QDNB_TBKM','QĐNB/TBKM','QDNB/TBKM','QDNB','TBKM']);
      var iSL  = _whIdxBySynonyms_(H, ['SO_LUONG','SỐ LƯỢNG','SO LUONG','SL']);
      var iIMG = _whIdxBySynonyms_(H, ['IMAGE_URL','HINH_ANH','LINK_ANH','IMAGE']);
      return sk.rows
        .filter(function(r){ return r[iM] != null && String(r[iM]).trim() !== ''; })
        .map(function(r){
          return {
            mhh: String(r[iM]), name: String(r[iT]||''), uom: String(r[iU]||''),
            price: _whNum_(r[iDG]), vatPct: _whPct_(r[iV]),
            vendor: String(r[iN]||''), team: String(r[iTeam]||''), so_pr: String(r[iPR]||''),
            pm: String(iPM >= 0 ? (r[iPM]||'') : ''),
            emlReq: String(iRQ >= 0 ? (r[iRQ]||'') : ''),
            qdnb: String(iQD >= 0 ? (r[iQD]||'') : ''),
            qtyDefault: iSL >= 0 ? _whNum_(r[iSL]) : 0,
            imageUrl: String(iIMG >= 0 ? (r[iIMG]||'') : '')
          };
        });
    }
  } catch(err) {
    Logger.log('[WH] whGetSkuList: ' + err.message);
    return [];
  }
}

// ══════════════════════════════════════════════════════════════════
//  PUBLIC: whGetStockOf(mhh, kho)
// ══════════════════════════════════════════════════════════════════
function whGetStockOf(mhh, kho) {
  try {
    var d = _whGetAll_(_whSh_(WH_SHEETS.XNT));
    if (!d.header.length) return 0;
    var idx = _whBuildIdx_(d.header);
    var iK = idx.get('KHO'), iM = idx.get('MHH'), iN = idx.get('SL_NHAP'), iX = idx.get('SL_XUAT');
    var tot = 0;
    d.rows.forEach(function(r){
      if (_whNorm_(String(r[iM]||'')) === _whNorm_(mhh) &&
          _whNorm_(String(r[iK]||'')) === _whNorm_(kho)) {
        tot += _whNum_(r[iN]) - _whNum_(r[iX]);
      }
    });
    return tot;
  } catch(err) { return 0; }
}

// ══════════════════════════════════════════════════════════════════
//  PUBLIC: whPostVoucher(payload)
//  Ghi PNK/PXK → upsert XNT → rebuild HANG_TON
// ══════════════════════════════════════════════════════════════════
function whPostVoucher(payload) {
  try {
    var type   = payload.type;  // 'PNK' | 'PXK'
    var isPNK  = (type === 'PNK');
    var dsh    = _whSh_(isPNK ? WH_SHEETS.PNK : WH_SHEETS.PXK);
    var soCT   = _whNextSoCT_(type);
    var ngay   = payload.ngay ? _whYmd_(payload.ngay) : _whYmd_(new Date());
    var now    = _whNow_();
    var createdBy = Session.getActiveUser().getEmail() || payload.createdBy || '';

    // ── Chặn tồn âm PXK ──────────────────────────────────────────
    if (!isPNK) {
      (payload.lines || []).forEach(function(l) {
        var cur = whGetStockOf(l.mhh, payload.kho || '');
        var req = _whNum_(l.qty);
        if (cur - req < 0) {
          throw new Error('Không đủ tồn • ' + l.mhh + ' • còn: ' + cur + ', yêu cầu: ' + req);
        }
      });
    }

    // ── Build imageMap từ HANG_NHAP ───────────────────────────────
    var imageMap = {};
    try {
      var skuAll = _whGetAll_(_whSh_(WH_SHEETS.SKU));
      var iSkuM  = _whIdxBySynonyms_(skuAll.header, ['MHH','MÃ HH','MA HH','MÃ HÀNG','SKU']);
      var iSkuI  = _whIdxBySynonyms_(skuAll.header, ['IMAGE_URL','HINH_ANH','LINK_ANH','IMAGE']);
      if (iSkuM >= 0 && iSkuI >= 0) {
        skuAll.rows.forEach(function(r) {
          var ma = String(r[iSkuM]||'').trim();
          var img= String(r[iSkuI]||'').trim();
          if (ma && img && !imageMap[ma]) imageMap[ma] = img;
        });
      }
    } catch(e) { Logger.log('[WH] imageMap: ' + e.message); }

    // ── Đảm bảo headers ──────────────────────────────────────────
    _whEnsureHeaders_(dsh, WH_HEADERS.DOC);

    // ── Ghi vào PNK/PXK ──────────────────────────────────────────
    var docRows = (payload.lines || []).map(function(l) {
      var sl = _whNum_(l.qty), dg = _whNum_(l.price);
      var vat = _whPct_(l.vat); if (vat > 1) vat /= 100;
      var tt = sl * dg, thue = tt * vat, tongSau = tt + thue;
      var imgUrl = String(l.imageUrl||'').trim() || imageMap[String(l.mhh||'').trim()] || '';
      return [
        soCT, ngay, payload.kho || '', payload.ten || '', payload.email || '',
        l.mhh || '', l.ten || '', l.uom || '',
        sl, dg, vat, thue, tt, tongSau,
        l.note || payload.note || '',
        createdBy, now,
        l.team || '', l.so_pr || '', l.vendor || '',
        payload.bin || '',
        isPNK ? (l.qdnb || '') : (payload.pxk_qdnb || ''),
        isPNK ? '' : (payload.pxk_ticket || ''),
        l.pm || '',
        imgUrl
      ];
    });
    if (docRows.length) {
      dsh.getRange(dsh.getLastRow() + 1, 1, docRows.length, WH_HEADERS.DOC.length).setValues(docRows);
    }

    // ── Upsert từng dòng vào XNT ─────────────────────────────────
    (payload.lines || []).forEach(function(l) {
      _whUpsertXNT_({
        soct: soCT, ngay: ngay, kho: payload.kho || '',
        person: payload.ten || '', email: payload.email || '',
        mhh: l.mhh, ten: l.ten || '', uom: l.uom || '',
        qty: l.qty, price: l.price, vatPct: l.vat,
        team: l.team || '', pr: l.so_pr || '', vendor: l.vendor || '',
        bin: payload.bin || '',
        qdnb: isPNK ? (l.qdnb || '') : (payload.pxk_qdnb || ''),
        ticket: isPNK ? '' : (payload.pxk_ticket || ''),
        pm: l.pm || '', ghi: l.note || payload.note || '',
        imageUrl: String(l.imageUrl||'').trim() || imageMap[String(l.mhh||'').trim()] || ''
      }, type);
    });

    // ── Rebuild HANG_TON ─────────────────────────────────────────
    _whBuildHangTon_();

    return { ok: true, soCT: soCT, lines: docRows.length };
  } catch(err) {
    Logger.log('[WH] whPostVoucher: ' + err.message);
    return { ok: false, error: err.message };
  }
}

// ══════════════════════════════════════════════════════════════════
//  PUBLIC: whRebuildAll() — rebuild toàn bộ XNT + HANG_TON từ PNK/PXK
// ══════════════════════════════════════════════════════════════════
function whRebuildAll() {
  try {
    _whRebuildXNT_();
    _whBuildHangTon_();
    return { ok: true, message: 'Đã rebuild XNT & HANG_TON xong.' };
  } catch(err) {
    return { ok: false, error: err.message };
  }
}

// ── INTERNAL: Upsert 1 dòng vào XNT ─────────────────────────────
function _whUpsertXNT_(docRow, type) {
  var xsh = _whSh_(WH_SHEETS.XNT);
  _whEnsureHeaders_(xsh, WH_HEADERS.XNT);
  var meta = _whGetAll_(xsh), H = meta.header, rows = meta.rows;
  var idx  = _whBuildIdx_(H);
  var iSO  = idx.get('SO_CT'), iM = idx.get('MHH'), iL = idx.get('LOAI');

  // Tìm dòng cũ
  var pos = -1;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][iSO]) === docRow.soct &&
        String(rows[i][iM])  === docRow.mhh  &&
        String(rows[i][iL])  === type) { pos = i + 2; break; }
  }

  var sl_nhap = (type === 'PNK' ? _whNum_(docRow.qty) : 0);
  var sl_xuat = (type === 'PXK' ? _whNum_(docRow.qty) : 0);
  var tt      = _whNum_(docRow.qty) * _whNum_(docRow.price);
  var vat     = _whPct_(docRow.vatPct);
  var tongSau = tt + tt * vat;

  // Tính TON lũy kế = tồn trước đó + delta
  var before  = whGetStockOf(docRow.mhh, docRow.kho);
  // Nếu đang update dòng cũ, cần trừ giá trị cũ trước
  if (pos > -1) {
    var oldNhap = _whNum_(rows[pos-2][idx.get('SL_NHAP')]);
    var oldXuat = _whNum_(rows[pos-2][idx.get('SL_XUAT')]);
    before = before - (oldNhap - oldXuat) + (sl_nhap - sl_xuat);
  } else {
    before = before + (sl_nhap - sl_xuat);
  }

  var ar = new Array(H.length).fill('');
  function set(name, val){
    var i = H.indexOf(name); if (i > -1) ar[i] = val;
  }
  set('NGAY_CT',       docRow.ngay);
  set('SO_CT',         docRow.soct);
  set('LOAI',          type);
  set('KHO',           docRow.kho);
  set('TEN',           docRow.person || '');
  set('EMAIL',         docRow.email  || '');
  set('MHH',           docRow.mhh);
  set('TEN_HANG',      docRow.ten);
  set('DVT',           docRow.uom);
  set('SL_NHAP',       sl_nhap);
  set('SL_XUAT',       sl_xuat);
  set('DON_GIA',       _whNum_(docRow.price));
  set('THANH_TIEN',    tt);
  set('VAT_PCT',       vat);
  set('TONG_SAU_THUE', tongSau);
  set('TON',           before);
  set('REF_SHEET',     type);
  set('CREATED_AT',    _whNow_());
  set('TEAM',          docRow.team   || '');
  set('SO_PR',         docRow.pr     || '');
  set('NCC',           docRow.vendor || '');
  set('QDNB_TBKM',     docRow.qdnb   || '');
  set('TICKET_XK',     docRow.ticket || '');
  set('BIN',           docRow.bin    || '');
  set('PM',            docRow.pm     || '');
  set('GHI',           docRow.ghi    || '');
  set('IMAGE_URL',     docRow.imageUrl|| '');

  if (pos > -1) {
    xsh.getRange(pos, 1, 1, H.length).setValues([ar]);
  } else {
    xsh.appendRow(ar);
  }
}

// ── INTERNAL: Rebuild toàn bộ XNT từ PNK/PXK ────────────────────
function _whRebuildXNT_() {
  var xsh = _whSh_(WH_SHEETS.XNT);
  xsh.clearContents();
  _whEnsureHeaders_(xsh, WH_HEADERS.XNT);

  ['PNK','PXK'].forEach(function(type) {
    var dsh = _whSh_(type === 'PNK' ? WH_SHEETS.PNK : WH_SHEETS.PXK);
    var d   = _whGetAll_(dsh);
    if (!d.header.length) return;
    var H   = d.header;
    var iSO  = H.indexOf('SO_CT'), iNgay=H.indexOf('NGAY_CT'), iKho=H.indexOf('KHO');
    var iTEN=H.indexOf('TEN'), iEML=H.indexOf('EMAIL');
    var iM=H.indexOf('MHH'),iT=H.indexOf('TEN_HANG'),iU=H.indexOf('DVT'),iSL=H.indexOf('SO_LUONG');
    var iDG=H.indexOf('DON_GIA'),iVAT=H.indexOf('THUE_SUAT'),iTeam=H.indexOf('TEAM');
    var iPR=H.indexOf('SO_PR'),iN=H.indexOf('NCC'),iBIN=H.indexOf('BIN');
    var iQD=H.indexOf('QDNB_TBKM'),iTK=H.indexOf('TICKET_XK'),iPM=H.indexOf('PM');
    var iGHI=H.indexOf('GHI_CHU');

    d.rows.forEach(function(r) {
      var m = String(r[iM]||'').trim(); if (!m) return;
      var sl  = _whNum_(r[iSL]), dg = _whNum_(r[iDG]), vat = _whPct_(r[iVAT]);
      var tt  = sl * dg, tongSau = tt + tt * vat;
      var arr = new Array(WH_HEADERS.XNT.length).fill('');
      function s(name, val){ var i=WH_HEADERS.XNT.indexOf(name); if(i>-1) arr[i]=val; }
      var ngayRaw = r[iNgay];
      var ngayStr = '';
      try { ngayStr = ngayRaw instanceof Date ? _whYmd_(ngayRaw) : String(ngayRaw||''); } catch(e){}
      s('NGAY_CT', ngayStr);
      s('SO_CT',   String(r[iSO]||''));
      s('LOAI',    type);
      s('KHO',     String(r[iKho]||''));
      s('TEN',     iVAT>=0?String(r[iTEN]||''):'');
      s('EMAIL',   iEML>=0?String(r[iEML]||''):'');
      s('MHH',     m);
      s('TEN_HANG',String(r[iT]||''));
      s('DVT',     String(r[iU]||''));
      s('SL_NHAP', type==='PNK'? sl : 0);
      s('SL_XUAT', type==='PXK'? sl : 0);
      s('DON_GIA', dg);
      s('THANH_TIEN', tt);
      s('VAT_PCT', vat);
      s('TONG_SAU_THUE', tongSau);
      s('TON',     '');  // sẽ tính lại sau
      s('REF_SHEET', type);
      s('CREATED_AT', _whNow_());
      s('TEAM',    iTeam>=0?String(r[iTeam]||''):'');
      s('SO_PR',   iPR>=0?String(r[iPR]||''):'');
      s('NCC',     iN>=0?String(r[iN]||''):'');
      s('QDNB_TBKM', iQD>=0?String(r[iQD]||''):'');
      s('TICKET_XK', iTK>=0?String(r[iTK]||''):'');
      s('BIN',     iBIN>=0?String(r[iBIN]||''):'');
      s('PM',      iPM>=0?String(r[iPM]||''):'');
      s('GHI',     iGHI>=0?String(r[iGHI]||''):'');
      xsh.appendRow(arr);
    });
  });

  // Sort: NGAY_CT, SO_CT, LOAI
  var lr = xsh.getLastRow();
  if (lr >= 3) {
    var range = xsh.getRange(2, 1, lr - 1, WH_HEADERS.XNT.length);
    var iN = WH_HEADERS.XNT.indexOf('NGAY_CT') + 1;
    var iS = WH_HEADERS.XNT.indexOf('SO_CT')   + 1;
    var iL = WH_HEADERS.XNT.indexOf('LOAI')     + 1;
    range.sort([{ column: iN, ascending: true }, { column: iS, ascending: true }, { column: iL, ascending: true }]);
  }

  // Tính lại TON lũy kế
  _whRecalcXNTTon_();
  Logger.log('[WH] rebuildXNT xong. Rows: ' + (xsh.getLastRow() - 1));
}

// ── INTERNAL: Tính lại TON tuần tự ───────────────────────────────
function _whRecalcXNTTon_() {
  var xsh = _whSh_(WH_SHEETS.XNT);
  var d   = _whGetAll_(xsh);
  if (!d.header.length || !d.rows.length) return;
  var H   = d.header;
  var iM  = H.indexOf('MHH'), iK = H.indexOf('KHO');
  var iNI = H.indexOf('SL_NHAP'), iXI = H.indexOf('SL_XUAT');
  var iT  = H.indexOf('TON');
  var tonMap = {};
  var toWrite = [];
  d.rows.forEach(function(r, idx) {
    var key = String(r[iK]||'') + '|' + String(r[iM]||'');
    tonMap[key] = (tonMap[key] || 0) + _whNum_(r[iNI]) - _whNum_(r[iXI]);
    toWrite.push([tonMap[key]]);
  });
  if (toWrite.length) {
    xsh.getRange(2, iT + 1, toWrite.length, 1).setValues(toWrite);
  }
}

// ── INTERNAL: Build HANG_TON từ XNT ──────────────────────────────
function _whBuildHangTon_() {
  var xsh = _whSh_(WH_SHEETS.XNT);
  var hsh = _whSh_(WH_SHEETS.HT);
  var d   = _whGetAll_(xsh);
  if (!d.header.length) return;
  var H   = d.header;
  var idx = _whBuildIdx_(H);
  var get = function(name) { return idx.has(name.toUpperCase()) ? idx.get(name.toUpperCase()) : -1; };

  var iK=get('KHO'), iM=get('MHH'), iT=get('TEN_HANG'), iU=get('DVT');
  var iN=get('NCC'), iDG=get('DON_GIA'), iVAT=get('VAT_PCT'), iTeam=get('TEAM');
  var iPR=get('SO_PR'), iBIN=get('BIN'), iPM=get('PM');
  var iNIn=get('SL_NHAP'), iNOut=get('SL_XUAT');
  var iIMG=get('IMAGE_URL');

  var agg = {};
  d.rows.forEach(function(r) {
    var kho = String(r[iK]||'');
    var m   = String(r[iM]||''); if (!m) return;
    var key = kho + '|' + m;
    if (!agg[key]) agg[key] = { mhh:m, kho:kho, sln:0, slx:0, last:{} };
    var it = agg[key];
    it.sln += _whNum_(r[iNIn]);
    it.slx += _whNum_(r[iNOut]);
    if (r[iT])    it.last.ten   = r[iT];
    if (r[iU])    it.last.uom   = r[iU];
    if (r[iDG])   it.last.dg    = _whNum_(r[iDG]);
    if (r[iVAT])  it.last.vat   = _whPct_(r[iVAT]);
    if (r[iTeam]) it.last.team  = r[iTeam];
    if (r[iPR])   it.last.pr    = r[iPR];
    if (r[iN])    it.last.ncc   = r[iN];
    if (r[iBIN])  it.last.bin   = r[iBIN];
    if (iPM>=0 && r[iPM]) it.last.pm = r[iPM];
    if (!it.last.imageUrl && iIMG>=0 && r[iIMG]) it.last.imageUrl = String(r[iIMG]);
  });

  var out = [];
  Object.keys(agg).forEach(function(key) {
    var it = agg[key];
    var ton = it.sln - it.slx;
    var dg  = it.last.dg  || 0;
    var vat = it.last.vat || 0;
    var tongTien = Math.round(ton * dg * (1 + vat));
    out.push([
      it.mhh, it.kho, it.last.team||'', it.last.ten||'', it.last.uom||'',
      it.sln, it.slx, ton, dg, vat, tongTien,
      it.last.pr||'', it.last.ncc||'', it.last.bin||'', it.last.pm||'',
      it.last.imageUrl||''
    ]);
  });

  hsh.clearContents();
  _whEnsureHeaders_(hsh, WH_HEADERS.HT);
  if (out.length) {
    hsh.getRange(2, 1, out.length, WH_HEADERS.HT.length).setValues(out);
  }

  // Backfill IMAGE_URL từ HANG_NHAP cho các dòng chưa có ảnh
  _whBackfillImagesAfterRebuild_(hsh);

  Logger.log('[WH] HANG_TON rebuilt: ' + out.length + ' SKU');
}

// ── INTERNAL: Backfill IMAGE_URL từ HANG_NHAP sau mỗi lần rebuild ──
// Đảm bảo ảnh không bị mất khi "Làm mới hàng tồn"
function _whBackfillImagesAfterRebuild_(htSh) {
  try {
    var skuSh = _whSh_(WH_SHEETS.SKU);
    var skuD  = _whGetAll_(skuSh);
    var iSM = _whIdxBySynonyms_(skuD.header, ['MHH','MÃ HH','MA HH','MÃ HÀNG','SKU']);
    var iSI = _whIdxBySynonyms_(skuD.header, ['IMAGE_URL','HINH_ANH','LINK_ANH','IMAGE']);
    if (iSM < 0 || iSI < 0) return;

    var imageMap = {};
    skuD.rows.forEach(function(r) {
      var ma = String(r[iSM]||'').trim();
      var img= String(r[iSI]||'').trim();
      if (ma && img && !imageMap[ma]) imageMap[ma] = img;
    });
    if (!Object.keys(imageMap).length) return;

    var htLR = htSh.getLastRow();
    if (htLR < 2) return;
    var htLC = htSh.getLastColumn();
    var htH  = htSh.getRange(1,1,1,htLC).getValues()[0].map(function(h){return String(h||'').trim();});

    var htMhhCol = -1, htImgCol = -1;
    htH.forEach(function(h,i){
      var n = _whNorm_(h);
      if (n==='MHH' || n==='MAHH') htMhhCol = i;
      if (n==='IMAGEURL')          htImgCol = i;
    });
    if (htMhhCol < 0 || htImgCol < 0) return;

    var mhhVals = htSh.getRange(2, htMhhCol+1, htLR-1, 1).getValues();
    var imgVals = htSh.getRange(2, htImgCol+1, htLR-1, 1).getValues();
    var newImgVals = mhhVals.map(function(row, idx) {
      var cur = String(imgVals[idx][0]||'').trim();
      if (cur) return [cur];
      var mhh = String(row[0]||'').trim();
      return [mhh ? (imageMap[mhh]||'') : ''];
    });
    htSh.getRange(2, htImgCol+1, htLR-1, 1).setValues(newImgVals);
  } catch(e) {
    Logger.log('[WH] _whBackfillImagesAfterRebuild_: ' + e.message);
  }
}

// ── Backward compat: alias cho code cũ trong warehouse.txt ───────
function getSkuList(type)       { return whGetSkuList(type); }
function getSkuByCode(type, m)  {
  var list = whGetSkuList(type);
  for (var i=0; i<list.length; i++){
    if (_whNorm_(list[i].mhh) === _whNorm_(m)) return list[i];
  }
  return null;
}
function getStockOf(mhh, kho)   { return whGetStockOf(mhh, kho); }
function postVoucher(payload)   {
  var r = whPostVoucher(payload);
  if (r && r.ok) return r;
  throw new Error(r ? r.error : 'whPostVoucher failed');
}
function buildHangTon()         { _whBuildHangTon_(); }
function rebuildXNT()           { _whRebuildXNT_(); _whBuildHangTon_(); }

// ── FIX: Đồng bộ DATA sheet ID cho procureBootstrapV2 ────────────
// Nếu PUR_BACKEND.SPREADSHEET_ID sai, ghi đè tại đây
// Bỏ comment dòng dưới nếu DATA sheet là ID: 1G2GX_2AoCO-QeZU2VldGKFRyDV4FsRQsNCPQXex8zjA
// if (typeof PUR_BACKEND !== 'undefined') PUR_BACKEND.SPREADSHEET_ID = '1G2GX_2AoCO-QeZU2VldGKFRyDV4FsRQsNCPQXex8zjA';