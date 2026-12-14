import React, { useState } from 'react';
import { Calendar, Calculator } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { GpaPanel } from '../components/study-tools/GpaPanel';
import { SchedulePanel } from '../components/study-tools/SchedulePanel';

/**
 * Trang Công cụ học tập (Giai đoạn 3):
 * - Tab 1: Thời khóa biểu (MSSV DEMO / File Upload CSV, Excel, PDF + Lịch tuần/tháng + Ghi chú cá nhân)
 * - Tab 2: Tính GPA (Theo trọng số tín chỉ + Bảng quy đổi điểm cấu hình riêng theo trường)
 */
export function StudyToolsPage({
  userId,
  activeProfile,
  activeUniversity,
  initialTab = 'schedule',
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 className="card-title">
                Công cụ học tập — {activeUniversity.code}
              </h2>
              <StatusBadge variant="implemented" label="Giai đoạn 3 • Đã triển khai" />
            </div>
            <p className="card-subtitle">
              Hồ sơ: <strong>{activeProfile.profileName}</strong> • Hoạt động độc lập, không yêu cầu nhập ngành học.
            </p>
          </div>

          <div className="tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'schedule'}
              className={`tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
              onClick={() => setActiveTab('schedule')}
            >
              <Calendar size={16} />
              <span>Thời khóa biểu</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'gpa'}
              className={`tab-btn ${activeTab === 'gpa' ? 'active' : ''}`}
              onClick={() => setActiveTab('gpa')}
            >
              <Calculator size={16} />
              <span>Tính GPA</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'gpa' ? (
        <GpaPanel
          userId={userId}
          activeProfile={activeProfile}
          activeUniversity={activeUniversity}
        />
      ) : (
        <SchedulePanel
          userId={userId}
          activeProfile={activeProfile}
          activeUniversity={activeUniversity}
        />
      )}
    </div>
  );
}
