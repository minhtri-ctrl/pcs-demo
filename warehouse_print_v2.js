/**
 * ══════════════════════════════════════════════════════════════════
 *  WAREHOUSE PRINT v2 — In phiếu PNK/PXK → PDF
 *  File: warehouse_print_v2.gs  (thêm vào Apps Script project)
 *
 *  ✅ Tự chứa hoàn toàn — không cần UINV / INV
 *  ✅ Đọc trực tiếp Sheet KHO: 15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc
 *  ✅ In đơn lẻ: printVoucherPdf(type, soct)
 *  ✅ In hàng loạt: printVoucherPdfBatch(items)    items = [{type,soct}, ...]
 *  ✅ Gọi từ webapp:  google.script.run.printVoucherPdf('PXK','PXK-2605-0009')
 * ══════════════════════════════════════════════════════════════════
 */

// ── CẤU HÌNH ──────────────────────────────────────────────────────
var WP = {
  KHO_SS_ID  : '15-uw7-0tgLmxSPgDe-42Vi77h0cvig4SC_fRuePB9Hc',
  SHEET_XNT  : 'XUẤT-NHẬP-TỒN',
  OUTPUT_FOLDER_ID: '1kGtfio5venU8sI2KxWhkiCmFjNj30wTl',  // ← thư mục lưu PDF
  TZ         : 'Asia/Ho_Chi_Minh',
  COMPANY: {
    NAME   : 'Công Ty Cổ Phần Giải Trí và Thể Thao Điện Tử Việt Nam',
    ADDRESS: 'Tầng 6, Tòa nhà Capital Place, 29 Liễu Giai, Phường Ngọc Hà, Hà Nội, Việt Nam'
  },
  FORM_CODE  : 'Mẫu số S12-DN',
  FORM_NOTE  : 'Ban hành theo Thông tư số 200/2014/TT-BTC ngày 22/12/2014 của Bộ Tài chính',
  SIGNERS: {
    THU_KHO      : 'Lê Minh Trí',
    TRUONG_PHONG : 'Võ Thị Tuyền Chinh',
    KE_TOAN      : 'Nguyễn Thị Thúy An'
  },
  FONT: { TITLE:18, SUBTITLE:13, COMPANY:12, NOTE:11, TABLE_H:12, TABLE_B:12, SIGN_L:11, SIGN_N:12, INFO:12 },
  COL_W: [40, 280, 150, 120, 90, 110, 80, 80, 80]  // A..I (px)
};

