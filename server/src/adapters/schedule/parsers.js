import ExcelJS from 'exceljs';
import { PDFParse } from 'pdf-parse';

function normalizeHeader(value) {
  return String(value || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const HEADER_ALIASES = {
  courseCode: ['course_code', 'ma_mon', 'ma_hp', 'ma_hoc_phan', 'mahp', 'code'],
  courseName: ['course_name', 'ten_mon', 'ten_hp', 'ten_hoc_phan', 'mon_hoc', 'name'],
  dayOfWeek: ['day_of_week', 'thu', 'day', 'weekday'],
  periods: ['tiet', 'tiet_hoc', 'periods', 'period'],
  startPeriod: ['start_period', 'tiet_bd', 'tiet_bat_dau'],
  endPeriod: ['end_period', 'tiet_kt', 'tiet_ket_thuc'],
  startTime: ['start_time', 'gio_bd', 'gio_bat_dau'],
  endTime: ['end_time', 'gio_kt', 'gio_ket_thuc'],
  room: ['room', 'phong', 'phong_hoc'],
  lecturer: ['lecturer', 'giang_vien', 'gv', 'teacher'],
  startDate: ['start_date', 'ngay_bd', 'ngay_bat_dau'],
  endDate: ['end_date', 'ngay_kt', 'ngay_ket_thuc'],
};

function resolveFieldKey(rawHeader) {
  const norm = normalizeHeader(rawHeader);
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(norm)) return field;
  }
  return null;
}

export function parseDayOfWeek(val) {
  const text = String(val || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!text) return null;
  if (text.includes('chu nhat') || text === 'cn' || text === '8') return 8;
  const match = text.match(/([2-8])/);
  return match ? Number(match[1]) : null;
}

function parsePeriodRange(rawPeriods, rawStart, rawEnd) {
  let startPeriod = rawStart ? Number(rawStart) : null;
  let endPeriod = rawEnd ? Number(rawEnd) : null;

  if ((!startPeriod || !endPeriod) && rawPeriods) {
    const match = String(rawPeriods).match(/(\d+)\s*[-–~>tớiđến]+\s*(\d+)/i);
    if (match) {
      startPeriod = Number(match[1]);
      endPeriod = Number(match[2]);
    } else {
      const single = String(rawPeriods).match(/(\d+)/);
      if (single) {
        startPeriod = Number(single[1]);
        endPeriod = Number(single[1]);
      }
    }
  }

  return {
    startPeriod: Number.isFinite(startPeriod) ? startPeriod : null,
    endPeriod: Number.isFinite(endPeriod) ? endPeriod : null,
  };
}

function mapRawRecord(raw) {
  const { startPeriod, endPeriod } = parsePeriodRange(
    raw.periods,
    raw.startPeriod,
    raw.endPeriod
  );

  return {
    courseCode: String(raw.courseCode || '').trim(),
    courseName: String(raw.courseName || '').trim(),
    dayOfWeek: parseDayOfWeek(raw.dayOfWeek),
    startPeriod,
    endPeriod,
    startTime: String(raw.startTime || '').trim(),
    endTime: String(raw.endTime || '').trim(),
    room: String(raw.room || 'Chưa rõ').trim() || 'Chưa rõ',
    lecturer: String(raw.lecturer || '').trim(),
    startDate: raw.startDate ? String(raw.startDate).trim() : null,
    endDate: raw.endDate ? String(raw.endDate).trim() : null,
  };
}

function splitCsvLine(line, delimiter) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export function parseCsvSchedule(buffer) {
  const text = buffer.toString('utf-8').replace(/^\uFEFF/, '');
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw badRequest('File CSV trống hoặc thiếu dòng dữ liệu.');
  }

  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const headerCells = splitCsvLine(lines[0], delimiter);
  const columnMap = headerCells.map(resolveFieldKey);

  if (!columnMap.includes('courseCode') || !columnMap.includes('dayOfWeek')) {
    throw badRequest(
      'File CSV thiếu cột bắt buộc (Mã môn / course_code và Thứ / day_of_week).'
    );
  }

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const values = splitCsvLine(lines[i], delimiter);
    const raw = {};
    columnMap.forEach((field, idx) => {
      if (field) raw[field] = values[idx] ?? '';
    });
    rows.push(mapRawRecord(raw));
  }

  return rows;
}

