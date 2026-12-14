import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Upload,
  RefreshCw,
  Download,
  Pencil,
  Trash2,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { StatusBadge } from '../common/StatusBadge';
import { ScheduleEditModal } from './ScheduleEditModal';

const WEEKDAYS = [
  { day: 2, label: 'Thứ 2' },
  { day: 3, label: 'Thứ 3' },
  { day: 4, label: 'Thứ 4' },
  { day: 5, label: 'Thứ 5' },
  { day: 6, label: 'Thứ 6' },
  { day: 7, label: 'Thứ 7' },
  { day: 8, label: 'Chủ nhật' },
];

function formatDateTime(iso) {
  if (!iso) return 'Chưa từng đồng bộ';
  return new Date(iso).toLocaleString('vi-VN');
}

function jsDayToVnDay(jsDay) {
  return jsDay === 0 ? 8 : jsDay + 1;
}

function buildMonthCells(year, monthIndex, items) {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const offset = (firstDay.getDay() + 6) % 7; // Thứ 2 đứng đầu tuần

  const cells = [];
  for (let i = 0; i < offset; i += 1) {
    cells.push({ empty: true, key: `empty-start-${i}` });
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const dateObj = new Date(year, monthIndex, dayNum);
    const vnDay = jsDayToVnDay(dateObj.getDay());
    const isoDate = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

    const dayItems = items.filter((item) => {
      if (item.effective.dayOfWeek !== vnDay) return false;
      const startDate = item.original.startDate;
      const endDate = item.original.endDate;
      if (startDate && isoDate < startDate) return false;
      if (endDate && isoDate > endDate) return false;
      return true;
    });

    cells.push({
      empty: false,
      key: isoDate,
      dayNum,
      dayItems,
    });
  }

  return cells;
}

/**
 * Phân hệ Thời khóa biểu (Giai đoạn 3).
 * - Tách riêng University Adapter theo từng trường.
 * - Hỗ trợ tra cứu MSSV (DEMO nếu chưa có nguồn thật, chặn nếu yêu cầu xác thực) và tải file CSV/Excel/PDF.
 * - Hiển thị theo Tuần, Tháng, Danh sách; cho phép ghi chú & sửa cá nhân không đè dữ liệu gốc.
 */