// ── HELPERS ───────────────────────────────────────────────────────
function wp_ss_()   { return SpreadsheetApp.openById(WP.KHO_SS_ID); }
function wp_folder_(){ try{return DriveApp.getFolderById(WP.OUTPUT_FOLDER_ID);}catch(e){return DriveApp.getRootFolder();} }
function wp_viewUrl_(id)    { return 'https://drive.google.com/file/d/'+id+'/view'; }
function wp_dlUrl_(id)      { return 'https://drive.google.com/uc?export=download&id='+encodeURIComponent(id); }
function wp_num_(v)         { if(typeof v==='number')return v; var n=parseFloat(String(v||'').replace(/\./g,'').replace(/,/g,'.').replace(/[^\d.\-]/g,'')); return isNaN(n)?0:n; }
function wp_norm_(s)        { return String(s||'').replace(/\u200B/g,'').replace(/\s+/g,'').toUpperCase(); }
function wp_fmtD_(d)        { var dt=(d instanceof Date?d:new Date(d)); return String(dt.getDate()).padStart(2,'0')+'/'+String(dt.getMonth()+1).padStart(2,'0')+'/'+dt.getFullYear(); }
function wp_fmtDText_(d)    { var dt=(d instanceof Date?d:new Date(d)); return 'Ngày '+dt.getDate()+' tháng '+(dt.getMonth()+1)+' năm '+dt.getFullYear(); }
function wp_fmtN_(n)        { return String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function wp_normTz_(raw)    {
  /* Chuẩn hóa: Date object, ISO string, hoặc Date(y,m,d) string → JS Date */
  if(raw instanceof Date) return raw;
  if(typeof raw==='string' && raw.startsWith('Date(')){
    var m=raw.match(/Date\((\d+),(\d+),(\d+)/);
    if(m) return new Date(+m[1],+m[2],+m[3]);
  }
  var d=new Date(raw); return isNaN(d)?new Date():d;
}
function wp_getCol_(header, row, colName){
  var nk=colName.toUpperCase();
  for(var i=0;i<header.length;i++){ if(String(header[i]||'').trim().toUpperCase()===nk) return row[i]; }
  return '';
}

// ── ĐỌC XNT THEO SO_CT + LOAI ────────────────────────────────────
function wp_readXNT_(type, soct){
  var sh;
  try{ sh=wp_ss_().getSheetByName(WP.SHEET_XNT); }
  catch(e){ throw new Error('Không mở được Sheet KHO: '+e.message); }
  if(!sh) throw new Error('Không tìm thấy sheet "'+WP.SHEET_XNT+'" trong file KHO.');

  var lr=sh.getLastRow(), lc=sh.getLastColumn();
  if(lr<2||lc<1) return{header:[],rows:[]};

  var data=sh.getRange(1,1,lr,lc).getValues();
  var header=data[0].map(function(h){return String(h||'').trim();});
  var iSO=-1,iL=-1;
  header.forEach(function(h,i){ var n=h.toUpperCase(); if(n==='SO_CT')iSO=i; if(n==='LOAI')iL=i; });
  if(iSO<0||iL<0) throw new Error('Sheet XNT thiếu cột SO_CT hoặc LOAI.');

  var target=wp_norm_(soct);
  var rows=data.slice(1).filter(function(r){
    return wp_norm_(String(r[iSO]||''))===target && String(r[iL]||'').trim()===type;
  });
  // Nếu không tìm thấy với type hiện tại, thử ngược lại
  if(!rows.length){
    var alt=(type==='PNK'?'PXK':'PNK');
    rows=data.slice(1).filter(function(r){
      return wp_norm_(String(r[iSO]||''))===target && String(r[iL]||'').trim()===alt;
    });
    if(rows.length) type=alt;
    else throw new Error('Không tìm thấy chứng từ "'+soct+'" trong sheet XUẤT-NHẬP-TỒN. Kiểm tra lại tên sheet hoặc mã CT.');
  }
  return{header:header, rows:rows, resolvedType:type};
}

// ── TẠO FILE SPREADSHEET TẠM ─────────────────────────────────────
function wp_applyHeader_(sh){
  sh.getRange('A1:E1').merge().setValue('Đơn vị: '+WP.COMPANY.NAME);
  sh.getRange('A2:E2').merge().setValue('Địa chỉ: '+WP.COMPANY.ADDRESS);
  sh.getRange('F1:I1').merge().setValue(WP.FORM_CODE).setHorizontalAlignment('CENTER').setFontWeight('bold');
  sh.getRange('F2:I2').merge().setValue(WP.FORM_NOTE).setHorizontalAlignment('CENTER').setFontSize(WP.FONT.NOTE).setWrap(true);
  sh.getRange('A1:I2').setFontSize(WP.FONT.COMPANY).setWrap(true);
}
function wp_setupCols_(sh){
  for(var i=0;i<Math.min(9,WP.COL_W.length);i++) sh.setColumnWidth(i+1,WP.COL_W[i]);
}
function wp_infoRow_(sh, row, label, value){
  sh.getRange(row,1,1,2).merge().setValue(label).setFontSize(WP.FONT.INFO).setHorizontalAlignment('LEFT').setWrap(true);
  sh.getRange(row,3,1,7).merge().setValue(value).setFontSize(WP.FONT.INFO).setHorizontalAlignment('LEFT').setWrap(true);
}
function wp_tableHeader_(sh, startRow){
  sh.getRange(startRow,1,1,9).setValues([[
    'STT','Tên, nhãn hiệu, quy cách, phẩm chất\nvật tư, dụng cụ, sản phẩm, hàng hóa',
    'Mã hàng hóa','PR / PO','Đơn vị\ntính','Ngày\nnhập/xuất','Số lượng','',''
  ]]).setFontWeight('bold').setHorizontalAlignment('CENTER').setWrap(true)
    .setFontSize(WP.FONT.TABLE_H).setBorder(true,true,true,true,true,true);
  sh.getRange(startRow,7,1,3).merge();
  sh.getRange(startRow+1,7).setValue('Nhập').setFontWeight('bold').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.TABLE_H);
  sh.getRange(startRow+1,8).setValue('Xuất').setFontWeight('bold').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.TABLE_H);
  sh.getRange(startRow+1,9).setValue('Tồn').setFontWeight('bold').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.TABLE_H);
  sh.getRange(startRow+1,1,1,9).setBorder(true,true,true,true,true,true).setFontSize(WP.FONT.TABLE_H);
}
function wp_drawSigners_(sh, rowBase, opts){
  opts=opts||{};
  var nameGap=opts.nameGap||6, blockH=opts.blockH||26, r=rowBase;
  if(opts.showRight===false){
    sh.getRange(r,1,1,2).merge().setValue('Thủ kho\n(Ký, họ tên)').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SIGN_L);
    sh.getRange(r,6,1,2).merge().setValue('Kế toán\n(Ký, họ tên)').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SIGN_L);
    sh.getRange(r+nameGap,1,1,2).merge().setValue(WP.SIGNERS.THU_KHO).setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.SIGN_N);
    sh.getRange(r+nameGap,6,1,2).merge().setValue(WP.SIGNERS.KE_TOAN).setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.SIGN_N);
  } else {
    sh.getRange(r,1,1,2).merge().setValue('Thủ kho\n(Ký, họ tên)').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SIGN_L);
    sh.getRange(r,7,1,2).merge().setValue((opts.rightTitle||'Trưởng phòng')+'\n(Ký, họ tên)').setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SIGN_L);
    sh.getRange(r+nameGap,1,1,2).merge().setValue(WP.SIGNERS.THU_KHO).setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.SIGN_N);
    sh.getRange(r+nameGap,7,1,2).merge().setValue(WP.SIGNERS.TRUONG_PHONG).setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.SIGN_N);
  }
  sh.setRowHeights(r,nameGap+1,blockH);
}

