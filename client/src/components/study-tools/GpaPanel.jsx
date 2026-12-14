import React, { useState, useEffect, useCallback } from 'react';
import { Pencil, Trash2, SlidersHorizontal, RotateCcw, Plus } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { TERM_OPTIONS } from '../../data/universities';
import { StatusBadge } from '../common/StatusBadge';

const EMPTY_FORM = {
  termName: 'Học kỳ 1 (2026 - 2027)',
  courseCode: '',
  courseName: '',
  credits: '3',
  score10: '',
};

/**
 * Công cụ tính GPA theo trọng số tín chỉ và bảng quy đổi cấu hình riêng theo trường.
 * Hoạt động độc lập với thông tin ngành học, lưu dữ liệu theo profile_id.
 */
export function GpaPanel({ userId, activeProfile, activeUniversity }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    termName:
      activeProfile?.currentTerm && activeProfile.currentTerm !== 'Chưa thiết lập'
        ? activeProfile.currentTerm
        : 'Học kỳ 1 (2026 - 2027)',
  }));
  const [editingGradeId, setEditingGradeId] = useState(null);

  const [showScaleEditor, setShowScaleEditor] = useState(false);
  const [draftRules, setDraftRules] = useState([]);

  const loadGpa = useCallback(async () => {
    if (!activeProfile) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getGpaOverview(userId, activeProfile.id);
      setData(res);
      setDraftRules(res.scaleConfig?.rules || []);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu GPA.');
    } finally {
      setLoading(false);
    }
  }, [userId, activeProfile]);

  useEffect(() => {
    loadGpa();
    setEditingGradeId(null);
  }, [loadGpa]);

  const handleSubmitGrade = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = editingGradeId
        ? await apiClient.updateGrade(userId, activeProfile.id, editingGradeId, form)
        : await apiClient.addGrade(userId, activeProfile.id, form);
      setData(res);
      setEditingGradeId(null);
      setForm((prev) => ({
        ...EMPTY_FORM,
        termName: prev.termName,
      }));
    } catch (err) {
      setError(err.message || 'Không thể lưu môn học.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditGrade = (grade) => {
    setEditingGradeId(grade.id);
    setForm({
      termName: grade.termName,
      courseCode: grade.courseCode,
      courseName: grade.courseName,
      credits: String(grade.credits),
      score10: String(grade.score10),
    });
  };

  const handleDeleteGrade = async (gradeId) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.deleteGrade(userId, activeProfile.id, gradeId);
      setData(res);
      if (editingGradeId === gradeId) {
        setEditingGradeId(null);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setError(err.message || 'Không thể xóa môn học.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveScale = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.updateGradeScale(userId, activeProfile.id, {
        presetName: `Quy đổi tùy chỉnh (${activeUniversity.code})`,
        rules: draftRules,
      });
      setData(res);
      setDraftRules(res.scaleConfig?.rules || []);
      setShowScaleEditor(false);
    } catch (err) {
      setError(err.message || 'Không thể cập nhật bảng quy đổi điểm.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetScale = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.updateGradeScale(userId, activeProfile.id, {
        resetDefault: true,
      });
      setData(res);
      setDraftRules(res.scaleConfig?.rules || []);
    } catch (err) {
      setError(err.message || 'Không thể khôi phục bảng quy đổi mặc định.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>Đang tải dữ liệu tính GPA...</p>
      </div>
    );
  }

  const summary = data?.summary || {
    totalCredits: 0,
    courseCount: 0,
    cumulativeGpa4: 0,
    cumulativeGpa10: 0,
    termSummaries: [],
  };
  const scaleConfig = data?.scaleConfig;
  const grades = data?.grades || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {error && (
        <div
          className="notice-box"
          style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
        >
          {error}
        </div>
      )}

      {/* Tổng quan GPA */}
      <div className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">GPA tích lũy (Hệ 4)</span>
            <StatusBadge variant="implemented" label="Theo tín chỉ" />
          </div>
          <div className="stat-value">{summary.cumulativeGpa4.toFixed(2)} / 4.00</div>
          <div className="stat-meta">Tính từ {summary.courseCount} môn đã nhập</div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">GPA tích lũy (Hệ 10)</span>
            <StatusBadge variant="info" label={activeUniversity.code} />
          </div>
          <div className="stat-value">{summary.cumulativeGpa10.toFixed(2)} / 10</div>
          <div className="stat-meta">Độc lập với ngành học</div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Tổng tín chỉ tích lũy</span>
          </div>
          <div className="stat-value">{summary.totalCredits} TC</div>
          <div className="stat-meta">Hồ sơ: {activeProfile.profileName}</div>
        </div>

        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Quy chế quy đổi điểm</span>
            <StatusBadge
              variant={scaleConfig?.isReference ? 'demo' : 'implemented'}
              label={scaleConfig?.isReference ? 'Tham khảo' : 'Đã tùy chỉnh'}
            />
          </div>
          <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>
            {scaleConfig?.presetName}
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setShowScaleEditor((v) => !v)}
          >
            <SlidersHorizontal size={14} />
            <span>{showScaleEditor ? 'Ẩn bảng quy đổi' : 'Xem / Sửa quy đổi'}</span>
          </button>
        </div>
      </div>

      {/* Cấu hình bảng quy đổi điểm theo trường */}
      {showScaleEditor && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                Bảng quy đổi điểm — {activeUniversity.code}
              </h3>
              <p className="card-subtitle">{scaleConfig?.note}</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={submitting}
                onClick={handleResetScale}
              >
                <RotateCcw size={14} />
                <span>Khôi phục mặc định</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={submitting}
                onClick={handleSaveScale}
              >
                Lưu bảng quy đổi & Quy đổi lại
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mốc tối thiểu (Hệ 10)</th>
                  <th>Điểm hệ 4</th>
                  <th>Điểm chữ</th>
                </tr>
              </thead>
              <tbody>
                {draftRules.map((rule, idx) => (
                  <tr key={`${rule.letter}-${idx}`}>
                    <td>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        value={rule.minScore10}
                        onChange={(e) => {
                          const next = [...draftRules];
                          next[idx] = { ...next[idx], minScore10: e.target.value };
                          setDraftRules(next);
                        }}
                        style={{ width: '90px', padding: '4px 8px' }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="4"
                        value={rule.score4}
                        onChange={(e) => {
                          const next = [...draftRules];
                          next[idx] = { ...next[idx], score4: e.target.value };
                          setDraftRules(next);
                        }}
                        style={{ width: '90px', padding: '4px 8px' }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={rule.letter}
                        onChange={(e) => {
                          const next = [...draftRules];
                          next[idx] = { ...next[idx], letter: e.target.value };
                          setDraftRules(next);
                        }}
                        style={{ width: '80px', padding: '4px 8px' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Form thêm / chỉnh sửa môn học */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              {editingGradeId ? 'Chỉnh sửa điểm môn học' : 'Thêm môn học tính GPA'}
            </h3>
            <p className="card-subtitle">
              Hệ thống tự động quy đổi sang thang 4 theo cấu hình của {activeUniversity.code}.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmitGrade}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="gpa-term">Học kỳ</label>
              <select
                id="gpa-term"
                value={form.termName}
                onChange={(e) => setForm({ ...form, termName: e.target.value })}
              >
                {TERM_OPTIONS.filter((t) => t !== 'Chưa thiết lập').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="Chưa phân học kỳ">Chưa phân học kỳ</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="gpa-code">Mã môn học</label>
              <input
                id="gpa-code"
                type="text"
                required
                placeholder="VD: IT001"
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="gpa-name">Tên môn học</label>
              <input
                id="gpa-name"
                type="text"
                required
                placeholder="VD: Nhập môn Lập trình"
                value={form.courseName}
                onChange={(e) => setForm({ ...form, courseName: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="gpa-credits">Số tín chỉ</label>
              <input
                id="gpa-credits"
                type="number"
                min="1"
                max="30"
                required
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="gpa-score10">Điểm hệ 10</label>
              <input
                id="gpa-score10"
                type="number"
                step="0.01"
                min="0"
                max="10"
                required
                placeholder="0.0 - 10.0"
                value={form.score10}
                onChange={(e) => setForm({ ...form, score10: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Plus size={16} />
                <span>{editingGradeId ? 'Cập nhật' : 'Thêm môn'}</span>
              </button>
              {editingGradeId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingGradeId(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Hủy
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* GPA theo học kỳ + Lịch sử điểm */}
      <div className="dashboard-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Lịch sử điểm môn học</h3>
            <StatusBadge variant="implemented" label={`${grades.length} môn`} />
          </div>

          {grades.length === 0 ? (
            <div className="notice-box">
              Chưa có môn học nào trong hồ sơ {activeProfile.profileName}. Hãy thêm môn học đầu tiên ở phía trên.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã / Tên môn</th>
                    <th>Học kỳ</th>
                    <th>TC</th>
                    <th>Hệ 10</th>
                    <th>Hệ 4</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {grades.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <strong>{g.courseCode}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          {g.courseName}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>{g.termName}</td>
                      <td>{g.credits}</td>
                      <td>{g.score10.toFixed(2)}</td>
                      <td>
                        <strong>{g.score4.toFixed(2)}</strong> ({g.letterGrade})
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            aria-label={`Sửa ${g.courseCode}`}
                            onClick={() => handleEditGrade(g)}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            aria-label={`Xóa ${g.courseCode}`}
                            disabled={submitting}
                            onClick={() => handleDeleteGrade(g.id)}
                          >
                            <Trash2 size={13} />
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

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">GPA theo từng học kỳ</h3>
          </div>

          {summary.termSummaries.length === 0 ? (
            <div className="notice-box">Chưa có dữ liệu học kỳ để thống kê.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Học kỳ</th>
                    <th>Số môn</th>
                    <th>Tín chỉ</th>
                    <th>GPA (Hệ 4)</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.termSummaries.map((t) => (
                    <tr key={t.termName}>
                      <td>{t.termName}</td>
                      <td>{t.courseCount}</td>
                      <td>{t.credits}</td>
                      <td>
                        <strong>{t.gpa4.toFixed(2)}</strong> (Hệ 10: {t.gpa10.toFixed(2)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
