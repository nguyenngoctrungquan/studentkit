import React from 'react';
import {
  Home,
  BookOpen,
  Calculator,
  Award,
  User,
  GraduationCap,
  X,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

/**
 * 5 mục menu chính theo thiết kế tại Mục 5 của Master Prompt.
 */
export const MAIN_MENU_ITEMS = [
  { id: 'dashboard', label: 'Trang chủ', icon: Home, badge: null },
  { id: 'study-hub', label: 'Kho học tập', icon: BookOpen, badge: null },
  { id: 'study-tools', label: 'Công cụ học tập', icon: Calculator, badge: null },
  { id: 'training-points', label: 'Điểm rèn luyện', icon: Award, badge: null },
  { id: 'account', label: 'Tài khoản', icon: User, badge: null },
];

export function Sidebar({
  activeMenu,
  onSelectMenu,
  activeProfile,
  activeUniversity,
  isOpen,
  onClose,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Menu chính">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <span className="brand-icon">
              <GraduationCap size={19} />
            </span>
            <span>StudentKit</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-university-box">
          <div className="sidebar-university-label">Hồ sơ đang Active</div>
          <div className="sidebar-university-name">
            {activeUniversity ? activeUniversity.shortName : 'Chưa chọn trường'}
          </div>
          {activeProfile && (
            <div style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
              {activeProfile.profileName} • <code>{activeProfile.id.slice(0, 8)}</code>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {MAIN_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onSelectMenu(item.id);
                  onClose();
                }}
              >
                <span className="nav-item-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <StatusBadge variant="planned" label={item.badge} />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>StudentKit v1.0 • Đa trường</div>
          <div>Đã hoàn thiện 7 giai đoạn nền tảng.</div>
        </div>
      </aside>
    </>
  );
}
