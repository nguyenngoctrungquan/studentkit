import { BaseScheduleAdapter } from './baseScheduleAdapter.js';

export const uitAdapter = new BaseScheduleAdapter({
  universityId: 'uit',
  universityCode: 'UIT',
  sourceStatus: 'requires_auth',
  sourceNote:
    'Cổng thông tin đào tạo UIT yêu cầu đăng nhập tài khoản sinh viên, không có API công khai chỉ dùng MSSV. Hãy tải file TKB xuất từ cổng trường hoặc bật chế độ dữ liệu DEMO.',
  demoCourses: [
    {
      courseCode: 'IT001',
      courseName: 'Nhập môn Lập trình (DEMO)',
      dayOfWeek: 2,
      startPeriod: 1,
      endPeriod: 3,
      room: 'B1.02',
      lecturer: 'GV Mẫu UIT - A',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'IT004',
      courseName: 'Cơ sở dữ liệu (DEMO)',
      dayOfWeek: 4,
      startPeriod: 6,
      endPeriod: 8,
      room: 'C2.10',
      lecturer: 'GV Mẫu UIT - B',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
    {
      courseCode: 'SS004',
      courseName: 'Kỹ năng nghề nghiệp (DEMO)',
      dayOfWeek: 6,
      startPeriod: 2,
      endPeriod: 4,
      room: 'E3.2',
      lecturer: 'GV Mẫu UIT - C',
      startDate: '2026-09-07',
      endDate: '2026-12-26',
    },
  ],
});