// ── BUILD PNK SHEET ───────────────────────────────────────────────
function wp_buildPNK_(soct, data){
  var tmp=SpreadsheetApp.create('TMP_PNK_'+soct);
  var sh=tmp.getActiveSheet().setName('PHIEU_NHAP_KHO');
  wp_applyHeader_(sh); wp_setupCols_(sh);

  var H=data.header, rows=data.rows;
  var ngay=wp_normTz_(wp_getCol_(H,rows[0],'NGAY_CT'));
  var ten=String(wp_getCol_(H,rows[0],'TEN')||'');
  var kho=String(wp_getCol_(H,rows[0],'KHO')||'');
  var ghi=String(wp_getCol_(H,rows[0],'GHI')||wp_getCol_(H,rows[0],'GHI_CHU')||'');
  var qdnb=[...new Set(rows.map(function(r){return String(wp_getCol_(H,r,'QDNB_TBKM')||'');}).filter(Boolean))].join(', ');

  sh.getRange('A4:I4').merge().setValue('PHIẾU NHẬP KHO')
    .setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.TITLE);
  sh.getRange('A5:I5').merge().setValue(wp_fmtDText_(ngay))
    .setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SUBTITLE);
  sh.getRange('A6:I6').merge().setValue(soct)
    .setHorizontalAlignment('CENTER').setFontWeight('bold').setFontColor('#2563eb').setFontSize(WP.FONT.SUBTITLE);

  wp_infoRow_(sh, 8,  '- Họ và tên người yêu cầu:', ten);
  wp_infoRow_(sh, 9,  '- Kho nhập:',                 kho);
  wp_infoRow_(sh, 10, '- Lý do nhập kho:',           ghi);
  wp_infoRow_(sh, 11, '- Số ticket TBKM / QĐNB:',    qdnb);

  wp_tableHeader_(sh, 13);

  var startRow=15, out=[], sumNhap=0;
  rows.forEach(function(r,i){
    var mhh=String(wp_getCol_(H,r,'MHH')||'');
    var ten_h=String(wp_getCol_(H,r,'TEN_HANG')||'');
    var dvt=String(wp_getCol_(H,r,'DVT')||'');
    var pr=String(wp_getCol_(H,r,'SO_PR')||'');
    var sl=wp_num_(wp_getCol_(H,r,'SL_NHAP'));
    var ton=wp_num_(wp_getCol_(H,r,'TON'));
    sumNhap+=sl;
    out.push([i+1, ten_h, mhh, pr, dvt, wp_fmtD_(ngay), sl, 0, ton]);
  });
  if(out.length){
    sh.getRange(startRow,1,out.length,9).setValues(out)
      .setFontSize(WP.FONT.TABLE_B).setBorder(true,true,true,true,true,true);
    sh.getRange(startRow,7,out.length,3).setNumberFormat('#,##0');
    sh.getRange(startRow,7,out.length,3).setFontWeight('bold');   // Nhập/Xuất/Tồn đậm
  }
  var sumR=startRow+out.length;
  sh.getRange(sumR,1,1,6).merge().setValue('Cộng').setFontWeight('bold').setHorizontalAlignment('RIGHT').setFontSize(WP.FONT.TABLE_B);
  sh.getRange(sumR,7).setValue(sumNhap).setNumberFormat('#,##0').setFontWeight('bold');
  sh.getRange(sumR,1,1,9).setBorder(true,true,true,true,true,true);

  wp_drawSigners_(sh, sumR+3, {rightTitle:'Trưởng phòng', showRight:true});
  sh.getRange('A1:I1000').setVerticalAlignment('MIDDLE').setWrap(true);
  SpreadsheetApp.flush();
  return tmp;
}

