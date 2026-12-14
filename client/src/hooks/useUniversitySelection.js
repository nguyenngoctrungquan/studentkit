import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient, getStoredToken, setStoredToken } from '../services/apiClient';

/**
 * Custom hook quản lý xác thực tài khoản (GĐ6) và Hồ sơ trường Active/Archived (GĐ2).
 */
export function useUniversitySelection() {
  const [health, setHealth] = useState(null);
  const [universities, setUniversities] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [archivedProfiles, setArchivedProfiles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadAuthenticatedState = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setCurrentUser(null);
      setActiveProfile(null);
      setArchivedProfiles([]);
      return;
    }

    try {
      const profilesRes = await apiClient.getProfiles();
      setCurrentUser(profilesRes.user || null);
      setActiveProfile(profilesRes.activeProfile || null);
      setArchivedProfiles(profilesRes.archivedProfiles || []);
    } catch (err) {
      if (err.status === 401) {
        setStoredToken('');
        setCurrentUser(null);
        setActiveProfile(null);
        setArchivedProfiles([]);
        return;
      }
      throw err;
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [healthRes, uniRes] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getUniversities(),
      ]);
      setHealth(healthRes);
      setUniversities(uniRes.universities || []);
      await loadAuthenticatedState();
    } catch (err) {
      setError(err.message || 'Không thể kết nối tới StudentKit.');
    } finally {
      setLoading(false);
    }
  }, [loadAuthenticatedState]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const login = useCallback(
    async ({ email, password }) => {
      setSubmitting(true);
      setError('');
      try {
        const res = await apiClient.login({ email, password });
        setStoredToken(res.token);
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Đăng nhập thất bại.');
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [loadAuthenticatedState]
  );

  const register = useCallback(
    async ({ fullName, email, password }) => {
      setSubmitting(true);
      setError('');
      try {
        const res = await apiClient.register({ fullName, email, password });
        setStoredToken(res.token);
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Đăng ký thất bại.');
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [loadAuthenticatedState]
  );

  const logout = useCallback(() => {
    setStoredToken('');
    setCurrentUser(null);
    setActiveProfile(null);
    setArchivedProfiles([]);
    setError('');
  }, []);

  const updateMe = useCallback(async ({ fullName }) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.updateMe({ fullName });
      setCurrentUser(res.user);
    } catch (err) {
      setError(err.message || 'Không cập nhật được thông tin cá nhân.');
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const updateStudentCode = useCallback(
    async (studentCode) => {
      if (!activeProfile) return;
      setSubmitting(true);
      setError('');
      try {
        await apiClient.updateProfileStudentCode(activeProfile.id, studentCode);
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Không cập nhật được MSSV.');
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [activeProfile, loadAuthenticatedState]
  );

  const createNewProfile = useCallback(
    async (universityId) => {
      setSubmitting(true);
      setError('');
      try {
        await apiClient.activateProfile({ universityId, mode: 'create_new' });
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Không thể tạo hồ sơ trường mới.');
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [loadAuthenticatedState]
  );

  const restoreProfile = useCallback(
    async (profileId) => {
      setSubmitting(true);
      setError('');
      try {
        await apiClient.activateProfile({ mode: 'restore', profileId });
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Không thể khôi phục hồ sơ.');
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [loadAuthenticatedState]
  );

  const setTermForActiveProfile = useCallback(
    async (termName) => {
      if (!activeProfile) return;
      setSubmitting(true);
      setError('');
      try {
        await apiClient.updateProfileTerm(activeProfile.id, termName);
        await loadAuthenticatedState();
      } catch (err) {
        setError(err.message || 'Không thể cập nhật học kỳ.');
      } finally {
        setSubmitting(false);
      }
    },
    [activeProfile, loadAuthenticatedState]
  );

  const activeUniversity = useMemo(
    () => activeProfile?.university || null,
    [activeProfile]
  );

  const currentTerm = activeProfile?.currentTerm || 'Chưa thiết lập';

  return {
    health,
    universities,
    currentUser,
    currentUserId: currentUser?.id || '',
    activeProfile,
    archivedProfiles,
    activeUniversity,
    currentTerm,
    loading,
    submitting,
    error,
    reload: loadAll,
    login,
    register,
    logout,
    updateMe,
    updateStudentCode,
    createNewProfile,
    restoreProfile,
    setTermForActiveProfile,
  };
}
