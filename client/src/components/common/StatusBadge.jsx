import React from 'react';

const VARIANT_CONFIG = {
  implemented: {
    className: 'badge badge-implemented',
    defaultLabel: 'Đã triển khai (UI)',
  },
  demo: {
    className: 'badge badge-demo',
    defaultLabel: 'Dữ liệu DEMO',
  },
  planned: {
    className: 'badge badge-planned',
    defaultLabel: 'Chưa kết nối dữ liệu thật',
  },
  info: {
    className: 'badge badge-info',
    defaultLabel: 'Đang hoạt động',
  },
};

/**
 * Huy hiệu hiển thị minh bạch trạng thái từng tính năng/dữ liệu.
 * Giúp tuân thủ Nguyên tắc 10: không đánh đồng dữ liệu DEMO với dữ liệu thật.
 */
export function StatusBadge({ variant = 'info', label }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  return <span className={config.className}>{label || config.defaultLabel}</span>;
}
