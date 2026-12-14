import React, { useState, useEffect, useCallback } from 'react';
import { Send, Check, X, Shield } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { StatusBadge } from '../common/StatusBadge';

const SUBMISSION_STATUS_BADGE = {
  pending: { variant: 'demo', label: 'Chờ duyệt' },
  approved: { variant: 'implemented', label: 'Đã duyệt' },
  rejected: { variant: 'planned', label: 'Từ chối' },
};

/**
 * Khối Đóng góp nội dung (cho tất cả người dùng) và Kiểm duyệt / Phân quyền (Moderator / Admin).
 */
export function SubmissionsAndAdminPanel({
  currentUser,
  activeProfile,
  activeUniversity,
}) {
  const isModeratorOrAdmin =
    currentUser?.role === 'moderator' || currentUser?.role === 'admin';
  const isAdmin = currentUser?.role === 'admin';

  const [mySubmissions, setMySubmissions] = useState([]);
  const [adminSubmissions, setAdminSubmissions] = useState([]);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);

  const [targetType, setTargetType] = useState('material');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectId, setSubjectId] = useState('sub-dsa');
  const [materialType, setMaterialType] = useState('document');
  const [activityCategory, setActivityCategory] = useState('Học thuật');
  const [expectedPoints, setExpectedPoints] = useState('4');

  const [reviewNotes, setReviewNotes] = useState({});
  const [officialPointsDraft, setOfficialPointsDraft] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const mineRes = await apiClient.listMySubmissions();
      setMySubmissions(mineRes.submissions || []);

      if (isModeratorOrAdmin) {
        const [allSubRes, verRes] = await Promise.all([
          apiClient.listAllSubmissions('all'),
          apiClient.listPendingTrainingVerifications(),
        ]);
        setAdminSubmissions(allSubRes.submissions || []);
        setPendingVerifications(verRes.records || []);
      }
      if (isAdmin) {
        const usersRes = await apiClient.listAdminUsers();
        setAdminUsers(usersRes.users || []);
      }
    } catch (err) {
      setError(err.message || 'Không tải được dữ liệu đóng góp và kiểm duyệt.');
    }
  }, [isModeratorOrAdmin, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateSubmission = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const payload =
        targetType === 'material'
          ? { subjectId, materialType, content }
          : targetType === 'activity'
            ? {
                category: activityCategory,
                description: content,
                expectedPoints: Number(expectedPoints) || 4,
              }
            : { description: content };

      await apiClient.createSubmission({
        profileId: activeProfile?.id || null,
        universityId: activeUniversity?.id || null,
        targetType,
        title,
        payload,
      });

      setTitle('');
      setContent('');
      setSuccessMsg('Đã gửi đóng góp! Nội dung sẽ xuất hiện sau khi được kiểm duyệt.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Không gửi được đóng góp.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (submissionId, decision) => {
    setSubmitting(true);
    setError('');
    try {
      await apiClient.reviewSubmission(submissionId, {
        decision,
        reviewNote: reviewNotes[submissionId] || '',
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Không xử lý được kiểm duyệt.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTraining = async (record, decision) => {
    setSubmitting(true);
    setError('');
    try {
      const pts =
        officialPointsDraft[record.id] !== undefined
          ? Number(officialPointsDraft[record.id])
          : record.expectedPoints;
      await apiClient.verifyTrainingRecord(record.id, {
        decision,
        officialPoints: decision === 'confirmed' ? pts : 0,
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Không xác nhận được điểm rèn luyện.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    setSubmitting(true);
    setError('');
    try {
      await apiClient.updateAdminUserRole(userId, nextRole);
      await loadData();
    } catch (err) {
      setError(err.message || 'Không cập nhật được phân quyền.');
    } finally {
      setSubmitting(false);
    }
  };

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

      {successMsg && (
        <div
          className="notice-box"
          style={{ backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}
        >
          {successMsg}
        </div>
      )}

      {/* Khối đóng góp nội dung */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Đóng góp nội dung & Đề xuất dữ liệu</h3>
            <p className="card-subtitle">
              Mọi đóng góp đều đi qua hàng đợi kiểm duyệt trước khi xuất bản ra hệ thống chung.
            </p>
          </div>
          <StatusBadge variant="implemented" label="Đóng góp • GĐ6" />
        </div>

        <form onSubmit={handleCreateSubmission} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="sub-type">Loại đóng góp</label>
              <select
                id="sub-type"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
              >
                <option value="material">Tài liệu / Câu hỏi (Kho học tập)</option>
                <option value="activity">Hoạt động rèn luyện mới</option>
                <option value="grade_scale">Đề xuất quy chế điểm trường</option>
              </select>
            </div>

            {targetType === 'material' && (
              <>
                <div className="form-field">
                  <label htmlFor="sub-subject">Môn học chuẩn hóa</label>
                  <select
                    id="sub-subject"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                  >
                    <option value="sub-dsa">STD-DSA — Cấu trúc dữ liệu & Giải thuật</option>
                    <option value="sub-db">STD-DB — Cơ sở dữ liệu</option>
                    <option value="sub-se">STD-SE — Nhập môn CNPM</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="sub-mat-type">Mục học liệu</label>
                  <select
                    id="sub-mat-type"
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                  >
                    <option value="document">Tài liệu học tập</option>
                    <option value="theory">Lý thuyết</option>
                    <option value="exercise">Bài tập</option>
                    <option value="review">Câu hỏi ôn tập</option>
                    <option value="mock_exam">Đề thi thử</option>
                  </select>
                </div>
              </>
            )}

            {targetType === 'activity' && (
              <>
                <div className="form-field">
                  <label htmlFor="sub-act-cat">Phân loại hoạt động</label>
                  <select
                    id="sub-act-cat"
                    value={activityCategory}
                    onChange={(e) => setActivityCategory(e.target.value)}
                  >
                    <option value="Học thuật">Học thuật</option>
                    <option value="Nghiên cứu">Nghiên cứu</option>
                    <option value="Tình nguyện">Tình nguyện</option>
                    <option value="Kỹ năng">Kỹ năng</option>
                    <option value="Thể thao - Văn nghệ">Thể thao - Văn nghệ</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="sub-act-pts">Điểm dự kiến</label>
                  <input
                    id="sub-act-pts"
                    type="number"
                    min="1"
                    max="20"
                    value={expectedPoints}
                    onChange={(e) => setExpectedPoints(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="sub-title">Tiêu đề đóng góp</label>
            <input
              id="sub-title"
              type="text"
              required
              minLength={4}
              placeholder="VD: Tổng hợp đề thi thử CTDL&GT UIT hoặc Ngày hội IT..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="sub-content">Nội dung / Mô tả chi tiết</label>
            <textarea
              id="sub-content"
              rows="3"
              required
              placeholder="Nhập nội dung tài liệu, mô tả hoạt động hoặc dẫn nguồn chính thức..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              <Send size={14} />
              <span>Gửi đóng góp chờ kiểm duyệt</span>
            </button>
          </div>
        </form>

        <div>
          <strong style={{ fontSize: '0.9rem' }}>
            Đóng góp của tôi ({mySubmissions.length})
          </strong>
          {mySubmissions.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: '8px 0 0' }}>
              Bạn chưa gửi đóng góp nào.
            </p>
          ) : (
            <div className="table-responsive" style={{ marginTop: '10px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Loại</th>
                    <th>Trạng thái</th>
                    <th>Ghi chú kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody>
                  {mySubmissions.map((s) => {
                    const badge = SUBMISSION_STATUS_BADGE[s.status] || SUBMISSION_STATUS_BADGE.pending;
                    return (
                      <tr key={s.id}>
                        <td>{s.title}</td>
                        <td><code>{s.targetType}</code></td>
                        <td>
                          <StatusBadge variant={badge.variant} label={badge.label} />
                        </td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                          {s.reviewNote || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Khu vực dành riêng cho Moderator & Admin */}
      {isModeratorOrAdmin && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Bảng điều khiển Kiểm duyệt (Moderator / Admin)</h3>
              <p className="card-subtitle">
                Duyệt đóng góp cộng đồng và xác nhận điểm rèn luyện chính thức khi có minh chứng hợp lệ.
              </p>
            </div>
            <StatusBadge variant="info" label={`Vai trò: ${currentUser.role}`} />
          </div>

          <h4 style={{ margin: '0 0 10px', fontSize: '0.94rem' }}>
            1. Hàng đợi đóng góp ({adminSubmissions.length})
          </h4>
          {adminSubmissions.length === 0 ? (
            <div className="notice-box" style={{ marginBottom: '18px' }}>
              Hiện chưa có đóng góp nào cần kiểm duyệt.
            </div>
          ) : (
            <div className="table-responsive" style={{ marginBottom: '20px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Đóng góp</th>
                    <th>Người gửi</th>
                    <th>Trạng thái</th>
                    <th>Xử lý</th>
                  </tr>
                </thead>
                <tbody>
                  {adminSubmissions.map((s) => {
                    const badge = SUBMISSION_STATUS_BADGE[s.status] || SUBMISSION_STATUS_BADGE.pending;
                    return (
                      <tr key={s.id}>
                        <td>
                          <strong>{s.title}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            Loại: <code>{s.targetType}</code>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.82rem' }}>
                          {s.author?.fullName || s.userId}
                        </td>
                        <td>
                          <StatusBadge variant={badge.variant} label={badge.label} />
                        </td>
                        <td>
                          {s.status === 'pending' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <input
                                type="text"
                                placeholder="Ghi chú kiểm duyệt..."
                                value={reviewNotes[s.id] || ''}
                                onChange={(e) =>
                                  setReviewNotes((prev) => ({ ...prev, [s.id]: e.target.value }))
                                }
                                style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                              />
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={submitting}
                                  onClick={() => handleReview(s.id, 'approved')}
                                >
                                  <Check size={13} />
                                  <span>Duyệt</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={submitting}
                                  onClick={() => handleReview(s.id, 'rejected')}
                                >
                                  <X size={13} />
                                  <span>Từ chối</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                              {s.reviewNote || 'Đã xử lý'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <h4 style={{ margin: '0 0 10px', fontSize: '0.94rem' }}>
            2. Minh chứng Điểm rèn luyện chờ xác nhận ({pendingVerifications.length})
          </h4>
          {pendingVerifications.length === 0 ? (
            <div className="notice-box" style={{ marginBottom: isAdmin ? '20px' : 0 }}>
              Chưa có minh chứng điểm rèn luyện nào đang chờ xác nhận.
            </div>
          ) : (
            <div className="table-responsive" style={{ marginBottom: isAdmin ? '20px' : 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sinh viên / Hồ sơ</th>
                    <th>Hoạt động</th>
                    <th>Điểm chính thức</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingVerifications.map((rec) => (
                    <tr key={rec.id}>
                      <td>
                        <strong>{rec.student?.fullName || 'Sinh viên'}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                          {rec.profileName}
                        </div>
                      </td>
                      <td>{rec.activityTitle}</td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          value={
                            officialPointsDraft[rec.id] !== undefined
                              ? officialPointsDraft[rec.id]
                              : rec.expectedPoints
                          }
                          onChange={(e) =>
                            setOfficialPointsDraft((prev) => ({
                              ...prev,
                              [rec.id]: e.target.value,
                            }))
                          }
                          style={{ width: '70px', padding: '4px 8px' }}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={submitting}
                            onClick={() => handleVerifyTraining(rec, 'confirmed')}
                          >
                            Xác nhận điểm
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={submitting}
                            onClick={() => handleVerifyTraining(rec, 'unverified')}
                          >
                            Trả lại
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isAdmin && (
            <>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Shield size={16} color="var(--color-primary)" />
                <span>3. Phân quyền người dùng ({adminUsers.length})</span>
              </h4>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Họ tên</th>
                      <th>Email</th>
                      <th>Vai trò</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td>{u.fullName}</td>
                        <td>{u.email}</td>
                        <td>
                          <select
                            value={u.role}
                            disabled={submitting || u.id === currentUser.id}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            style={{ padding: '4px 8px' }}
                          >
                            <option value="student">student</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
