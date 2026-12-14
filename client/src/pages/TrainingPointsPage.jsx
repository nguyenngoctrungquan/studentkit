import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Heart,
  Calendar,
  MapPin,
  FileUp,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { StatusBadge } from '../components/common/StatusBadge';
import { EvidenceModal } from '../components/training-points/EvidenceModal';

function formatRange(startAt, endAt) {
  const s = new Date(startAt).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const e = new Date(endAt).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${s} - ${e}`;
}

/**
 * Trang Điểm rèn luyện (Giai đoạn 5).
 * - Danh sách, tìm kiếm, lọc theo trường, thời gian, học kỳ và phân loại.
 * - Lưu yêu thích, theo dõi đã đăng ký / đã tham gia, lưu minh chứng.
 * - Tách bạch rõ Điểm dự kiến với Điểm chính thức (không tự khẳng định điểm chính thức khi chưa có xác nhận).
 */
export function TrainingPointsPage({
  userId,
  activeProfile,
  activeUniversity,
  universities = [],
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('all'); // 'all' | 'favorites' | 'tracked' | 'history'
  const [search, setSearch] = useState('');
  const [universityFilter, setUniversityFilter] = useState(activeUniversity?.id || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all');

  const [evidenceActivityId, setEvidenceActivityId] = useState(null);

  useEffect(() => {
    setUniversityFilter(activeUniversity?.id || '');
  }, [activeUniversity?.id]);

  const activeFilters = useMemo(
    () => ({
      search,
      universityId: universityFilter || activeUniversity?.id,
      category: categoryFilter,
      termName: termFilter,
      timeFilter,
    }),
    [search, universityFilter, activeUniversity?.id, categoryFilter, termFilter, timeFilter]
  );

  const loadOverview = useCallback(async () => {
    if (!activeProfile) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getTrainingPoints(
        userId,
        activeProfile.id,
        activeFilters
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Không tải được dữ liệu điểm rèn luyện.');
    } finally {
      setLoading(false);
    }
  }, [userId, activeProfile, activeFilters]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleUpdateRecord = async (activityId, patch) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.updateActivityRecord(
        userId,
        activeProfile.id,
        activityId,
        {
          ...patch,
          filters: activeFilters,
        }
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể cập nhật trạng thái hoạt động.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadEvidence = async (activityId, file, note) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.uploadActivityEvidence(
        userId,
        activeProfile.id,
        activityId,
        file,
        note
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể tải lên minh chứng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvidence = async (evidenceId) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.deleteActivityEvidence(
        userId,
        activeProfile.id,
        evidenceId
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể xóa minh chứng.');
    } finally {
      setSubmitting(false);
    }
  };

  const summary = data?.summary || {
    expectedParticipated: 0,
    expectedRegistered: 0,
    confirmedOfficialPoints: 0,
    hasConfirmedOfficialPoints: false,
    favoriteCount: 0,
    registeredCount: 0,
    participatedCount: 0,
    evidenceCount: 0,
    termHistory: [],
  };

  const allActivities = data?.activities || [];
  const displayedActivities = useMemo(() => {
    if (tab === 'favorites') {
      return allActivities.filter((a) => a.record?.isFavorite);
    }
    if (tab === 'tracked') {
      return allActivities.filter(
        (a) =>
          a.record?.participationStatus === 'registered' ||
          a.record?.participationStatus === 'participated' ||
          (a.record?.evidences?.length || 0) > 0
      );
    }
    return allActivities;
  }, [allActivities, tab]);

  const evidenceActivity = useMemo(
    () => allActivities.find((a) => a.id === evidenceActivityId) || null,
    [allActivities, evidenceActivityId]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Cảnh báo minh bạch điểm */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 className="card-title">
                Điểm rèn luyện & Hoạt động — {activeUniversity.code}
              </h2>
              <StatusBadge variant="implemented" label="Giai đoạn 5 • Đã triển khai" />
              <StatusBadge variant="demo" label="Danh sách hoạt động DEMO" />
            </div>
            <p className="card-subtitle">
              Hồ sơ: <strong>{activeProfile.profileName}</strong> • Theo dõi hoạt động, minh chứng và điểm dự kiến theo học kỳ.
            </p>
          </div>
        </div>

        <div className="notice-box" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <ShieldAlert size={18} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Nguyên tắc xác thực điểm:</strong> Hệ thống chỉ tính <strong>Điểm dự kiến</strong> khi bạn đánh dấu đã tham gia để tự theo dõi. Hệ thống <strong>không tự cộng thành điểm chính thức</strong> nếu chưa có xác nhận từ phía nhà trường.
          </div>
        </div>
      </div>

      {/* 4 thẻ thống kê */}
      <div className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Điểm dự kiến (Đã tham gia)</span>
            <StatusBadge variant="demo" label="Dự kiến" />
          </div>
          <div className="stat-value">{summary.expectedParticipated} điểm</div>
          <div className="stat-meta">
            +{summary.expectedRegistered} điểm đang chờ từ {summary.registeredCount} HĐ đã đăng ký
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Điểm chính thức</span>
            <StatusBadge
              variant={summary.hasConfirmedOfficialPoints ? 'implemented' : 'planned'}
              label={summary.hasConfirmedOfficialPoints ? 'Đã xác nhận' : 'Chưa xác nhận'}
            />
          </div>
          <div className="stat-value">{summary.confirmedOfficialPoints} điểm</div>
          <div className="stat-meta">
            {summary.hasConfirmedOfficialPoints
              ? 'Đã có xác nhận từ trường'
              : 'Chờ trường xác nhận chính thức'}
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Theo dõi hoạt động</span>
          </div>
          <div className="stat-value" style={{ fontSize: '1.2rem' }}>
            {summary.participatedCount} tham gia / {summary.registeredCount} đăng ký
          </div>
          <div className="stat-meta">{summary.favoriteCount} hoạt động yêu thích</div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Minh chứng đã lưu</span>
          </div>
          <div className="stat-value">{summary.evidenceCount} tệp</div>
          <div className="stat-meta">Lưu riêng theo {activeProfile.profileName}</div>
        </div>
      </div>

      {error && (
        <div
          className="notice-box"
          style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
        >
          {error}
        </div>
      )}

      {/* Tabs + Bộ lọc */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div className="tabs-bar" role="tablist">
            <button
              type="button"
              className={`tab-btn ${tab === 'all' ? 'active' : ''}`}
              onClick={() => setTab('all')}
            >
              Tất cả hoạt động
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'favorites' ? 'active' : ''}`}
              onClick={() => setTab('favorites')}
            >
              Yêu thích ({summary.favoriteCount})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'tracked' ? 'active' : ''}`}
              onClick={() => setTab('tracked')}
            >
              Đã đăng ký / Tham gia
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'history' ? 'active' : ''}`}
              onClick={() => setTab('history')}
            >
              Lịch sử theo học kỳ
            </button>
          </div>
        </div>

        {tab === 'history' ? (
          summary.termHistory.length === 0 ? (
            <div className="notice-box">
              Chưa có hoạt động nào được ghi nhận trong lịch sử học kỳ của hồ sơ {activeProfile.profileName}.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Học kỳ</th>
                    <th>Đã tham gia</th>
                    <th>Đang đăng ký</th>
                    <th>Minh chứng</th>
                    <th>Điểm dự kiến</th>
                    <th>Điểm chính thức</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.termHistory.map((row) => (
                    <tr key={row.termName}>
                      <td>
                        <strong>{row.termName}</strong>
                      </td>
                      <td>{row.participatedCount} hoạt động</td>
                      <td>{row.registeredCount} hoạt động</td>
                      <td>{row.evidenceCount} tệp</td>
                      <td>
                        <strong>{row.expectedParticipated} điểm</strong> (Dự kiến)
                      </td>
                      <td>
                        {row.confirmedOfficialPoints > 0 ? (
                          <strong>{row.confirmedOfficialPoints} điểm</strong>
                        ) : (
                          <StatusBadge variant="planned" label="Chưa xác nhận" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <>
            <div className="form-grid" style={{ marginBottom: '16px' }}>
              <div className="form-field">
                <label htmlFor="act-search">Tìm kiếm hoạt động</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '0 10px', backgroundColor: 'var(--color-bg-surface)' }}>
                  <Search size={15} color="var(--color-text-muted)" />
                  <input
                    id="act-search"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tên hoạt động, địa điểm..."
                    style={{ border: 'none', outline: 'none', padding: '8px 0', width: '100%' }}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="act-uni">Lọc theo trường</label>
                <select
                  id="act-uni"
                  value={universityFilter}
                  onChange={(e) => setUniversityFilter(e.target.value)}
                >
                  <option value={activeUniversity.id}>
                    {activeUniversity.code} + Liên trường
                  </option>
                  <option value="all">Tất cả các trường</option>
                  {universities
                    .filter((u) => u.id !== activeUniversity.id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} + Liên trường
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="act-cat">Phân loại</label>
                <select
                  id="act-cat"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">Tất cả phân loại</option>
                  {(data?.categories || []).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="act-term">Học kỳ</label>
                <select
                  id="act-term"
                  value={termFilter}
                  onChange={(e) => setTermFilter(e.target.value)}
                >
                  <option value="all">Tất cả học kỳ</option>
                  {(data?.terms || []).map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="act-time">Thời gian</label>
                <select
                  id="act-time"
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                >
                  <option value="all">Tất cả thời gian</option>
                  <option value="upcoming">Sắp diễn ra</option>
                  <option value="past">Đã diễn ra</option>
                </select>
              </div>
            </div>

            {loading && !data ? (
              <p style={{ margin: 0 }}>Đang tải danh sách hoạt động...</p>
            ) : displayedActivities.length === 0 ? (
              <div className="notice-box">
                Không có hoạt động nào phù hợp với bộ lọc hiện tại.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {displayedActivities.map((act) => {
                  const rec = act.record;
                  const evCount = rec.evidences?.length || 0;
                  return (
                    <div
                      key={act.id}
                      style={{
                        padding: '16px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--color-border)',
                        backgroundColor: 'var(--color-bg-page)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                        <div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                            <StatusBadge variant="info" label={act.universityCode} />
                            <StatusBadge variant="implemented" label={act.category} />
                            {act.isOfficial ? (
                              <StatusBadge variant="implemented" label="Nguồn chính thức" />
                            ) : (
                              <StatusBadge variant="demo" label="DEMO" />
                            )}
                            {rec.verificationStatus === 'confirmed' ? (
                              <StatusBadge variant="implemented" label={`Đã xác nhận: +${rec.officialPoints}đ`} />
                            ) : rec.verificationStatus === 'pending_review' ? (
                              <StatusBadge variant="info" label="Minh chứng chờ duyệt" />
                            ) : null}
                          </div>
                          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>{act.title}</h3>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--color-primary)' }}>
                            +{act.expectedPoints} điểm dự kiến
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                            {act.termName}
                          </div>
                        </div>
                      </div>

                      <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                        {act.description}
                      </p>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.82rem', color: 'var(--color-text-muted)', marginBottom: '12px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={14} /> {formatRange(act.startAt, act.endAt)}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={14} /> {act.location}
                        </span>
                        <span>Nguồn: {act.officialSourceLabel}</span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                        <button
                          type="button"
                          disabled={submitting}
                          className={`btn btn-sm ${rec.isFavorite ? 'btn-soft' : 'btn-secondary'}`}
                          onClick={() =>
                            handleUpdateRecord(act.id, { isFavorite: !rec.isFavorite })
                          }
                        >
                          <Heart size={14} fill={rec.isFavorite ? 'currentColor' : 'none'} />
                          <span>{rec.isFavorite ? 'Đã thích' : 'Yêu thích'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={submitting}
                          className={`btn btn-sm ${rec.participationStatus === 'registered' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() =>
                            handleUpdateRecord(act.id, {
                              participationStatus:
                                rec.participationStatus === 'registered'
                                  ? 'none'
                                  : 'registered',
                            })
                          }
                        >
                          <Clock size={14} />
                          <span>
                            {rec.participationStatus === 'registered'
                              ? 'Đã đăng ký'
                              : 'Đánh dấu đăng ký'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={submitting}
                          className={`btn btn-sm ${rec.participationStatus === 'participated' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() =>
                            handleUpdateRecord(act.id, {
                              participationStatus:
                                rec.participationStatus === 'participated'
                                  ? 'none'
                                  : 'participated',
                            })
                          }
                        >
                          <CheckCircle2 size={14} />
                          <span>
                            {rec.participationStatus === 'participated'
                              ? 'Đã tham gia (Dự kiến)'
                              : 'Đánh dấu đã tham gia'}
                          </span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => setEvidenceActivityId(act.id)}
                        >
                          <FileUp size={14} />
                          <span>Minh chứng ({evCount})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <EvidenceModal
        activity={evidenceActivity}
        isSubmitting={submitting}
        onUpload={handleUploadEvidence}
        onDownload={(evId, fileName) =>
          apiClient
            .downloadActivityEvidence(userId, activeProfile.id, evId, fileName)
            .catch((err) => setError(err.message))
        }
        onDelete={handleDeleteEvidence}
        onClose={() => setEvidenceActivityId(null)}
      />
    </div>
  );
}
