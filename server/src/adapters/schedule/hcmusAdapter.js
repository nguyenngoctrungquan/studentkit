import { BaseScheduleAdapter } from './baseScheduleAdapter.js';

export const hcmusAdapter = new BaseScheduleAdapter({
  universityId: 'hcmus',
  universityCode: 'HCMUS',
  sourceStatus: 'requires_auth',
  sourceNote:
    'Cổng sinh viên HCMUS yêu cầu xác thực tài khoản và/hoặc CAPTCHA. Hãy xuất file TKB từ portal rồi tải lên hoặc chạy thử chế độ DEMO.',
  demoCourses: [
    {
      courseCode: 'CSC10001',
      courseName: 'Nhập môn Lập trình (DEMO)',
      dayOfWeek: 3,
      startPeriod: 1,
      endPeriod: 3,
      room: 'F201',
      lecturer: 'GV Mẫu HCMUS - A',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'MTH00030',
      courseName: 'Đại số tuyến tính (DEMO)',
      dayOfWeek: 5,
      startPeriod: 4,
      endPeriod: 5,
      room: 'E104',
      lecturer: 'GV Mẫu HCMUS - B',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
  ],
});
