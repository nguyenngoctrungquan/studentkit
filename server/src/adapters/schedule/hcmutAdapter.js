import { BaseScheduleAdapter } from './baseScheduleAdapter.js';

const HCMUT_PERIOD_TIMES = {
  1: { start: '06:00', end: '06:50' },
  2: { start: '07:00', end: '07:50' },
  3: { start: '08:00', end: '08:50' },
  4: { start: '09:00', end: '09:50' },
  5: { start: '10:00', end: '10:50' },
  6: { start: '11:00', end: '11:50' },
  7: { start: '12:00', end: '12:50' },
  8: { start: '13:00', end: '13:50' },
  9: { start: '14:00', end: '14:50' },
  10: { start: '15:00', end: '15:50' },
};

export const hcmutAdapter = new BaseScheduleAdapter({
  universityId: 'hcmut',
  universityCode: 'HCMUT',
  sourceStatus: 'requires_auth',
  sourceNote:
    'Hệ thống MyBK / SSO của HCMUT yêu cầu đăng nhập tài khoản BKNetID. Không thể tự động lấy lịch chỉ bằng MSSV; hãy tải file TKB lên hoặc dùng chế độ DEMO.',
  periodTimes: HCMUT_PERIOD_TIMES,
  demoCourses: [
    {
      courseCode: 'CO1005',
      courseName: 'Nhập môn Điện toán (DEMO)',
      dayOfWeek: 2,
      startPeriod: 2,
      endPeriod: 3,
      room: 'H1-202',
      lecturer: 'GV Mẫu HCMUT - A',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'MT1003',
      courseName: 'Giải tích 1 (DEMO)',
      dayOfWeek: 4,
      startPeriod: 8,
      endPeriod: 9,
      room: 'B4-301',
      lecturer: 'GV Mẫu HCMUT - B',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
  ],
});