export function SchedulePanel({ userId, activeProfile, activeUniversity }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [studentId, setStudentId] = useState(
    activeProfile?.studentCode || 'DEMO2026001'
  );
  const [useDemoMssv, setUseDemoMssv] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);

  const [viewMode, setViewMode] = useState('week'); // 'week' | 'month' | 'list'
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  });
  const [editingItem, setEditingItem] = useState(null);

  const loadSchedules = useCallback(async () => {
    if (!activeProfile) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getScheduleOverview(userId, activeProfile.id);
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể tải thời khóa biểu.');
    } finally {
      setLoading(false);
    }
  }, [userId, activeProfile]);

  useEffect(() => {
    loadSchedules();
    setEditingItem(null);
    setStatusMessage('');
    setStudentId(activeProfile?.studentCode || 'DEMO2026001');
  }, [loadSchedules, activeProfile?.studentCode]);

  const handleMssvLookup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setStatusMessage('');
    try {
      const res = await apiClient.lookupScheduleByMssv(userId, activeProfile.id, {
        studentId,
        useDemo: useDemoMssv,
      });
      setData(res);
      setStatusMessage(res.connectionNote || '');
    } catch (err) {
      setError(err.message || 'Không thể tra cứu thời khóa biểu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Vui lòng chọn file .csv, .xlsx hoặc .pdf trước khi tải lên.');
      return;
    }

    setSubmitting(true);
    setError('');
    setStatusMessage('');
    try {
      const res = await apiClient.uploadScheduleFile(
        userId,
        activeProfile.id,
        selectedFile
      );
      setData(res);
      setStatusMessage(res.connectionNote || '');
      setSelectedFile(null);
    } catch (err) {
      setError(err.message || 'Không đọc được file thời khóa biểu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCustom = async (scheduleId, payload) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.updateScheduleCustom(
        userId,
        activeProfile.id,
        scheduleId,
        payload
      );
      setData((prev) => ({ ...prev, ...res }));
      setEditingItem(null);
    } catch (err) {
      setError(err.message || 'Không lưu được chỉnh sửa cá nhân.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetOriginal = async (scheduleId) => {
    await handleSaveCustom(scheduleId, {
      customNote: '',
      resetOverrides: true,
    });
  };

  const handleDeleteItem = async (scheduleId) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.deleteScheduleItem(
        userId,
        activeProfile.id,
        scheduleId
      );
      setData((prev) => ({ ...prev, ...res }));
    } catch (err) {
      setError(err.message || 'Không xóa được buổi học.');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleItems = useMemo(
    () => (data?.items || []).filter((item) => !item.isHidden),
    [data]
  );

  const monthCells = useMemo(
    () => buildMonthCells(monthCursor.year, monthCursor.monthIndex, visibleItems),
    [monthCursor, visibleItems]
  );

  if (loading && !data) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>Đang tải dữ liệu Thời khóa biểu...</p>
      </div>
    );
  }

  const adapter = data?.adapterMetadata;
  const lastSync = data?.lastSync;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Trạng thái Adapter & Đồng bộ gần nhất */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              Trạng thái kết nối Thời khóa biểu — {activeUniversity.code} Adapter
            </h3>
            <p className="card-subtitle">{adapter?.sourceNote}</p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge
              variant={adapter?.supportsAutoMssvSync ? 'implemented' : 'planned'}
              label={
                adapter?.supportsAutoMssvSync
                  ? 'API trường khả dụng'
                  : 'Cổng trường yêu cầu xác thực'
              }
            />
            {lastSync && (
              <StatusBadge
                variant={lastSync.isDemo ? 'demo' : lastSync.status === 'success' ? 'implemented' : 'planned'}
                label={
                  lastSync.isDemo
                    ? 'Nguồn gần nhất: DEMO'
                    : lastSync.sourceType === 'file_upload'
                      ? `Nguồn: File ${String(lastSync.fileFormat || '').toUpperCase()}`
                      : 'Đã kiểm tra nguồn'
                }
              />
            )}
          </div>
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
          <strong>Đồng bộ gần nhất:</strong> {formatDateTime(lastSync?.syncedAt)}
          {lastSync?.connectionNote ? ` — ${lastSync.connectionNote}` : ''}
        </div>
      </div>

      {error && (
        <div
          className="notice-box"
          style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
        >
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="notice-box">{statusMessage}</div>
      )}

      {/* Hai phương án nhập/đồng bộ TKB */}
      <div className="dashboard-grid" style={{ marginBottom: 0 }}>
        {/* Phương án 1: Tra cứu MSSV */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">1. Tra cứu / Đồng bộ qua MSSV</h3>
              <p className="card-subtitle">
                Sử dụng Adapter riêng của {activeUniversity.code}
              </p>
            </div>
            <StatusBadge variant="demo" label="Hỗ trợ DEMO" />
          </div>

          <form onSubmit={handleMssvLookup} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-field">
              <label htmlFor="tkb-mssv">Mã số sinh viên (MSSV)</label>
              <input
                id="tkb-mssv"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="VD: DEMO2026001"
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useDemoMssv}
                onChange={(e) => setUseDemoMssv(e.target.checked)}
              />
              <span>
                Bật chế độ dữ liệu mẫu <strong>DEMO</strong> (tắt tùy chọn này để kiểm tra phản hồi khi cổng trường chặn xác thực)
              </span>
            </label>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Bảo vệ thông tin: Không dùng MSSV thật để thử nghiệm công khai. Hệ thống không ghi MSSV vào log máy chủ.
              </span>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <RefreshCw size={15} />
                <span>{submitting ? 'Đang xử lý...' : 'Tra cứu / Đồng bộ lại'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Phương án 2: Tải file thủ công */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">2. Tải file TKB thủ công (CSV / Excel / PDF)</h3>
              <p className="card-subtitle">
                Dùng khi cổng trường yêu cầu đăng nhập hoặc bạn muốn nhập file xuất từ cổng trường.
              </p>
            </div>
            <StatusBadge variant="implemented" label="CSV • XLSX • PDF" />
          </div>

          <form onSubmit={handleFileUpload} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-field">
              <label htmlFor="tkb-file">Chọn file thời khóa biểu (.csv, .xlsx, .pdf)</label>
              <input
                id="tkb-file"
                type="file"
                accept=".csv,.xlsx,.pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Upload size={15} />
                <span>Đọc file & Cập nhật TKB</span>
              </button>

              <button
                type="button"
                className="btn btn-soft"
                onClick={() =>
                  apiClient
                    .downloadSampleScheduleCsv(
                      userId,
                      activeProfile.id,
                      activeUniversity.code
                    )
                    .catch((err) => setError(err.message))
                }
              >
                <Download size={15} />
                <span>Tải file CSV mẫu DEMO</span>
              </button>
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              File tải lên chỉ được đọc trong RAM để trích xuất lịch học của riêng <code>{activeProfile.profileName}</code>, không công khai cho tài khoản khác.
            </div>
          </form>
        </div>
      </div>

      {/* Khu vực hiển thị lịch: Tuần / Tháng / Danh sách */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              Thời khóa biểu cá nhân ({visibleItems.length} buổi học)
            </h3>
            <p className="card-subtitle">
              Bấm vào từng môn để thêm ghi chú hoặc chỉnh sửa cá nhân mà không làm hỏng dữ liệu gốc.
            </p>
          </div>

          <div className="tabs-bar" role="tablist">
            <button
              type="button"
              className={`tab-btn ${viewMode === 'week' ? 'active' : ''}`}
              onClick={() => setViewMode('week')}
            >
              Theo tuần
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'month' ? 'active' : ''}`}
              onClick={() => setViewMode('month')}
            >
              Theo tháng
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              Bảng chi tiết
            </button>
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="notice-box">
            Chưa có dữ liệu thời khóa biểu trong hồ sơ {activeProfile.profileName}. Bạn có thể bấm <strong>Tra cứu / Đồng bộ lại</strong> ở chế độ DEMO hoặc tải lên file CSV/Excel/PDF ở phía trên.
          </div>
        ) : viewMode === 'week' ? (
          <div className="week-grid">
            {WEEKDAYS.map((wd) => {
              const dayItems = visibleItems.filter(
                (i) => i.effective.dayOfWeek === wd.day
              );
              return (
                <div key={wd.day} className="week-day-col">
                  <div className="week-day-title">{wd.label}</div>
                  {dayItems.length === 0 ? (
                    <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                      Trống
                    </div>
                  ) : (
                    dayItems.map((item) => (
                      <div key={item.id} className="schedule-card-item">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, alignItems: 'center' }}>
                          <strong>{item.original.courseCode}</strong>
                          {item.isDemo && (
                            <StatusBadge variant="demo" label="DEMO" />
                          )}
                        </div>
                        <div style={{ fontWeight: 600 }}>{item.effective.courseName}</div>
                        <div style={{ color: 'var(--color-text-secondary)' }}>
                          {item.effective.startTime} - {item.effective.endTime}
                          {item.original.startPeriod
                            ? ` (Tiết ${item.original.startPeriod}-${item.original.endPeriod})`
                            : ''}
                        </div>
                        <div>Phòng: <strong>{item.effective.room}</strong></div>
                        {item.effective.lecturer && (
                          <div style={{ color: 'var(--color-text-muted)' }}>
                            GV: {item.effective.lecturer}
                          </div>
                        )}
                        {item.customNote && (
                          <div
                            style={{
                              padding: '4px 6px',
                              borderRadius: 4,
                              backgroundColor: '#fffbeb',
                              color: '#92400e',
                              fontSize: '0.74rem',
                            }}
                          >
                            Ghi chú: {item.customNote}
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                          {item.hasCustomEdits ? (
                            <span style={{ fontSize: '0.7rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                              Đã tùy chỉnh
                            </span>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            style={{ padding: '3px 8px', fontSize: '0.74rem' }}
                            onClick={() => setEditingItem(item)}
                          >
                            <Pencil size={12} />
                            <span>Sửa / Ghi chú</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        ) : viewMode === 'month' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setMonthCursor((prev) => {
                    const d = new Date(prev.year, prev.monthIndex - 1, 1);
                    return { year: d.getFullYear(), monthIndex: d.getMonth() };
                  })
                }
              >
                <ChevronLeft size={15} />
                <span>Tháng trước</span>
              </button>

              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CalendarIcon size={16} color="var(--color-primary)" />
                Tháng {monthCursor.monthIndex + 1} / {monthCursor.year}
              </strong>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setMonthCursor((prev) => {
                    const d = new Date(prev.year, prev.monthIndex + 1, 1);
                    return { year: d.getFullYear(), monthIndex: d.getMonth() };
                  })
                }
              >
                <span>Tháng sau</span>
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="month-grid">
              {WEEKDAYS.map((wd) => (
                <div key={wd.day} className="month-weekday-head">
                  {wd.label}
                </div>
              ))}
              {monthCells.map((cell) =>
                cell.empty ? (
                  <div key={cell.key} className="month-cell is-empty" />
                ) : (
                  <div key={cell.key} className="month-cell">
                    <div className="month-day-num">{cell.dayNum}</div>
                    {cell.dayItems.map((item) => (
                      <button
                        key={`${cell.key}-${item.id}`}
                        type="button"
                        className="month-chip"
                        style={{ border: 'none', textAlign: 'left' }}
                        title={`${item.original.courseCode} • ${item.effective.startTime} • Phòng ${item.effective.room}`}
                        onClick={() => setEditingItem(item)}
                      >
                        {item.original.courseCode} ({item.effective.startTime})
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Môn học</th>
                  <th>Thứ / Giờ</th>
                  <th>Phòng / GV</th>
                  <th>Thời gian học phần</th>
                  <th>Nguồn & Ghi chú</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.original.courseCode}</strong>
                      <div>{item.effective.courseName}</div>
                    </td>
                    <td>
                      <div>
                        {item.effective.dayOfWeek === 8
                          ? 'Chủ nhật'
                          : `Thứ ${item.effective.dayOfWeek}`}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {item.effective.startTime} - {item.effective.endTime}
                      </div>
                    </td>
                    <td>
                      <div>Phòng: {item.effective.room}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {item.effective.lecturer || 'Chưa rõ GV'}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {item.original.startDate || item.original.endDate
                        ? `${item.original.startDate || '?'} → ${item.original.endDate || '?'}`
                        : 'Chưa ghi ngày'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <StatusBadge
                          variant={item.isDemo ? 'demo' : 'implemented'}
                          label={item.isDemo ? 'DEMO' : 'File tải lên'}
                        />
                        {item.hasCustomEdits && (
                          <StatusBadge variant="info" label="Đã chỉnh cá nhân" />
                        )}
                      </div>
                      {item.customNote && (
                        <div style={{ fontSize: '0.78rem', color: '#92400e' }}>
                          {item.customNote}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingItem(item)}
                          aria-label={`Chỉnh sửa ${item.original.courseCode}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={submitting}
                          onClick={() => handleDeleteItem(item.id)}
                          aria-label={`Xóa ${item.original.courseCode}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ScheduleEditModal
        item={editingItem}
        isSubmitting={submitting}
        onSave={handleSaveCustom}
        onResetOriginal={handleResetOriginal}
        onClose={() => setEditingItem(null)}
      />
    </div>
  );
}