// ── BUILD PXK SHEET ───────────────────────────────────────────────
function wp_buildPXK_(soct, data){
  var tmp=SpreadsheetApp.create('TMP_PXK_'+soct);
  var sh=tmp.getActiveSheet().setName('PHIEU_XUAT_KHO');
  wp_applyHeader_(sh); wp_setupCols_(sh);

  var H=data.header, rows=data.rows;
  var ngay=wp_normTz_(wp_getCol_(H,rows[0],'NGAY_CT'));
  var ten=String(wp_getCol_(H,rows[0],'TEN')||'');
  var kho=String(wp_getCol_(H,rows[0],'KHO')||'');
  var ghi=String(wp_getCol_(H,rows[0],'GHI')||wp_getCol_(H,rows[0],'GHI_CHU')||'');
  var qdnb=[...new Set(rows.map(function(r){return String(wp_getCol_(H,r,'QDNB_TBKM')||'');}).filter(Boolean))].join(', ');
  var ticket=[...new Set(rows.map(function(r){return String(wp_getCol_(H,r,'TICKET_XK')||'');}).filter(Boolean))].join(', ');

  sh.getRange('A4:I4').merge().setValue('PHIẾU XUẤT KHO')
    .setHorizontalAlignment('CENTER').setFontWeight('bold').setFontSize(WP.FONT.TITLE);
  sh.getRange('A5:I5').merge().setValue(wp_fmtDText_(ngay))
    .setHorizontalAlignment('CENTER').setFontSize(WP.FONT.SUBTITLE);
  sh.getRange('A6:I6').merge().setValue(soct)
    .setHorizontalAlignment('CENTER').setFontWeight('bold').setFontColor('#ef4444').setFontSize(WP.FONT.SUBTITLE);

  wp_infoRow_(sh, 8,  '- Họ và tên người nhận hàng:', ten);
  wp_infoRow_(sh, 9,  '- Kho xuất:',                   kho);
  wp_infoRow_(sh, 10, '- Lý do xuất kho:',             ghi);
  wp_infoRow_(sh, 11, '- Số QĐNB / TBKM:',             qdnb);
  wp_infoRow_(sh, 12, '- Số ticket xuất kho:',          ticket);

  wp_tableHeader_(sh, 14);

  var startRow=16, out=[], sumXuat=0;
  rows.forEach(function(r,i){
    var mhh=String(wp_getCol_(H,r,'MHH')||'');
    var ten_h=String(wp_getCol_(H,r,'TEN_HANG')||'');
    var dvt=String(wp_getCol_(H,r,'DVT')||'');
    var pr=String(wp_getCol_(H,r,'SO_PR')||'');
    var sl=wp_num_(wp_getCol_(H,r,'SL_XUAT'));
    var ton=wp_num_(wp_getCol_(H,r,'TON'));
    sumXuat+=sl;
    out.push([i+1, ten_h, mhh, pr, dvt, wp_fmtD_(ngay), 0, sl, ton]);
  });
  if(out.length){
    sh.getRange(startRow,1,out.length,9).setValues(out)
      .setFontSize(WP.FONT.TABLE_B).setBorder(true,true,true,true,true,true);
    sh.getRange(startRow,7,out.length,3).setNumberFormat('#,##0');
    sh.getRange(startRow,7,out.length,3).setFontWeight('bold');   // Nhập/Xuất/Tồn đậm
  }
  var sumR=startRow+out.length;
  sh.getRange(sumR,1,1,6).merge().setValue('Cộng').setFontWeight('bold').setHorizontalAlignment('RIGHT').setFontSize(WP.FONT.TABLE_B);
  sh.getRange(sumR,8).setValue(sumXuat).setNumberFormat('#,##0').setFontWeight('bold');
  sh.getRange(sumR,1,1,9).setBorder(true,true,true,true,true,true);

  wp_drawSigners_(sh, sumR+3, {showRight:false});
  sh.getRange('A1:I1000').setVerticalAlignment('MIDDLE').setWrap(true);
  SpreadsheetApp.flush();
  return tmp;
}

