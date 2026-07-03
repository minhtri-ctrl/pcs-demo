/**
 * Cấu hình
 */
const VIEWDATA_SHEET_NAME = 'VIEWDATA';  // sheet hiển thị
const DATA_SHEET_NAME     = 'DATA';      // sheet nguồn
const DATA_RANGE_A1       = 'A1:AP';     // vùng dữ liệu

// Hàng & cột 3 ô lọc trên VIEWDATA
const FILTER_ROW   = 1; // dòng 1
const FILTER_COL_1 = 2; // B1
const FILTER_COL_2 = 3; // C1
const FILTER_COL_3 = 4; // D1

// Text gợi ý (placeholder)
const FILTER_HINT_1 = 'lọc cấp 1';
const FILTER_HINT_2 = 'lọc cấp 2';
const FILTER_HINT_3 = 'lọc cấp 3';

/**
 * onEdit: chỉ chạy khi chỉnh sửa 3 ô B1/C1/D1 trên VIEWDATA
 * - Nếu ô bị xóa trống -> tự ghi lại hint
 * - Sau mỗi lần sửa -> chạy lọc dữ liệu
 */
function onEditViewFilter_(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== VIEWDATA_SHEET_NAME) return;

  const row = e.range.getRow();
  const col = e.range.getColumn();

  const isFilterCell =
    row === FILTER_ROW &&
    (col === FILTER_COL_1 || col === FILTER_COL_2 || col === FILTER_COL_3);

  if (!isFilterCell) return;

  // Xử lý hint cho ô vừa sửa
  handleFilterCellPlaceholder_(e.range);

  // Cập nhật dữ liệu hiển thị
  filterViewData_();
}

/**
 * Nếu ô trống -> gán lại text gợi ý tương ứng
 * Nếu ô chứa gợi ý -> giữ nguyên (không làm gì)
 */
function handleFilterCellPlaceholder_(cell) {
  const col = cell.getColumn();
  const raw = (cell.getValue() || '').toString().trim();

  let hint = '';
  if (col === FILTER_COL_1) hint = FILTER_HINT_1;
  else if (col === FILTER_COL_2) hint = FILTER_HINT_2;
  else if (col === FILTER_COL_3) hint = FILTER_HINT_3;

  // Nếu ô trống -> đặt lại hint
  if (raw === '') {
    cell.setValue(hint);
  }
  // Nếu người dùng nhập gì khác hint -> giữ nguyên, không can thiệp
}

/**
 * Lọc dữ liệu từ DATA sang VIEWDATA theo 3 ô B1/C1/D1
 * - Nếu cả 3 trống HOẶC chỉ chứa hint -> show toàn bộ
 * - Ô nào có giá trị khác hint -> lọc theo từ đó (AND)
 */
function filterViewData_() {
  const ss = SpreadsheetApp.getActive();
  const dataSheet = ss.getSheetByName(DATA_SHEET_NAME);
  const viewSheet = ss.getSheetByName(VIEWDATA_SHEET_NAME);
  if (!dataSheet || !viewSheet) throw new Error('Thiếu sheet DATA hoặc VIEWDATA');

  // Lấy toàn bộ dữ liệu
  const dataRange = dataSheet.getRange(DATA_RANGE_A1);
  const values = dataRange.getValues();
  if (values.length === 0) return;

  const header = values[0];
  const rows   = values.slice(1);

  // Lấy & chuẩn hoá 3 điều kiện lọc
  const raw1 = viewSheet.getRange(FILTER_ROW, FILTER_COL_1).getDisplayValue();
  const raw2 = viewSheet.getRange(FILTER_ROW, FILTER_COL_2).getDisplayValue();
  const raw3 = viewSheet.getRange(FILTER_ROW, FILTER_COL_3).getDisplayValue();

  const filter1 = normalizeFilterValue_(raw1, FILTER_HINT_1);
  const filter2 = normalizeFilterValue_(raw2, FILTER_HINT_2);
  const filter3 = normalizeFilterValue_(raw3, FILTER_HINT_3);

  const noFilter = !filter1 && !filter2 && !filter3;

  const result = [];
  result.push(header);

  rows.forEach(row => {
    const rowText = row.join(' ').toString().toLowerCase();

    if (noFilter) {
      result.push(row);
      return;
    }

    let pass = true;
    if (filter1 && !rowText.includes(filter1)) pass = false;
    if (filter2 && !rowText.includes(filter2)) pass = false;
    if (filter3 && !rowText.includes(filter3)) pass = false;

    if (pass) result.push(row);
  });

  // Xoá dữ liệu cũ VIEWDATA từ A2 trở xuống
  const lastRow = viewSheet.getMaxRows();
  const lastCol = viewSheet.getMaxColumns();
  if (lastRow > 1) {
    viewSheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
  }

  // Ghi kết quả bắt đầu từ A2
  const outRange = viewSheet.getRange(2, 1, result.length, result[0].length);
  outRange.setValues(result);
}

/**
 * Nếu value là hint hoặc trống -> trả về chuỗi rỗng (không lọc)
 * Ngược lại -> trả về chuỗi lower-case để dùng includes()
 */
function normalizeFilterValue_(value, hint) {
  if (!value) return '';
  const v = value.toString().trim();
  if (!v) return '';
  if (v.toLowerCase() === hint.toLowerCase()) return '';
  return v.toLowerCase();
}

/**
 * Hàm test thủ công (chạy từ Apps Script → Run)
 */
function testFilterViewData() {
  filterViewData_();
}
