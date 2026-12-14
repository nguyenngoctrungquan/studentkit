/**
 * Danh sách trường đại học khởi tạo cho Giai đoạn 1.
 * Ghi chú dữ liệu:
 * - Ở Giai đoạn 1, danh sách trường và số liệu trên Dashboard là dữ liệu DEMO cục bộ
 *   để kiểm thử giao diện đa trường, chưa kết nối API/Database thật (sẽ nối ở Giai đoạn 2+).
 */
export const UNIVERSITIES = [
  {
    id: 'uit',
    code: 'UIT',
    name: 'Trường Đại học Công nghệ Thông tin - ĐHQG TP.HCM',
    shortName: 'ĐH CNTT (UIT)',
    city: 'TP. Hồ Chí Minh',
    system: 'ĐHQG TP.HCM',
    dataStatus: 'DEMO',
    scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    searchKeywords: 'uit cntt cong nghe thong tin dhqg hcm thu duc',
  },
  {
    id: 'hcmus',
    code: 'HCMUS',
    name: 'Trường Đại học Khoa học Tự nhiên - ĐHQG TP.HCM',
    shortName: 'ĐH KHTN (HCMUS)',
    city: 'TP. Hồ Chí Minh',
    system: 'ĐHQG TP.HCM',
    dataStatus: 'DEMO',
    scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    searchKeywords: 'hcmus khtn khoa hoc tu nhien dhqg hcm',
  },
  {
    id: 'hcmut',
    code: 'HCMUT',
    name: 'Trường Đại học Bách khoa - ĐHQG TP.HCM',
    shortName: 'ĐH Bách khoa (HCMUT)',
    city: 'TP. Hồ Chí Minh',
    system: 'ĐHQG TP.HCM',
    dataStatus: 'DEMO',
    scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    searchKeywords: 'hcmut bach khoa bk dhqg hcm',
  },
  {
    id: 'utc2',
    code: 'UTC2',
    name: 'Phân hiệu Trường Đại học Giao thông Vận tải tại TP.HCM',
    shortName: 'ĐH GTVT Phân hiệu TP.HCM (UTC2)',
    city: 'TP. Hồ Chí Minh',
    system: 'Bộ GD&ĐT',
    dataStatus: 'DEMO',
    scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    searchKeywords: 'utc2 gtvt giao thong van tai phan hieu thu duc',
  },
  {
    id: 'hcmute',
    code: 'HCMUTE',
    name: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM',
    shortName: 'ĐH SPKT TP.HCM (HCMUTE)',
    city: 'TP. Hồ Chí Minh',
    system: 'Bộ GD&ĐT',
    dataStatus: 'DEMO',
    scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    searchKeywords: 'ute hcmute spkt su pham ky thuat thu duc',
  },
];

/**
 * Các lựa chọn học kỳ mẫu để sinh viên tự thiết lập trên Dashboard (không bắt buộc).
 */
export const TERM_OPTIONS = [
  'Chưa thiết lập',
  'Học kỳ 1 (2026 - 2027)',
  'Học kỳ 2 (2026 - 2027)',
  'Học kỳ Hè (2026 - 2027)',
];

/**
 * Dữ liệu DEMO hiển thị trên Dashboard ở Giai đoạn 1.
 * Toàn bộ dữ liệu này được gắn cờ isDemo: true để phân biệt với dữ liệu thật.
 */
export function getDemoDashboardData(university) {
  const code = university?.code || 'DEMO';

  return {
    isDemo: true,
    gpa: {
      value: '3.42 / 4.00',
      credits: 45,
      note: `Số liệu mẫu DEMO — Bảng quy đổi riêng của ${code} sẽ cấu hình ở GĐ3`,
    },
    trainingPoints: {
      expectedScore: '78 điểm (Dự kiến)',
      officialStatus: 'Chưa có xác nhận từ trường',
    },
    schedules: [
      {
        id: 'demo-sch-1',
        courseCode: `${code}-DEMO101`,
        courseName: 'Nhập môn Lập trình (Mẫu)',
        day: 'Thứ 2',
        time: 'Tiết 1 - 3 (07:30 - 10:00)',
        room: 'B1.02 (DEMO)',
        lecturer: 'Giảng viên mẫu A',
      },
      {
        id: 'demo-sch-2',
        courseCode: `${code}-DEMO204`,
        courseName: 'Cơ sở dữ liệu (Mẫu)',
        day: 'Thứ 4',
        time: 'Tiết 6 - 8 (13:00 - 15:30)',
        room: 'C2.10 (DEMO)',
        lecturer: 'Giảng viên mẫu B',
      },
      {
        id: 'demo-sch-3',
        courseCode: `${code}-DEMO305`,
        courseName: 'Mạng máy tính (Mẫu)',
        day: 'Thứ 6',
        time: 'Tiết 2 - 4 (08:20 - 10:50)',
        room: 'A3.04 (DEMO)',
        lecturer: 'Giảng viên mẫu C',
      },
    ],
    upcomingActivities: [
      {
        id: 'demo-act-1',
        title: `Ngày hội việc làm sinh viên ${code} (DEMO)`,
        time: '12/12/2026 • 08:00',
        category: 'Học thuật / Hướng nghiệp',
        expectedPoints: '+5 điểm dự kiến',
      },
      {
        id: 'demo-act-2',
        title: `Tập huấn kỹ năng nghiên cứu khoa học (DEMO)`,
        time: '18/12/2026 • 14:00',
        category: 'Nghiên cứu',
        expectedPoints: '+4 điểm dự kiến',
      },
    ],
  };
}
