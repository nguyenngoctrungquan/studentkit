import React, { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  Building2,
  RotateCcw,
  PlusCircle,
  UserCheck,
  Archive,
  LogOut,
  Save,
  Download,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { StatusBadge } from '../components/common/StatusBadge';
import { SubmissionsAndAdminPanel } from '../components/account/SubmissionsAndAdminPanel';

function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString('vi-VN');
}

/**
 * Trang Tài khoản, Hồ sơ trường & Quản trị (Giai đoạn 6).
 * - Chỉnh sửa thông tin cá nhân (Họ tên) và MSSV (tùy chọn, không bắt buộc).
 * - Đăng xuất, đổi trường, xem & khôi phục hồ sơ Archived.
 * - Đóng góp nội dung & Bảng điều khiển kiểm duyệt (Moderator/Admin).
 */
export function AccountPage({
  currentUser,
  activeProfile,
  activeUniversity,
  archivedProfiles,
  health,
  isSubmitting,
  onLogout,
  onUpdateMe,
  onUpdateStudentCode,
  onOpenSelectUniversity,
  onRestoreProfile,
  onCreateNewProfile,
}) {
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [studentCode, setStudentCode] = useState(activeProfile?.studentCode || '');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setFullName(currentUser?.fullName || '');
  }, [currentUser?.fullName]);

  useEffect(() => {
    setStudentCode(activeProfile?.studentCode || '');
  }, [activeProfile?.studentCode]);

  const handleSaveProfileInfo = async (e) => {
    e.preventDefault();
    setSavedNotice('');
    await onUpdateMe({ fullName });
    if (activeProfile) {
      await onUpdateStudentCode(studentCode);
    }
    setSavedNotice('Đã lưu thông tin tài khoản và MSSV (tùy chọn).');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Thông tin cá nhân & Đăng xuất */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Thông tin tài khoản cá nhân</h2>
            <p className="card-subtitle">
              Không bắt buộc nhập ngành học tại đây. MSSV chỉ cần cung cấp nếu bạn muốn dùng cho công cụ Thời khóa biểu.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge variant="implemented" label={`Vai trò: ${currentUser?.role}`} />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onLogout}
            >
              <LogOut size={14} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {savedNotice && (
          <div
            className="notice-box"
            style={{ marginBottom: '14px', backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}
          >
            {savedNotice}
          </div>
        )}

        <form onSubmit={handleSaveProfileInfo}>
          <div className="form-grid" style={{ marginBottom: '12px' }}>
            <div className="form-field">
              <label htmlFor="acc-email">Email tài khoản</label>
              <input
                id="acc-email"
                type="email"
                disabled
                value={currentUser?.email || ''}
              />
            </div>

            <div className="form-field">
              <label htmlFor="acc-fullname">Họ và tên</label>
              <input
                id="acc-fullname"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="acc-mssv">
                MSSV cho hồ sơ {activeUniversity.code} (tùy chọn)
              </label>
              <input
                id="acc-mssv"
                type="text"
                placeholder="VD: DEMO2026001"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <UserCheck size={15} color="var(--color-primary)" />
              Lưu trữ: {health?.databaseLabel}
            </span>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
              <Save size={14} />
              <span>Lưu thông tin</span>
            </button>
          </div>
        </form>
      </div>

      {/* Hồ sơ trường đang Active */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Hồ sơ trường đang Active</h2>
            <p className="card-subtitle">
              Mỗi tài khoản chỉ có 1 hồ sơ Active tại một thời điểm.
            </p>
          </div>
          <StatusBadge variant="implemented" label="Active" />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            padding: '16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-primary-light)',
            border: '1px solid var(--color-primary-soft)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <span className="shortcut-icon" style={{ backgroundColor: '#ffffff' }}>
              <Building2 size={20} />
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                {activeUniversity.name}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                {activeProfile.profileName} • <code>profile_id: {activeProfile.id}</code>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                Học kỳ hiện tại: <strong>{activeProfile.currentTerm}</strong> • Kích hoạt lúc: {formatDateTime(activeProfile.activatedAt)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isSubmitting}
              onClick={() =>
                apiClient
                  .downloadProfileBackup(activeProfile.id, activeUniversity.code)
                  .catch((err) => setSavedNotice(`Lỗi sao lưu: ${err.message}`))
              }
            >
              <Download size={16} />
              <span>Sao lưu (JSON)</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting}
              onClick={onOpenSelectUniversity}
            >
              <ArrowLeftRight size={16} />
              <span>Đổi trường</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lịch sử hồ sơ trường đã lưu trữ (Archived) */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Lịch sử hồ sơ trường đã lưu trữ (Archived)</h3>
            <p className="card-subtitle">
              Khi chuyển trường, hồ sơ cũ không bị xóa. Bạn có thể khôi phục hồ sơ cũ hoặc tạo hồ sơ mới bất kỳ lúc nào.
            </p>
          </div>
          <StatusBadge variant="implemented" label={`${archivedProfiles.length} hồ sơ Archived`} />
        </div>

        {archivedProfiles.length === 0 ? (
          <div className="notice-box" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Archive size={18} color="var(--color-primary)" />
            <span>
              Chưa có hồ sơ nào ở trạng thái <code>Archived</code>. Hãy thử bấm <strong>Đổi trường</strong> sang một trường khác để kiểm chứng cơ chế lưu trữ hồ sơ cũ.
            </span>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hồ sơ / Trường</th>
                  <th>Dữ liệu đã lưu (Học kỳ)</th>
                  <th>Thời điểm lưu trữ</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {archivedProfiles.map((profile) => (
                  <tr key={profile.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {profile.profileName} ({profile.university?.code})
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        {profile.university?.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                        <code>profile_id: {profile.id}</code>
                      </div>
                    </td>
                    <td>
                      <div>
                        Học kỳ: <strong>{profile.currentTerm}</strong>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                        Số học kỳ đã lưu: {profile.terms?.length || 0}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                      {formatDateTime(profile.archivedAt)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isSubmitting}
                          onClick={() => onRestoreProfile(profile.id)}
                        >
                          <RotateCcw size={14} />
                          <span>Khôi phục</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          disabled={isSubmitting}
                          onClick={() => onCreateNewProfile(profile.universityId)}
                        >
                          <PlusCircle size={14} />
                          <span>Tạo hồ sơ mới</span>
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

      {/* Đóng góp nội dung & Kiểm duyệt (GĐ6) */}
      <SubmissionsAndAdminPanel
        currentUser={currentUser}
        activeProfile={activeProfile}
        activeUniversity={activeUniversity}
      />
    </div>
  );
}
