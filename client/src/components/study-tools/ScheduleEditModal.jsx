import React, { useState, useEffect } from 'react';
import { X, RotateCcw } from 'lucide-react';

const DAY_LABELS = [
  { value: 2, label: 'Thứ 2' },
  { value: 3, label: 'Thứ 3' },
  { value: 4, label: 'Thứ 4' },
  { value: 5, label: 'Thứ 5' },
  { value: 6, label: 'Thứ 6' },
  { value: 7, label: 'Thứ 7' },
  { value: 8, label: 'Chủ nhật' },
];

/**
 * Hộp thoại thêm ghi chú và chỉnh sửa lịch cá nhân mà không làm thay đổi dữ liệu gốc.
 */
export function ScheduleEditModal({ item, isSubmitting, onSave, onResetOriginal, onClose }) {
  const [customNote, setCustomNote] = useState('');
  const [room, setRoom] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(2);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [lecturer, setLecturer] = useState('');

  useEffect(() => {
    if (!item) return;
    setCustomNote(item.customNote || '');
    setRoom(item.effective.room || '');
    setDayOfWeek(item.effective.dayOfWeek || 2);
    setStartTime(item.effective.startTime || '');
    setEndTime(item.effective.endTime || '');
    setLecturer(item.effective.lecturer || '');
  }, [item]);

  if (!item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const overrides = {};
    if (room.trim() && room.trim() !== item.original.room) overrides.room = room.trim();
    if (Number(dayOfWeek) !== item.original.dayOfWeek) overrides.dayOfWeek = Number(dayOfWeek);
    if (startTime.trim() && startTime.trim() !== item.original.startTime) overrides.startTime = startTime.trim();
    if (endTime.trim() && endTime.trim() !== item.original.endTime) overrides.endTime = endTime.trim();
    if (lecturer.trim() !== item.original.lecturer) overrides.lecturer = lecturer.trim();

    onSave(item.id, {
      customNote,
      customOverrides: overrides,
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 60,
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="card" style={{ width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              Ghi chú & Chỉnh sửa cá nhân — {item.original.courseCode}
            </h3>
            <p className="card-subtitle">{item.original.courseName}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        <div className="notice-box" style={{ marginBottom: '14px', fontSize: '0.8rem' }}>
          <strong>Dữ liệu gốc từ nguồn:</strong> Thứ {item.original.dayOfWeek === 8 ? 'CN' : item.original.dayOfWeek} •{' '}
          {item.original.startTime} - {item.original.endTime} • Phòng {item.original.room}
          {item.original.lecturer ? ` • ${item.original.lecturer}` : ''}
          <div style={{ marginTop: 4 }}>
            Các chỉnh sửa bên dưới chỉ áp dụng cho góc nhìn cá nhân, không làm mất dữ liệu gốc khi đồng bộ lại.
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="sch-edit-day">Thứ</label>
              <select
                id="sch-edit-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
              >
                {DAY_LABELS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="sch-edit-room">Phòng học</label>
              <input
                id="sch-edit-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="sch-edit-start">Giờ bắt đầu</label>
              <input
                id="sch-edit-start"
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="sch-edit-end">Giờ kết thúc</label>
              <input
                id="sch-edit-end"
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="sch-edit-lecturer">Giảng viên</label>
            <input
              id="sch-edit-lecturer"
              type="text"
              value={lecturer}
              onChange={(e) => setLecturer(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="sch-edit-note">Ghi chú cá nhân</label>
            <textarea
              id="sch-edit-note"
              rows="3"
              placeholder="VD: Mang laptop, nộp bài tập nhóm tuần 5..."
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isSubmitting}
              onClick={() => onResetOriginal(item.id)}
            >
              <RotateCcw size={14} />
              <span>Khôi phục dữ liệu gốc</span>
            </button>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                Lưu chỉnh sửa cá nhân
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