// ── EXPORT TO PDF ─────────────────────────────────────────────────
function wp_exportPdf_(tmpSS, filename){
  var ssId=tmpSS.getId(), shId=tmpSS.getActiveSheet().getSheetId();
  var token=ScriptApp.getOAuthToken();
  var url='https://docs.google.com/spreadsheets/d/'+encodeURIComponent(ssId)+'/export?'+
    'format=pdf&size=A4&portrait=true&fitw=true'+
    '&sheetnames=false&printtitle=false&pagenumbers=false'+
    '&gridlines=false&fzr=false&gid='+encodeURIComponent(String(shId));
  var opt={headers:{Authorization:'Bearer '+token}, muteHttpExceptions:true, followRedirects:true};
  var blob=null;
  for(var i=0;i<3;i++){
    var r=UrlFetchApp.fetch(url,opt);
    if(r.getResponseCode()===200){blob=r.getBlob().setName(filename);break;}
    Utilities.sleep(400);
  }
  if(!blob){
    // Fallback via Drive export
    var url2='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(ssId)+'/export?mimeType=application/pdf';
    var r2=UrlFetchApp.fetch(url2,opt);
    if(r2.getResponseCode()!==200) throw new Error('Export PDF thất bại (HTTP '+r2.getResponseCode()+'): '+r2.getContentText().slice(0,200));
    blob=r2.getBlob().setName(filename);
  }
  return blob;
}
function wp_cleanup_(ssId){ try{DriveApp.getFileById(ssId).setTrashed(true);}catch(e){Logger.log('Cleanup warn: '+e.message);} }

// ══════════════════════════════════════════════════════════════════
//  PUBLIC API — Gọi từ google.script.run
// ══════════════════════════════════════════════════════════════════

/**
 * printVoucherPdf(type, soct)
 * In 1 phiếu → trả về { ok, name, fileId, viewUrl, downloadUrl, soct, type }
 *
 * Gọi từ client:
 *   google.script.run
 *     .withSuccessHandler(fn)
 *     .printVoucherPdf('PXK', 'PXK-2605-0009')
 */
