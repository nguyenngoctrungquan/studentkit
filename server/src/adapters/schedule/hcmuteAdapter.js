import { BaseScheduleAdapter } from './baseScheduleAdapter.js';

export const hcmuteAdapter = new BaseScheduleAdapter({
  universityId: 'hcmute',
  universityCode: 'HCMUTE',
  sourceStatus: 'requires_auth',
  sourceNote:
    'Cổng Online HCMUTE yêu cầu đăng nhập tài khoản sinh viên. Hãy tải file TKB thủ công lên hoặc dùng chế độ dữ liệu DEMO.',
  demoCourses: [
    {
      courseCode: 'INPR130285',
      courseName: 'Nhập môn Lập trình (DEMO)',
      dayOfWeek: 2,
      startPeriod: 1,
      endPeriod: 3,
      room: 'A5-302',
      lecturer: 'GV Mẫu HCMUTE - A',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'PHYS130902',
      courseName: 'Vật lý 1 (DEMO)',
      dayOfWeek: 6,
      startPeriod: 4,
      endPeriod: 5,
      room: 'Khu B-204',
      lecturer: 'GV Mẫu HCMUTE - B',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
  ],
});