export async function parseExcelSchedule(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];

  if (!sheet || sheet.rowCount < 2) {
    throw badRequest('File Excel không có sheet dữ liệu hợp lệ.');
  }

  const headerRow = sheet.getRow(1);
  const columnMap = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    columnMap[colNumber] = resolveFieldKey(cell.text || cell.value);
  });

  if (!columnMap.includes('courseCode') || !columnMap.includes('dayOfWeek')) {
    throw badRequest(
      'File Excel thiếu cột bắt buộc (Mã môn / course_code và Thứ / day_of_week).'
    );
  }

  const rows = [];
  for (let r = 2; r <= sheet.rowCount; r += 1) {
    const row = sheet.getRow(r);
    const raw = {};
    let hasAnyValue = false;

    columnMap.forEach((field, colNumber) => {
      if (!field) return;
      const cell = row.getCell(colNumber);
      const val = cell?.text?.trim() || (cell?.value != null ? String(cell.value).trim() : '');
      if (val) hasAnyValue = true;
      raw[field] = val;
    });

    if (hasAnyValue) {
      rows.push(mapRawRecord(raw));
    }
  }

  return rows;
}

export async function parsePdfSchedule(buffer) {
  const parser = new PDFParse({ data: buffer });
  let textResult;
  try {
    textResult = await parser.getText();
  } finally {
    await parser.destroy().catch(() => {});
  }

  const lines = String(textResult?.text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw badRequest(
      'Không trích xuất được chữ từ file PDF (có thể file là ảnh scan hoặc chưa hỗ trợ định dạng này).'
    );
  }

  const rows = [];

  for (const line of lines) {
    // Hỗ trợ dòng phân tách bằng | hoặc ; hoặc tab (VD: IT001 | Nhập môn | Thứ 2 | 1-3 | B1.02 | GV A)
    if (line.includes('|') || line.includes(';') || line.includes('\t')) {
      const sep = line.includes('|') ? '|' : line.includes(';') ? ';' : '\t';
      const parts = line.split(sep).map((p) => p.trim());
      if (parts.length >= 4 && !resolveFieldKey(parts[0])) {
        const day = parseDayOfWeek(parts[2]);
        if (parts[0] && day) {
          rows.push(
            mapRawRecord({
              courseCode: parts[0],
              courseName: parts[1],
              dayOfWeek: parts[2],
              periods: parts[3],
              room: parts[4] || 'Chưa rõ',
              lecturer: parts[5] || '',
            })
          );
          continue;
        }
      }
    }

    // Fallback: khớp mẫu dòng dạng "MA_MON  Ten mon  Thu 2  Tiet 1-3  Phong B1.02"
    const match = line.match(
      /^([A-Z0-9_-]{3,15})\s+(.+?)\s+(Thứ\s*[2-7]|Thu\s*[2-7]|CN|Chủ\s*nhật)\s+(?:Tiết|Tiet)?\s*(\d+\s*[-–]\s*\d+|\d+)\s+([A-Za-z0-9._-]+)(?:\s+(.*))?$/i
    );
    if (match) {
      rows.push(
        mapRawRecord({
          courseCode: match[1],
          courseName: match[2],
          dayOfWeek: match[3],
          periods: match[4],
          room: match[5],
          lecturer: match[6] || '',
        })
      );
    }
  }

  if (rows.length === 0) {
    throw badRequest(
      'File PDF chưa khớp cấu trúc bảng/dòng TKB được hỗ trợ. Hãy thử file CSV/Excel hoặc chờ bổ sung adapter riêng cho mẫu PDF của trường bạn.'
    );
  }

  return rows;
}
