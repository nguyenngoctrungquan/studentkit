import React from 'react';
import { StatusBadge } from './StatusBadge';

/**
 * Khung mô tả lộ trình cho các chức năng sẽ xây dựng ở giai đoạn sau.
 */
export function FeaturePlaceholder({
  title,
  stageLabel,
  description,
  plannedItems = [],
  note,
  onBackToDashboard,
}) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{description}</p>
        </div>
        <StatusBadge variant="planned" label={stageLabel} />
      </div>

      {note && (
        <div className="notice-box" style={{ marginBottom: '16px' }}>
          {note}
        </div>
      )}

      <div style={{ marginBottom: '18px' }}>
        <strong style={{ fontSize: '0.9rem' }}>
          Các hạng mục dự kiến triển khai:
        </strong>
        <ul style={{ margin: '8px 0 0', paddingLeft: '20px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          {plannedItems.map((item) => (
            <li key={item} style={{ marginBottom: '4px' }}>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="btn btn-soft" onClick={onBackToDashboard}>
        Quay lại Trang chủ (Dashboard)
      </button>
    </div>
  );
}
