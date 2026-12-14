import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * Khung giao diện chính gồm Sidebar trái, Topbar trên cùng và nội dung chính ở giữa.
 */
export function AppShell({
  activeMenu,
  pageTitle,
  onSelectMenu,
  currentUser,
  activeProfile,
  activeUniversity,
  health,
  onOpenSelectUniversity,
  onLogout,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={onSelectMenu}
        activeProfile={activeProfile}
        activeUniversity={activeUniversity}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="app-main-wrapper">
        <Topbar
          pageTitle={pageTitle}
          currentUser={currentUser}
          activeUniversity={activeUniversity}
          health={health}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSelectUniversity={onOpenSelectUniversity}
          onLogout={onLogout}
        />

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
