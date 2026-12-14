import React, { useState, useEffect, useCallback } from 'react';
import { Search, BookmarkCheck, ArrowRight, BookOpen } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { StatusBadge } from '../components/common/StatusBadge';
import { SubjectDetailView } from '../components/study-hub/SubjectDetailView';

/**
 * Trang Kho học tập (Giai đoạn 4).
 * Đây là phân hệ DUY NHẤT yêu cầu luồng chọn:
 * 1. Trường -> 2. Khoa -> 3. Ngành -> 4. Khóa tuyển sinh -> 5. Chương trình đào tạo -> 6. Môn học.
 */
export function StudyHubPage({ userId, activeProfile, activeUniversity }) {
  const [selectedUniId, setSelectedUniId] = useState(activeUniversity?.id || '');
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [selectedMajorId, setSelectedMajorId] = useState('');
  const [selectedIntakeYear, setSelectedIntakeYear] = useState('');
  const [selectedCurriculumId, setSelectedCurriculumId] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  const [filtersData, setFiltersData] = useState({
    universities: [],
    faculties: [],
    majors: [],
    intakeYears: [],
    curricula: [],
  });
  const [subjects, setSubjects] = useState([]);
  const [subjectDetail, setSubjectDetail] = useState(null);

  const [loading, setLoading] = useState(true);
  const [savingPref, setSavingPref] = useState(false);
  const [prefSavedMsg, setPrefSavedMsg] = useState('');
  const [error, setError] = useState('');

  // Tải preference đã lưu cho profile_id (nếu có) khi mới mở Kho học tập
  useEffect(() => {
    let cancelled = false;
    async function initPreference() {
      if (!activeProfile) return;
      try {
        const res = await apiClient.getStudyHubPreference(userId, activeProfile.id);
        if (cancelled) return;
        if (res.preference) {
          setSelectedUniId(res.preference.universityId || activeUniversity.id);
          setSelectedFacultyId(res.preference.facultyId || '');
          setSelectedMajorId(res.preference.majorId || '');
          setSelectedIntakeYear(res.preference.intakeYear || '');
          setSelectedCurriculumId(res.preference.curriculumId || '');
        } else {
          setSelectedUniId(activeUniversity.id);
          setSelectedFacultyId('');
          setSelectedMajorId('');
          setSelectedIntakeYear('');
          setSelectedCurriculumId('');
        }
      } catch {
        if (!cancelled) {
          setSelectedUniId(activeUniversity.id);
        }
      }
      setSubjectDetail(null);
      setPrefSavedMsg('');
    }
    initPreference();
    return () => {
      cancelled = true;
    };
  }, [userId, activeProfile, activeUniversity]);

  // Tải các lựa chọn theo chuỗi Trường -> Khoa -> Ngành -> Khóa -> CTĐT
  const loadFilters = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getStudyHubFilters({
        universityId: selectedUniId,
        facultyId: selectedFacultyId,
        majorId: selectedMajorId,
        intakeYear: selectedIntakeYear,
      });
      setFiltersData(res);

      if (selectedCurriculumId) {
        const validCur = (res.curricula || []).some(
          (c) => c.id === selectedCurriculumId
        );
        if (!validCur) setSelectedCurriculumId('');
      }
    } catch (err) {
      setError(err.message || 'Không tải được bộ lọc Kho học tập.');
    } finally {
      setLoading(false);
    }
  }, [selectedUniId, selectedFacultyId, selectedMajorId, selectedIntakeYear, selectedCurriculumId]);

  useEffect(() => {
    if (selectedUniId) {
      loadFilters();
    }
  }, [selectedUniId, loadFilters]);

  // Tải danh sách môn khi đã chọn Chương trình đào tạo
  useEffect(() => {
    let cancelled = false;
    async function loadSubjects() {
      if (!selectedCurriculumId) {
        setSubjects([]);
        return;
      }
      try {
        const res = await apiClient.getStudyHubSubjects({
          curriculumId: selectedCurriculumId,
          search: searchKeyword,
        });
        if (!cancelled) {
          setSubjects(res.subjects || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }
    loadSubjects();
    return () => {
      cancelled = true;
    };
  }, [selectedCurriculumId, searchKeyword]);

  const handleOpenSubject = async (universitySubjectId) => {
    setError('');
    try {
      const detail = await apiClient.getStudyHubSubjectDetail(universitySubjectId);
      setSubjectDetail(detail);
    } catch (err) {
      setError(err.message || 'Không mở được chi tiết môn học.');
    }
  };

  const handleSavePreference = async () => {
    if (!activeProfile) return;
    setSavingPref(true);
    setPrefSavedMsg('');
    setError('');
    try {
      await apiClient.saveStudyHubPreference(userId, activeProfile.id, {
        universityId: selectedUniId,
        facultyId: selectedFacultyId,
        majorId: selectedMajorId,
        intakeYear: selectedIntakeYear,
        curriculumId: selectedCurriculumId,
      });
      setPrefSavedMsg(
        `Đã lưu lựa chọn Khoa/Ngành trong Kho học tập cho ${activeProfile.profileName}.`
      );
    } catch (err) {
      setError(err.message || 'Không lưu được lựa chọn ngành học.');
    } finally {
      setSavingPref(false);
    }
  };

  if (subjectDetail) {
    return (
      <SubjectDetailView
        detail={subjectDetail}
        onBackToList={() => setSubjectDetail(null)}
        onSelectEquivalent={handleOpenSubject}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card">
        <div className="card-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 className="card-title">Kho học tập theo Trường & Ngành</h2>
              <StatusBadge variant="implemented" label="Giai đoạn 4 • Đã triển khai" />
              <StatusBadge variant="demo" label="Dữ liệu học liệu DEMO" />
            </div>
            <p className="card-subtitle">
              Đây là phân hệ duy nhất yêu cầu thiết lập Khoa, Ngành, Khóa tuyển sinh và Chương trình đào tạo. Thiết lập này không ảnh hưởng đến GPA, TKB hay Dashboard.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="notice-box"
            style={{ marginBottom: '14px', backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
          >
            {error}
          </div>
        )}

        {prefSavedMsg && (
          <div
            className="notice-box"
            style={{ marginBottom: '14px', backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}
          >
            {prefSavedMsg}
          </div>
        )}

        {/* Bộ lọc 5 bước đầu + ô tìm kiếm môn */}
        <div className="form-grid" style={{ marginBottom: '14px' }}>
          <div className="form-field">
            <label htmlFor="hub-uni">1. Trường đại học</label>
            <select
              id="hub-uni"
              value={selectedUniId}
              onChange={(e) => {
                setSelectedUniId(e.target.value);
                setSelectedFacultyId('');
                setSelectedMajorId('');
                setSelectedIntakeYear('');
                setSelectedCurriculumId('');
                setPrefSavedMsg('');
              }}
            >
              {filtersData.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="hub-faculty">2. Khoa</label>
            <select
              id="hub-faculty"
              value={selectedFacultyId}
              onChange={(e) => {
                setSelectedFacultyId(e.target.value);
                setSelectedMajorId('');
                setSelectedIntakeYear('');
                setSelectedCurriculumId('');
                setPrefSavedMsg('');
              }}
            >
              <option value="">-- Chọn khoa --</option>
              {filtersData.faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.code})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="hub-major">3. Ngành học</label>
            <select
              id="hub-major"
              value={selectedMajorId}
              disabled={!selectedFacultyId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedIntakeYear('');
                setSelectedCurriculumId('');
                setPrefSavedMsg('');
              }}
            >
              <option value="">-- Chọn ngành --</option>
              {filtersData.majors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.code})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="hub-intake">4. Khóa tuyển sinh</label>
            <select
              id="hub-intake"
              value={selectedIntakeYear}
              disabled={!selectedMajorId}
              onChange={(e) => {
                setSelectedIntakeYear(e.target.value);
                setSelectedCurriculumId('');
                setPrefSavedMsg('');
              }}
            >
              <option value="">-- Chọn khóa --</option>
              {filtersData.intakeYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="hub-curriculum">5. Chương trình đào tạo</label>
            <select
              id="hub-curriculum"
              value={selectedCurriculumId}
              disabled={!selectedIntakeYear}
              onChange={(e) => {
                setSelectedCurriculumId(e.target.value);
                setPrefSavedMsg('');
              }}
            >
              <option value="">-- Chọn CTĐT --</option>
              {filtersData.curricula.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            Bạn có thể lưu lại lựa chọn Khoa/Ngành/CTĐT riêng cho hồ sơ <strong>{activeProfile?.profileName}</strong> để lần sau mở nhanh hơn.
          </span>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={savingPref || !selectedCurriculumId}
            onClick={handleSavePreference}
          >
            <BookmarkCheck size={15} />
            <span>{savingPref ? 'Đang lưu...' : 'Lưu lựa chọn ngành học'}</span>
          </button>
        </div>
      </div>

      {/* Bước 6: Danh sách môn học */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">6. Chọn môn học trong Chương trình đào tạo</h3>
            <p className="card-subtitle">
              Mỗi môn liên kết tới môn chuẩn hóa dùng chung nhưng vẫn giữ mã môn và đề cương riêng theo trường.
            </p>
          </div>
          <StatusBadge variant="info" label={`${subjects.length} môn`} />
        </div>

        {!selectedCurriculumId ? (
          <div className="notice-box">
            {loading
              ? 'Đang tải danh mục trường/khoa/ngành...'
              : 'Vui lòng chọn đủ Trường, Khoa, Ngành, Khóa tuyển sinh và Chương trình đào tạo ở phía trên để xem danh sách môn học.'}
          </div>
        ) : (
          <>
            <div className="search-bar-box" style={{ marginBottom: '16px' }}>
              <Search size={17} color="var(--color-text-muted)" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm theo mã môn trường, tên môn hoặc mã chuẩn hóa (VD: IT003, STD-DSA)..."
                aria-label="Tìm kiếm môn học"
              />
            </div>

            {subjects.length === 0 ? (
              <div className="notice-box">
                Không tìm thấy môn học nào khớp từ khóa "{searchKeyword}" trong chương trình đào tạo này.
              </div>
            ) : (
              <div className="uni-grid">
                {subjects.map((sub) => (
                  <div key={sub.id} className="uni-card">
                    <div>
                      <div className="uni-card-top">
                        <span className="uni-code-badge">{sub.localCode}</span>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {sub.canonicalSubject && (
                            <StatusBadge
                              variant="implemented"
                              label={`Chuẩn: ${sub.canonicalSubject.canonicalCode}`}
                            />
                          )}
                          <StatusBadge variant="demo" label="DEMO" />
                        </div>
                      </div>

                      <h4 style={{ margin: '12px 0 6px', fontSize: '1rem' }}>
                        {sub.localName}
                      </h4>

                      <div className="uni-meta-list" style={{ marginBottom: '8px' }}>
                        <span>{sub.credits} tín chỉ</span>
                        <span>• HK{sub.semesterOrder}</span>
                        {sub.sharedAcrossCount > 0 && (
                          <span>• Dùng chung ở +{sub.sharedAcrossCount} trường khác</span>
                        )}
                      </div>

                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                        {sub.syllabusSummary}
                      </p>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleOpenSubject(sub.id)}
                      >
                        <BookOpen size={15} />
                        <span>Mở 7 mục học liệu</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
