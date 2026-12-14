import React, { useState } from 'react';
import { X, Upload, Download, Trash2, FileCheck } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

/**
 * Hộp thoại lưu và quản lý minh chứng cho một hoạt động rèn luyện theo profile_id.
 */
export function EvidenceModal({
  activity,
  isSubmitting,
  onUpload,
  onDownload,
  onDelete,
  onClose,
}) {
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');

  if (!activity) return null;

  const evidences = activity.record?.evidences || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    await onUpload(activity.id, file, note);
    setFile(null);
    setNote('');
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
      <div className="card" style={{ width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Minh chứng hoạt động</h3>
            <p className="card-subtitle">{activity.title}</p>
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

        <div className="notice-box" style={{ marginBottom: '14px', fontSize: '0.82rem' }}>
          Khi nộp minh chứng, trạng thái hoạt động chuyển sang <strong>Chờ xác nhận</strong>. Điểm chỉ trở thành điểm chính thức sau khi có xác nhận của nhà trường.
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
          <div className="form-field">
            <label htmlFor="ev-file">Chọn tệp minh chứng (JPG, PNG, WEBP hoặc PDF, tối đa 5MB)</label>
            <input
              id="ev-file"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="ev-note">Ghi chú minh chứng (tùy chọn)</label>
            <input
              id="ev-note"
              type="text"
              placeholder="VD: Ảnh check-in tại hội trường, giấy chứng nhận tham gia..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting || !file}>
              <Upload size={14} />
              <span>{isSubmitting ? 'Đang tải lên...' : 'Lưu minh chứng'}</span>
            </button>
          </div>
        </form>

        <div>
          <strong style={{ fontSize: '0.88rem' }}>
            Minh chứng đã lưu ({evidences.length})
          </strong>

          {evidences.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: '8px 0 0' }}>
              Chưa có minh chứng nào cho hoạt động này.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
              {evidences.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-page)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.86rem' }}>
                      <FileCheck size={15} color="var(--color-primary)" />
                      <span>{ev.fileName}</span>
                    </div>
                    {ev.note && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {ev.note}
                      </div>
                    )}
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                      Tải lên lúc: {new Date(ev.uploadedAt).toLocaleString('vi-VN')}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <StatusBadge variant="info" label="Riêng tư" />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onDownload(ev.id, ev.fileName)}
                      aria-label={`Tải ${ev.fileName}`}
                    >
                      <Download size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isSubmitting}
                      onClick={() => onDelete(ev.id)}
                      aria-label={`Xóa ${ev.fileName}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
