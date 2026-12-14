import { BaseScheduleAdapter } from './baseScheduleAdapter.js';

export const utc2Adapter = new BaseScheduleAdapter({
  universityId: 'utc2',
  universityCode: 'UTC2',
  sourceStatus: 'requires_auth',
  sourceNote:
    'Cổng quản lý đào tạo UTC2 yêu cầu đăng nhập sinh viên. Hãy tải file TKB (CSV/Excel/PDF) lên hoặc dùng dữ liệu mẫu DEMO.',
  demoCourses: [
    {
      courseCode: 'UTC2-IT101',
      courseName: 'Cơ sở lập trình (DEMO)',
      dayOfWeek: 3,
      startPeriod: 1,
      endPeriod: 3,
      room: 'C1-304',
      lecturer: 'GV Mẫu UTC2 - A',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'UTC2-MA102',
      courseName: 'Xác suất thống kê (DEMO)',
      dayOfWeek: 5,
      startPeriod: 6,
      endPeriod: 8,
      room: 'D2-105',
      lecturer: 'GV Mẫu UTC2 - B',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
  ],
});
