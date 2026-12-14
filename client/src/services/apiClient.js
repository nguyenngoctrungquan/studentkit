const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const TOKEN_STORAGE_KEY = 'studentkit_auth_token';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

async function request(path, { method = 'GET', body, isFormData = false, token } = {}) {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  const activeToken = token !== undefined ? token : getStoredToken();
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      `Không thể kết nối tới Backend (${API_BASE_URL}). Hãy đảm bảo server đang chạy.`
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Lỗi máy chủ (HTTP ${response.status}).`);
    err.status = response.status;
    throw err;
  }
  return data;
}

async function downloadAuthenticatedBlob(endpointPath, fallbackFileName, errorMessage) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${endpointPath}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error(errorMessage || 'Không tải được tệp.');
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fallbackFileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export const apiClient = {
  getHealth: () => request('/health'),
  getUniversities: () => request('/universities'),

  // Auth & Tài khoản (GĐ6)
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, token: '' }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, token: '' }),
  getMe: () => request('/auth/me'),
  updateMe: (payload) => request('/auth/me', { method: 'PUT', body: payload }),

  // Hồ sơ trường (GĐ2 & GĐ6)
  getProfiles: () => request('/profiles'),
  activateProfile: (payload) =>
    request('/profiles/activate', { method: 'POST', body: payload }),
  updateProfileTerm: (profileId, termName) =>
    request(`/profiles/${profileId}/term`, { method: 'PUT', body: { termName } }),
  updateProfileStudentCode: (profileId, studentCode) =>
    request(`/profiles/${profileId}/student-code`, {
      method: 'PUT',
      body: { studentCode },
    }),
  downloadProfileBackup: (profileId, universityCode) =>
    downloadAuthenticatedBlob(
      `/profiles/${profileId}/backup`,
      `studentkit-backup-${(universityCode || 'profile').toLowerCase()}.json`,
      'Không tải được bản sao lưu dữ liệu hồ sơ.'
    ),

  // GPA (GĐ3)
  getGpaOverview: (_userId, profileId) => request(`/profiles/${profileId}/gpa`),
  updateGradeScale: (_userId, profileId, payload) =>
    request(`/profiles/${profileId}/gpa/scale`, { method: 'PUT', body: payload }),
  addGrade: (_userId, profileId, payload) =>
    request(`/profiles/${profileId}/gpa/grades`, { method: 'POST', body: payload }),
  updateGrade: (_userId, profileId, gradeId, payload) =>
    request(`/profiles/${profileId}/gpa/grades/${gradeId}`, {
      method: 'PUT',
      body: payload,
    }),
  deleteGrade: (_userId, profileId, gradeId) =>
    request(`/profiles/${profileId}/gpa/grades/${gradeId}`, { method: 'DELETE' }),

  // Thời khóa biểu (GĐ3)
  getScheduleOverview: (_userId, profileId) =>
    request(`/profiles/${profileId}/schedules`),
  lookupScheduleByMssv: (_userId, profileId, payload) =>
    request(`/profiles/${profileId}/schedules/lookup-mssv`, {
      method: 'POST',
      body: payload,
    }),
  uploadScheduleFile: (_userId, profileId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/profiles/${profileId}/schedules/upload`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },
  updateScheduleCustom: (_userId, profileId, scheduleId, payload) =>
    request(`/profiles/${profileId}/schedules/${scheduleId}`, {
      method: 'PUT',
      body: payload,
    }),
  deleteScheduleItem: (_userId, profileId, scheduleId) =>
    request(`/profiles/${profileId}/schedules/${scheduleId}`, {
      method: 'DELETE',
    }),
  downloadSampleScheduleCsv: (_userId, profileId, universityCode) =>
    downloadAuthenticatedBlob(
      `/profiles/${profileId}/schedules/sample-csv`,
      `tkb-mau-${(universityCode || 'demo').toLowerCase()}.csv`,
      'Không tải được file CSV mẫu.'
    ),

  // Kho học tập (GĐ4)
  getStudyHubFilters: ({ universityId = '', facultyId = '', majorId = '', intakeYear = '' }) => {
    const params = new URLSearchParams();
    if (universityId) params.set('universityId', universityId);
    if (facultyId) params.set('facultyId', facultyId);
    if (majorId) params.set('majorId', majorId);
    if (intakeYear) params.set('intakeYear', intakeYear);
    return request(`/study-hub/filters?${params.toString()}`);
  },
  getStudyHubSubjects: ({ curriculumId = '', search = '' }) => {
    const params = new URLSearchParams();
    if (curriculumId) params.set('curriculumId', curriculumId);
    if (search) params.set('search', search);
    return request(`/study-hub/subjects?${params.toString()}`);
  },
  getStudyHubSubjectDetail: (universitySubjectId) =>
    request(`/study-hub/subjects/${universitySubjectId}`),
  getStudyHubPreference: (_userId, profileId) =>
    request(`/profiles/${profileId}/study-hub-preference`),
  saveStudyHubPreference: (_userId, profileId, payload) =>
    request(`/profiles/${profileId}/study-hub-preference`, {
      method: 'PUT',
      body: payload,
    }),

  // Điểm rèn luyện (GĐ5)
  getTrainingPoints: (
    _userId,
    profileId,
    { search = '', universityId = '', category = '', termName = '', timeFilter = 'all' } = {}
  ) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (universityId) params.set('universityId', universityId);
    if (category) params.set('category', category);
    if (termName) params.set('termName', termName);
    if (timeFilter) params.set('timeFilter', timeFilter);
    return request(`/profiles/${profileId}/training-points?${params.toString()}`);
  },
  updateActivityRecord: (_userId, profileId, activityId, payload) =>
    request(`/profiles/${profileId}/training-points/activities/${activityId}`, {
      method: 'PUT',
      body: payload,
    }),
  uploadActivityEvidence: (_userId, profileId, activityId, file, note = '') => {
    const formData = new FormData();
    formData.append('file', file);
    if (note) formData.append('note', note);
    return request(
      `/profiles/${profileId}/training-points/activities/${activityId}/evidences`,
      {
        method: 'POST',
        body: formData,
        isFormData: true,
      }
    );
  },
  downloadActivityEvidence: (_userId, profileId, evidenceId, fileName) =>
    downloadAuthenticatedBlob(
      `/profiles/${profileId}/training-points/evidences/${evidenceId}/download`,
      fileName || 'minh-chung',
      'Không tải được file minh chứng.'
    ),
  deleteActivityEvidence: (_userId, profileId, evidenceId) =>
    request(`/profiles/${profileId}/training-points/evidences/${evidenceId}`, {
      method: 'DELETE',
    }),

  // Đóng góp & Kiểm duyệt (GĐ6)
  createSubmission: (payload) =>
    request('/submissions', { method: 'POST', body: payload }),
  listMySubmissions: () => request('/submissions/mine'),
  listAllSubmissions: (status = 'all') =>
    request(`/admin/submissions?status=${encodeURIComponent(status)}`),
  reviewSubmission: (submissionId, payload) =>
    request(`/admin/submissions/${submissionId}/review`, {
      method: 'POST',
      body: payload,
    }),
  listPendingTrainingVerifications: () => request('/admin/training-verifications'),
  verifyTrainingRecord: (recordId, payload) =>
    request(`/admin/training-verifications/${recordId}`, {
      method: 'POST',
      body: payload,
    }),
  listAdminUsers: () => request('/admin/users'),
  updateAdminUserRole: (userId, role) =>
    request(`/admin/users/${userId}/role`, { method: 'PUT', body: { role } }),
};
