import React, { useState } from 'react';
import { RefreshCw, ServerCrash } from 'lucide-react';
import { useUniversitySelection } from './hooks/useUniversitySelection';
import { AppShell } from './components/layout/AppShell';
import { AuthPage } from './pages/AuthPage';
import { SelectUniversityPage } from './pages/SelectUniversityPage';
import { DashboardPage } from './pages/DashboardPage';
import { StudyHubPage } from './pages/StudyHubPage';
import { StudyToolsPage } from './pages/StudyToolsPage';
import { TrainingPointsPage } from './pages/TrainingPointsPage';
import { AccountPage } from './pages/AccountPage';

const MENU_TITLES = {
  dashboard: 'Trang chủ — Dashboard',
  'study-hub': 'Kho học tập',
  'study-tools': 'Công cụ học tập',
  'training-points': 'Điểm rèn luyện',
  account: 'Tài khoản & Quản trị',
};

/**
 * Component gốc (Giai đoạn 6):
 * Điều phối giữa Đăng nhập/Đăng ký, Chọn trường và Khung ứng dụng chính.
 */
export default function App() {
  const {
    health,
    universities,
    currentUser,
    currentUserId,
    activeProfile,
    archivedProfiles,
    activeUniversity,
    currentTerm,
    loading,
    submitting,
    error,
    reload,
    login,
    register,
    logout,
    updateMe,
    updateStudentCode,
    createNewProfile,
    restoreProfile,
    setTermForActiveProfile,
  } = useUniversitySelection();

  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isSelectingUniversity, setIsSelectingUniversity] = useState(false);

  if (loading && universities.length === 0) {
    return (
      <div className="select-uni-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}>
          <h2 className="card-title">Đang kết nối StudentKit Backend...</h2>
          <p className="card-subtitle">Đang kiểm tra phiên đăng nhập và dữ liệu trường.</p>
        </div>
      </div>
    );
  }

  if (error && universities.length === 0) {
    return (
      <div className="select-uni-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 540, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <ServerCrash size={22} color="#b45309" />
            <h2 className="card-title">Chưa kết nối được tới Backend</h2>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: 0 }}>
            {error}
          </p>
          <div className="notice-box" style={{ marginBottom: 16 }}>
            Hãy mở Terminal và chạy Backend trước:
            <pre style={{ margin: '8px 0 0', fontSize: '0.82rem', overflowX: 'auto' }}>
              cd /Users/nguyenquan/.gemini/antigravity/scratch/studentkit/server{'\n'}
              npm run dev
            </pre>
          </div>
          <button type="button" className="btn btn-primary" onClick={reload}>
            <RefreshCw size={15} />
            <span>Thử kết nối lại</span>
          </button>
        </div>
      </div>
    );
  }

  // Chưa đăng nhập -> Hiển thị màn hình Đăng nhập / Đăng ký (không hỏi ngành học)
  if (!currentUser) {
    return (
      <AuthPage
        health={health}
        isSubmitting={submitting}
        error={error}
        onLogin={login}
        onRegister={register}
      />
    );
  }

  const handleCreateNewProfile = async (universityId) => {
    await createNewProfile(universityId);
    setIsSelectingUniversity(false);
    setActiveMenu('dashboard');
  };

  const handleRestoreProfile = async (profileId) => {
    await restoreProfile(profileId);
    setIsSelectingUniversity(false);
    setActiveMenu('dashboard');
  };

  if (!activeProfile || !activeUniversity || isSelectingUniversity) {
    return (
      <SelectUniversityPage
        universities={universities}
        activeProfile={activeProfile}
        archivedProfiles={archivedProfiles}
        health={health}
        isSubmitting={submitting}
        onCreateNewProfile={handleCreateNewProfile}
        onRestoreProfile={handleRestoreProfile}
        onCancel={
          activeProfile ? () => setIsSelectingUniversity(false) : null
        }
      />
    );
  }

  const renderPage = () => {
    switch (activeMenu) {
      case 'study-hub':
        return (
          <StudyHubPage
            userId={currentUserId}
            activeProfile={activeProfile}
            activeUniversity={activeUniversity}
          />
        );
      case 'study-tools':
        return (
          <StudyToolsPage
            userId={currentUserId}
            activeProfile={activeProfile}
            activeUniversity={activeUniversity}
          />
        );
      case 'training-points':
        return (
          <TrainingPointsPage
            userId={currentUserId}
            activeProfile={activeProfile}
            activeUniversity={activeUniversity}
            universities={universities}
          />
        );
      case 'account':
        return (
          <AccountPage
            currentUser={currentUser}
            activeProfile={activeProfile}
            activeUniversity={activeUniversity}
            archivedProfiles={archivedProfiles}
            health={health}
            isSubmitting={submitting}
            onLogout={() => {
              logout();
              setActiveMenu('dashboard');
            }}
            onUpdateMe={updateMe}
            onUpdateStudentCode={updateStudentCode}
            onOpenSelectUniversity={() => setIsSelectingUniversity(true)}
            onRestoreProfile={handleRestoreProfile}
            onCreateNewProfile={handleCreateNewProfile}
          />
        );
      case 'dashboard':
      default:
        return (
          <DashboardPage
            userId={currentUserId}
            activeProfile={activeProfile}
            activeUniversity={activeUniversity}
            currentTerm={currentTerm}
            isSubmitting={submitting}
            onChangeTerm={setTermForActiveProfile}
            onNavigateMenu={setActiveMenu}
            onOpenSelectUniversity={() => setIsSelectingUniversity(true)}
          />
        );
    }
  };

  return (
    <AppShell
      activeMenu={activeMenu}
      pageTitle={MENU_TITLES[activeMenu] || 'StudentKit'}
      onSelectMenu={setActiveMenu}
      currentUser={currentUser}
      activeProfile={activeProfile}
      activeUniversity={activeUniversity}
      health={health}
      onOpenSelectUniversity={() => setIsSelectingUniversity(true)}
      onLogout={() => {
        logout();
        setActiveMenu('dashboard');
      }}
    >
      {error && (
        <div
          className="notice-box"
          style={{
            marginBottom: '16px',
            backgroundColor: '#fef2f2',
            borderColor: '#fecaca',
            color: '#991b1b',
          }}
        >
          <strong>Lỗi:</strong> {error}
        </div>
      )}
      {renderPage()}
    </AppShell>
  );
}
