import React, { useState, useMemo } from 'react';
import {
  Search,
  GraduationCap,
  CheckCircle2,
  MapPin,
  ArrowLeft,
  Archive,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { RestoreProfileModal } from '../components/common/RestoreProfileModal';

/**
 * Trang chọn trường (Giai đoạn 2).
 * - Nếu trường được chọn đã từng có hồ sơ Archived, mở modal cho phép:
 *   (1) Khôi phục hồ sơ cũ, hoặc (2) Tạo hồ sơ mới.
 * - Nếu trường chưa từng có hồ sơ, tạo hồ sơ mới và đặt làm Active.
 */
export function SelectUniversityPage({
  universities,
  activeProfile,
  archivedProfiles = [],
  health,
  isSubmitting,
  onCreateNewProfile,
  onRestoreProfile,
  onCancel,
}) {
  const [keyword, setKeyword] = useState('');
  const [pendingUniversity, setPendingUniversity] = useState(null);

  const activeUniversity = activeProfile?.university || null;

  const filteredUniversities = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return universities;

    return universities.filter((uni) => {
      const target = `${uni.code} ${uni.name} ${uni.shortName} ${uni.city} ${uni.searchKeywords}`.toLowerCase();
      return target.includes(query);
    });
  }, [universities, keyword]);

  const pendingArchivedForUni = useMemo(() => {
    if (!pendingUniversity) return [];
    return archivedProfiles.filter((p) => p.universityId === pendingUniversity.id);
  }, [pendingUniversity, archivedProfiles]);

  const handleChooseUniversity = async (uni) => {
    if (activeUniversity?.id === uni.id && onCancel) {
      onCancel();
      return;
    }

    const archivedForThisSchool = archivedProfiles.filter(
      (p) => p.universityId === uni.id
    );

    if (archivedForThisSchool.length > 0) {
      setPendingUniversity(uni);
      return;
    }

    await onCreateNewProfile(uni.id);
  };

  return (
    <div className="select-uni-page">
      <div className="select-uni-container">
        <div className="select-uni-header">
          <span className="brand-icon" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <GraduationCap size={26} />
          </span>
          <h1>Chọn trường đại học của bạn</h1>
          <p>
            Mỗi tài khoản chỉ có 1 trường đang hoạt động (<code>Active</code>) tại một thời điểm. Khi chuyển trường, hồ sơ cũ sẽ tự động lưu trữ (<code>Archived</code>) để không mất dữ liệu.
          </p>
        </div>

        <div
          style={{
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            {activeUniversity && onCancel && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                <ArrowLeft size={15} />
                <span>Quay lại Dashboard ({activeUniversity.code})</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge variant="implemented" label="Hồ sơ trường: Đã triển khai (GĐ2)" />
            <StatusBadge
              variant={health?.storageMode === 'supabase' ? 'implemented' : 'demo'}
              label={health?.databaseLabel || 'Đang kiểm tra kết nối...'}
            />
          </div>
        </div>

        <div className="search-bar-box">
          <Search size={18} color="var(--color-text-muted)" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tên trường hoặc mã viết tắt (VD: UIT, HCMUS, HCMUT, UTC2, HCMUTE)..."
            aria-label="Tìm kiếm trường đại học"
          />
          {keyword && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setKeyword('')}
            >
              Xóa
            </button>
          )}
        </div>

        {filteredUniversities.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '36px 20px' }}>
            <p style={{ margin: '0 0 12px', fontWeight: 600 }}>
              Không tìm thấy trường phù hợp với từ khóa "{keyword}"
            </p>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => setKeyword('')}
            >
              Hiển thị tất cả {universities.length} trường
            </button>
          </div>
        ) : (
          <div className="uni-grid">
            {filteredUniversities.map((uni) => {
              const isSelected = activeUniversity?.id === uni.id;
              const archivedCount = archivedProfiles.filter(
                (p) => p.universityId === uni.id
              ).length;

              return (
                <div
                  key={uni.id}
                  className={`uni-card ${isSelected ? 'is-selected' : ''}`}
                >
                  <div>
                    <div className="uni-card-top">
                      <span className="uni-code-badge">{uni.code}</span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {isSelected && (
                          <StatusBadge variant="info" label="Đang Active" />
                        )}
                        {archivedCount > 0 && (
                          <StatusBadge
                            variant="planned"
                            label={`${archivedCount} hồ sơ Archived`}
                          />
                        )}
                      </div>
                    </div>

                    <h2 style={{ margin: '12px 0 6px', fontSize: '1.02rem' }}>
                      {uni.name}
                    </h2>

                    <div className="uni-meta-list">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={14} /> {uni.city}
                      </span>
                      <span>• {uni.system}</span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      {archivedCount > 0 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Archive size={13} /> Có thể khôi phục hồ sơ cũ
                        </span>
                      ) : (
                        uni.scheduleSourceNote
                      )}
                    </span>

                    <button
                      type="button"
                      className={`btn ${isSelected ? 'btn-soft' : 'btn-primary'} btn-sm`}
                      disabled={isSubmitting}
                      onClick={() => handleChooseUniversity(uni)}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 size={15} />
                          <span>Tiếp tục vào trường này</span>
                        </>
                      ) : (
                        <span>{isSubmitting ? 'Đang xử lý...' : 'Chọn trường'}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RestoreProfileModal
        university={pendingUniversity}
        archivedProfiles={pendingArchivedForUni}
        isSubmitting={isSubmitting}
        onRestore={async (profileId) => {
          await onRestoreProfile(profileId);
          setPendingUniversity(null);
        }}
        onCreateNew={async () => {
          const uniId = pendingUniversity.id;
          await onCreateNewProfile(uniId);
          setPendingUniversity(null);
        }}
        onClose={() => setPendingUniversity(null)}
      />
    </div>
  );
}
