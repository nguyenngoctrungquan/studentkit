import path from 'node:path';
import {
  parseCsvSchedule,
  parseExcelSchedule,
  parsePdfSchedule,
} from './parsers.js';

const DEFAULT_PERIOD_TIMES = {
  1: { start: '07:30', end: '08:15' },
  2: { start: '08:15', end: '09:00' },
  3: { start: '09:10', end: '09:55' },
  4: { start: '09:55', end: '10:40' },
  5: { start: '10:50', end: '11:35' },
  6: { start: '13:00', end: '13:45' },
  7: { start: '13:45', end: '14:30' },
  8: { start: '14:40', end: '15:25' },
  9: { start: '15:25', end: '16:10' },
  10: { start: '16:15', end: '17:00' },
};

/**
 * Lớp cơ sở cho University Schedule Adapter.
 * Mọi nguồn dữ liệu (MSSV DEMO, CSV, Excel, PDF hoặc API chính thức tương lai)
 * đều được chuẩn hóa qua lớp này trước khi lưu theo profile_id.
 */
export class BaseScheduleAdapter {
  constructor({
    universityId,
    universityCode,
    sourceStatus = 'requires_auth',
    sourceNote = '',
    periodTimes = DEFAULT_PERIOD_TIMES,
    demoCourses = [],
  }) {
    this.universityId = universityId;
    this.universityCode = universityCode;
    this.sourceStatus = sourceStatus;
    this.sourceNote = sourceNote;
    this.periodTimes = periodTimes;
    this.demoCourses = demoCourses;
  }

  getMetadata() {
    return {
      universityId: this.universityId,
      universityCode: this.universityCode,
      sourceStatus: this.sourceStatus,
      sourceNote: this.sourceNote,
      supportsFileFormats: ['csv', 'xlsx', 'pdf'],
      supportsAutoMssvSync: this.sourceStatus === 'public_api',
    };
  }

  resolveTimesFromPeriods(startPeriod, endPeriod, startTime, endTime) {
    const resolvedStart =
      startTime || this.periodTimes[startPeriod]?.start || '07:30';
    const resolvedEnd =
      endTime || this.periodTimes[endPeriod]?.end || '09:00';
    return { startTime: resolvedStart, endTime: resolvedEnd };
  }

  normalizeItem(raw, { sourceType, isDemo }) {
    if (!raw.courseCode || !raw.courseName || !raw.dayOfWeek) {
      return null;
    }

    const { startTime, endTime } = this.resolveTimesFromPeriods(
      raw.startPeriod,
      raw.endPeriod,
      raw.startTime,
      raw.endTime
    );

    const periodPart =
      raw.startPeriod && raw.endPeriod
        ? `P${raw.startPeriod}-${raw.endPeriod}`
        : `${startTime}-${endTime}`;

    const externalKey = `${raw.courseCode.toUpperCase()}|D${raw.dayOfWeek}|${periodPart}`;

    return {
      externalKey,
      courseCode: raw.courseCode.toUpperCase(),
      courseName: raw.courseName,
      dayOfWeek: raw.dayOfWeek,
      startPeriod: raw.startPeriod || null,
      endPeriod: raw.endPeriod || null,
      startTime,
      endTime,
      room: raw.room || 'Chưa rõ',
      lecturer: raw.lecturer || '',
      startDate: raw.startDate || null,
      endDate: raw.endDate || null,
      sourceType,
      isDemo: Boolean(isDemo),
    };
  }

  /**
   * Tra cứu TKB bằng MSSV.
   * Quy tắc bảo vệ & trung thực dữ liệu:
   * - KHÔNG ghi MSSV vào log hay thông báo trả về.
   * - Nếu cổng trường yêu cầu đăng nhập/CAPTCHA và người dùng không bật chế độ DEMO,
   *   từ chối vượt xác thực và hướng dẫn tải file thủ công.
   */
  async lookupByStudentId(studentId, { useDemo = false } = {}) {
    const cleanId = String(studentId || '').trim();
    if (cleanId.length < 4) {
      const err = new Error('MSSV không hợp lệ (cần tối thiểu 4 ký tự).');
      err.status = 400;
      throw err;
    }

    if (this.sourceStatus !== 'public_api' && !useDemo) {
      return {
        status: 'blocked_auth',
        isDemo: false,
        connectionNote:
          this.sourceNote ||
          `Cổng đào tạo của ${this.universityCode} yêu cầu đăng nhập/xác thực nên không thể tra cứu tự động chỉ bằng MSSV. Bạn có thể tải file TKB xuất từ cổng trường (CSV/Excel/PDF) hoặc chạy thử ở chế độ DEMO.`,
        items: [],
      };
    }

    // Chế độ dữ liệu mẫu DEMO (không gửi request ra ngoài, không lưu MSSV thật)
    const normalized = this.demoCourses
      .map((item) =>
        this.normalizeItem(item, { sourceType: 'demo_mssv', isDemo: true })
      )
      .filter(Boolean);

    return {
      status: 'success',
      isDemo: true,
      connectionNote: `Đang sử dụng dữ liệu mẫu DEMO qua ${this.universityCode} Adapter (chưa kết nối nguồn chính thức của trường).`,
      items: normalized,
    };
  }

  async parseUploadedFile(buffer, originalName) {
    const ext = path.extname(originalName || '').toLowerCase().replace('.', '');
    if (!['csv', 'xlsx', 'pdf'].includes(ext)) {
      const err = new Error('Định dạng file chưa hỗ trợ. Chỉ chấp nhận .csv, .xlsx hoặc .pdf.');
      err.status = 400;
      throw err;
    }

    let rawRows = [];
    if (ext === 'csv') {
      rawRows = parseCsvSchedule(buffer);
    } else if (ext === 'xlsx') {
      rawRows = await parseExcelSchedule(buffer);
    } else if (ext === 'pdf') {
      rawRows = await parsePdfSchedule(buffer);
    }

    const dedupMap = new Map();
    let skippedCount = 0;

    for (const raw of rawRows) {
      const item = this.normalizeItem(raw, {
        sourceType: 'file_upload',
        isDemo: false,
      });
      if (!item) {
        skippedCount += 1;
        continue;
      }
      dedupMap.set(item.externalKey, item);
    }

    const items = Array.from(dedupMap.values());
    if (items.length === 0) {
      const err = new Error(
        'Không tìm thấy dòng lịch học hợp lệ nào trong file tải lên.'
      );
      err.status = 400;
      throw err;
    }

    return {
      status: 'success',
      fileFormat: ext,
      isDemo: false,
      skippedCount,
      connectionNote: `Đã đọc thành công ${items.length} buổi học từ file ${ext.toUpperCase()} qua ${this.universityCode} Adapter${
        skippedCount > 0 ? ` (bỏ qua ${skippedCount} dòng thiếu dữ liệu)` : ''
      }.`,
      items,
    };
  }
}
