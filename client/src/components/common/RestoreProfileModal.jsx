import React from 'react';
import { RotateCcw, PlusCircle, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

function formatDateTime(isoString) {
  if (!isoString) return 'Không rõ';
  return new Date(isoString).toLocaleString('vi-VN');
}

/**
 * Modal cho phép sinh viên chọn "Khôi phục hồ sơ cũ" hoặc "Tạo hồ sơ mới"
 * khi quay lại một trường đại học đã từng có hồ sơ Archived.
 */
export function RestoreProfileModal({
  university,
  archivedProfiles,
  isSubmitting,
  onRestore,
  onCreateNew,
  onClose,
}) {
  if (!university) return null;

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
      aria-labelledby="restore-modal-title"
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div className="card-header">
          <div>
            <h2 id="restore-modal-title" className="card-title">
              Đã tìm thấy hồ sơ cũ tại {university.code}
            </h2>
            <p className="card-subtitle">
              Bạn từng sử dụng {university.name}. Hãy chọn khôi phục hồ sơ đã lưu trữ hoặc tạo hồ sơ mới.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại"
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
          {archivedProfiles.map((profile) => (
            <div
              key={profile.id}
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-page)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong>{profile.profileName}</strong>
                  <StatusBadge variant="planned" label="Archived" />
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                  Học kỳ đã lưu: <strong>{profile.currentTerm}</strong>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                  Lưu trữ lúc: {formatDateTime(profile.archivedAt)} • ID: <code>{profile.id.slice(0, 8)}</code>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isSubmitting}
                onClick={() => onRestore(profile.id)}
              >
                <RotateCcw size={14} />
                <span>Khôi phục hồ sơ này</span>
              </button>
            </div>
          ))}
        </div>

        <div
          style={{
            paddingTop: '14px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            Hoặc bắt đầu lại với một hồ sơ trống mới:
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={isSubmitting}
              onClick={onCreateNew}
            >
              <PlusCircle size={14} />
              <span>Tạo hồ sơ mới</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