function printVoucherPdf(type, soct){
  var data, resolvedType;
  try{
    var result=wp_readXNT_(type, soct);
    data=result; resolvedType=result.resolvedType||type;
  }catch(err){
    return{ok:false, error:err.message};
  }

  var tmpSS=null;
  try{
    tmpSS = (resolvedType==='PNK') ? wp_buildPNK_(soct,data) : wp_buildPXK_(soct,data);
    var filename=resolvedType+'-'+wp_norm_(soct)+'.pdf';
    var blob=wp_exportPdf_(tmpSS, filename);
    var folder=wp_folder_();
    var file=folder.createFile(blob);
    try{file.setName(filename);}catch(e){}
    wp_cleanup_(tmpSS.getId());
    return{
      ok:true, name:filename,
      fileId:file.getId(), folderId:folder.getId(),
      soct:soct, type:resolvedType,
      viewUrl:wp_viewUrl_(file.getId()),
      downloadUrl:wp_dlUrl_(file.getId())
    };
  }catch(err){
    if(tmpSS) try{wp_cleanup_(tmpSS.getId());}catch(e){}
    Logger.log('[WP] printVoucherPdf error: '+err.message+'\n'+err.stack);
    return{ok:false, error:err.message};
  }
}

/**
 * printVoucherPdfBatch(items, options)
 * In hàng loạt → trả về { ok, total, done, failed, files, zip, errors }
 *
 * items   = [{type:'PNK',soct:'PNK-2605-0001'}, ...]
 * options = { makeZip: true }  // mặc định true nếu > 1 phiếu
 *
 * Gọi từ client:
 *   google.script.run
 *     .withSuccessHandler(fn)
 *     .printVoucherPdfBatch([{type:'PNK',soct:'PNK-2605-0001'},{type:'PXK',soct:'PXK-2605-0009'}])
 */
function printVoucherPdfBatch(items, options){
  items=(items||[]).filter(function(it){return it&&it.soct;});
  options=options||{};
  var makeZip=(options.makeZip!==false);  // mặc định true

  if(!items.length) return{ok:false, error:'Danh sách trống.'};

  var folder=wp_folder_();
  var files=[], errors=[], blobs=[];

  for(var i=0;i<items.length;i++){
    var it=items[i];
    try{
      var r=printVoucherPdf(it.type||'PNK', it.soct);
      if(!r.ok) throw new Error(r.error||'Lỗi không xác định');
      files.push(r);
      // Lấy blob để đóng ZIP
      if(makeZip&&items.length>1){
        var b=DriveApp.getFileById(r.fileId).getBlob().setName(r.name);
        blobs.push(b);
      }
    }catch(err){
      errors.push({index:i, soct:it.soct, type:it.type, error:String(err.message||err)});
      Logger.log('[WP Batch] item '+i+' ('+it.soct+') lỗi: '+err.message);
    }
    // Throttle mỗi 5 phiếu tránh timeout
    if((i+1)%5===0 && i+1<items.length) Utilities.sleep(500);
  }

  var zipInfo=null;
  if(makeZip && blobs.length>1){
    try{
      var ts=Utilities.formatDate(new Date(),WP.TZ,'yyyyMMdd-HHmmss');
      var zipBlob=Utilities.zip(blobs,'PHIEU-'+ts+'.zip');
      var zipFile=folder.createFile(zipBlob);
      zipInfo={
        fileId:zipFile.getId(), name:zipFile.getName(),
        viewUrl:wp_viewUrl_(zipFile.getId()), downloadUrl:wp_dlUrl_(zipFile.getId()),
        count:blobs.length
      };
    }catch(e){
      Logger.log('[WP Batch] Zip lỗi: '+e.message);
    }
  }

  return{
    ok: errors.length===0,
    total: items.length,
    done: files.length,
    failed: errors.length,
    files: files,
    zip: zipInfo,
    errors: errors,
    folderId: folder.getId()
  };
}

/**
 * printVoucherPdfFromClient(payload)
 * Wrapper nhận payload dạng object từ client (thay thế khi cần truyền options)
 *
 * payload = {
 *   items: [{type, soct}, ...],   // hàng loạt
 *   // HOẶC
 *   type: 'PXK', soct: 'PXK-2605-0009',  // đơn lẻ
 *   makeZip: true
 * }
 */
function printVoucherPdfFromClient(payload){
  payload=payload||{};
  if(payload.items && Array.isArray(payload.items)){
    return printVoucherPdfBatch(payload.items, {makeZip:payload.makeZip!==false});
  }
  return printVoucherPdf(payload.type||'PNK', payload.soct||'');
}