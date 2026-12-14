import React, { useState, useEffect } from 'react';
import {
  Building2,
  Calculator,
  Award,
  Calendar,
  BookOpen,
  User,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { TERM_OPTIONS } from '../data/universities';
import { apiClient } from '../services/apiClient';

/**
 * Trang chủ Dashboard (cập nhật Giai đoạn 5):
 * - Đọc GPA tích lũy, Thời khóa biểu, Điểm rèn luyện và Hoạt động sắp tới
 *   trực tiếp từ Backend theo profile_id đang Active.
 */
export function DashboardPage({
  userId,
  activeProfile,
  activeUniversity,
  currentTerm,
  isSubmitting,
  onChangeTerm,
  onNavigateMenu,
  onOpenSelectUniversity,
}) {
  const [gpaData, setGpaData] = useState(null);
  const [scheduleData, setScheduleData] = useState(null);
  const [trainingData, setTrainingData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadProfileWidgets() {
      if (!activeProfile) return;
      try {
        const [gpaRes, schRes, tpRes] = await Promise.all([
          apiClient.getGpaOverview(userId, activeProfile.id),
          apiClient.getScheduleOverview(userId, activeProfile.id),
          apiClient.getTrainingPoints(userId, activeProfile.id, {
            timeFilter: 'upcoming',
          }),
        ]);
        if (!cancelled) {
          setGpaData(gpaRes);
          setScheduleData(schRes);
          setTrainingData(tpRes);
        }
      } catch {
        // Giữ khung Dashboard không sập trang nếu mất kết nối tạm thời
      }
    }
    loadProfileWidgets();
    return () => {
      cancelled = true;
    };
  }, [userId, activeProfile]);

  const gpaSummary = gpaData?.summary;
  const hasRealGrades = (gpaSummary?.courseCount || 0) > 0;

  const scheduleItems = (scheduleData?.items || []).filter((i) => !i.isHidden);
  const hasAnyDemoSchedule = scheduleItems.some((i) => i.isDemo);

  const trainingSummary = trainingData?.summary;
  const upcomingActivities = (trainingData?.activities || []).slice(0, 3);

  const shortcuts = [
    {
      id: 'study-tools',
      title: 'Công cụ học tập',
      desc: 'Tính GPA & Thời khóa biểu',
      icon: Calculator,
    },
    {
      id: 'study-hub',
      title: 'Kho học tập',
      desc: 'Tài liệu theo Khoa/Ngành/Môn',
      icon: BookOpen,
    },
    {
      id: 'training-points',
      title: 'Điểm rèn luyện',
      desc: 'Hoạt động & Minh chứng',
      icon: Award,
    },
    {
      id: 'account',
      title: 'Tài khoản & Hồ sơ trường',
      desc: 'Quản lý Active / Archived',
      icon: User,
    },
  ];

  return (
    <div>
      {/* Banner trường đang hoạt động */}
      <section className="page-banner">
        <div>
          <div style={{ marginBottom: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge variant="implemented" label="Hồ sơ trường Active" />
            <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.18)', color: '#ffffff' }}>
              {activeProfile.profileName} • ID: {activeProfile.id.slice(0, 8)}
            </span>
          </div>
          <h2>{activeUniversity.name}</h2>
          <p>
            Dữ liệu GPA, Thời khóa biểu, Điểm rèn luyện và Học kỳ đang gắn với hồ sơ {activeProfile.profileName}. Không yêu cầu nhập ngành học để sử dụng Dashboard.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onOpenSelectUniversity}
        >
          Đổi trường khác
        </button>
      </section>

      {/* 4 thẻ chỉ số tổng quan */}
      <section className="stats-grid" aria-label="Tổng quan học tập">
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Trường đang sử dụng</span>
            <Building2 size={18} color="var(--color-primary)" />
          </div>
          <div className="stat-value" style={{ fontSize: '1.25rem' }}>
            {activeUniversity.code}
          </div>
          <div className="stat-meta">{activeProfile.profileName}</div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">GPA tích lũy</span>
            <StatusBadge
              variant={hasRealGrades ? 'implemented' : 'planned'}
              label={hasRealGrades ? 'Theo hồ sơ' : 'Chưa có môn'}
            />
          </div>
          <div className="stat-value">
            {hasRealGrades
              ? `${gpaSummary.cumulativeGpa4.toFixed(2)} / 4.00`
              : '0.00 / 4.00'}
          </div>
          <div className="stat-meta">
            {hasRealGrades
              ? `${gpaSummary.courseCount} môn • ${gpaSummary.totalCredits} tín chỉ`
              : 'Vào Công cụ học tập -> Tính GPA để thêm môn học'}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Điểm rèn luyện</span>
            <StatusBadge
              variant={trainingSummary?.hasConfirmedOfficialPoints ? 'implemented' : 'demo'}
              label={trainingSummary?.hasConfirmedOfficialPoints ? 'Đã xác nhận' : 'Dự kiến'}
            />
          </div>
          <div className="stat-value" style={{ fontSize: '1.25rem' }}>
            {trainingSummary ? `${trainingSummary.expectedParticipated} điểm` : '0 điểm'}
          </div>
          <div className="stat-meta">
            {trainingSummary?.hasConfirmedOfficialPoints
              ? `Chính thức: ${trainingSummary.confirmedOfficialPoints} điểm`
              : 'Chưa có xác nhận từ trường'}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Học kỳ hiện tại</span>
            <Clock size={18} color="var(--color-primary)" />
          </div>
          <div className="stat-value" style={{ fontSize: '1.05rem' }}>
            {currentTerm}
          </div>
          <div className="term-selector-inline">
            <select
              aria-label="Thiết lập học kỳ hiện tại"
              value={currentTerm}
              disabled={isSubmitting}
              onChange={(e) => onChangeTerm(e.target.value)}
            >
              {TERM_OPTIONS.map((term) => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Lưới Thời khóa biểu + Hoạt động sắp tới */}
      <section className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Thời khóa biểu của hồ sơ</h3>
              <p className="card-subtitle">
                {scheduleData?.lastSync
                  ? `Đồng bộ gần nhất: ${new Date(scheduleData.lastSync.syncedAt).toLocaleString('vi-VN')}`
                  : `Chưa đồng bộ TKB cho ${activeProfile.profileName}`}
              </p>
            </div>
            {scheduleItems.length === 0 ? (
              <StatusBadge variant="planned" label="Chưa có lịch" />
            ) : hasAnyDemoSchedule ? (
              <StatusBadge variant="demo" label="Có dữ liệu DEMO" />
            ) : (
              <StatusBadge variant="implemented" label="Từ file đã nhập" />
            )}
          </div>

          {scheduleItems.length === 0 ? (
            <div className="notice-box" style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' }}>
              <span>
                Hồ sơ này chưa có thời khóa biểu. Hãy vào <strong>Công cụ học tập</strong> để tra cứu (DEMO) hoặc tải lên file TKB (CSV/Excel/PDF).
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigateMenu('study-tools')}
              >
                Mở Thời khóa biểu
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>Lịch học</th>
                    <th>Phòng</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.original.courseCode}</strong>
                      </td>
                      <td>
                        <div>{item.effective.courseName}</div>
                        {item.effective.lecturer && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            {item.effective.lecturer}
                          </div>
                        )}
                      </td>
                      <td>
                        <div>
                          {item.effective.dayOfWeek === 8
                            ? 'Chủ nhật'
                            : `Thứ ${item.effective.dayOfWeek}`}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                          {item.effective.startTime} - {item.effective.endTime}
                        </div>
                      </td>
                      <td>{item.effective.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Hoạt động sắp tới</h3>
              <p className="card-subtitle">
                Hoạt động của {activeUniversity.code} và liên trường
              </p>
            </div>
            <StatusBadge variant="demo" label="Dữ liệu DEMO" />
          </div>

          {upcomingActivities.length === 0 ? (
            <div className="notice-box">Chưa có hoạt động sắp tới.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {upcomingActivities.map((act) => (
                <div
                  key={act.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-page)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '4px' }}>
                    {act.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                    <Calendar size={13} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                    {new Date(act.startAt).toLocaleString('vi-VN')}
                  </div>
                  <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-info">{act.category}</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                      +{act.expectedPoints} điểm dự kiến
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lối tắt đến các chức năng chính */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Lối tắt chức năng chính</h3>
            <p className="card-subtitle">
              Điều hướng nhanh tới 4 phân hệ của StudentKit
            </p>
          </div>
          <StatusBadge variant="implemented" label="Điều hướng hoạt động" />
        </div>

        <div className="shortcuts-grid">
          {shortcuts.map((sc) => {
            const Icon = sc.icon;
            return (
              <button
                key={sc.id}
                type="button"
                className="shortcut-card"
                onClick={() => onNavigateMenu(sc.id)}
              >
                <span className="shortcut-icon">
                  <Icon size={20} />
                </span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.94rem', color: 'var(--color-text-main)' }}>
                    {sc.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                    {sc.desc}
                  </div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                  Mở mục này <ArrowRight size={14} />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
