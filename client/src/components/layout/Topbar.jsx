import React from 'react';
import { Menu, Building2, ArrowLeftRight, LogOut } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

export function Topbar({
  pageTitle,
  currentUser,
  activeUniversity,
  health,
  onOpenMobileMenu,
  onOpenSelectUniversity,
  onLogout,
}) {
  const isSupabase = health?.storageMode === 'supabase';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Mở thanh điều hướng"
        >
          <Menu size={20} />
        </button>
        <h1 className="topbar-title">{pageTitle}</h1>
      </div>

      <div className="topbar-right">
        <StatusBadge
          variant={isSupabase ? 'implemented' : 'demo'}
          label={isSupabase ? 'Supabase DB (Thật)' : 'Local JSON (DEMO)'}
        />

        {activeUniversity && (
          <div className="active-uni-pill" title={activeUniversity.name}>
            <Building2 size={14} />
            <span>{activeUniversity.code}</span>
            <span className="uni-fullname">• {activeUniversity.city}</span>
          </div>
        )}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenSelectUniversity}
        >
          <ArrowLeftRight size={14} />
          <span>Đổi trường</span>
        </button>

        {currentUser && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLogout}
            title={`Đăng xuất (${currentUser.email})`}
          >
            <LogOut size={14} />
            <span className="uni-fullname">Đăng xuất</span>
          </button>
        )}
      </div>
    </header>
  );
}
