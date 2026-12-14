import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { readStore, writeStore } from './localDemoRepository.js';
import { ACTIVITIES_SEED } from '../data/activitiesSeed.js';
import {
  hashPassword,
  verifyPassword,
  signAuthToken,
} from '../utils/authSecurity.js';

const ALLOWED_ROLES = new Set(['student', 'moderator', 'admin']);
const ALLOWED_SUBMISSION_TYPES = new Set(['material', 'activity', 'grade_scale']);

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName ?? user.full_name,
    role: user.role,
    createdAt: user.createdAt ?? user.created_at,
  };
}

function validateRegisterInput({ email, password, fullName }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw badRequest('Email không hợp lệ.');
  }
  if (!cleanName || cleanName.length < 2) {
    throw badRequest('Họ tên phải có ít nhất 2 ký tự.');
  }
  if (cleanPassword.length < 6) {
    throw badRequest('Mật khẩu phải có ít nhất 6 ký tự.');
  }

  return { cleanEmail, cleanName, cleanPassword };
}

/* ============================================================================
 * 1. Local JSON DEMO implementation
 * ========================================================================== */
const localAuthModerationRepository = {
  async register({ email, password, fullName }) {
    const { cleanEmail, cleanName, cleanPassword } = validateRegisterInput({
      email,
      password,
      fullName,
    });
    const store = await readStore();
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      const err = new Error('Email này đã được đăng ký.');
      err.status = 409;
      throw err;
    }

    const newUser = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      fullName: cleanName,
      role: 'student',
      passwordHash: hashPassword(cleanPassword),
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    await writeStore(store);

    const safeUser = sanitizeUser(newUser);
    return { user: safeUser, token: signAuthToken(safeUser) };
  },

  async login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const store = await readStore();
    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
      const err = new Error('Email hoặc mật khẩu không đúng.');
      err.status = 401;
      throw err;
    }

    const safeUser = sanitizeUser(user);
    return { user: safeUser, token: signAuthToken(safeUser) };
  },

  async updateMe(userId, { fullName }) {
    const cleanName = String(fullName || '').trim();
    if (cleanName.length < 2) {
      throw badRequest('Họ tên phải có ít nhất 2 ký tự.');
    }
    const store = await readStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      const err = new Error('Không tìm thấy tài khoản.');
      err.status = 404;
      throw err;
    }
    store.users[idx] = {
      ...store.users[idx],
      fullName: cleanName,
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
    return sanitizeUser(store.users[idx]);
  },

  async listUsers() {
    const store = await readStore();
    return store.users.map(sanitizeUser);
  },

  async updateUserRole(actorUserId, targetUserId, nextRole) {
    if (!ALLOWED_ROLES.has(nextRole)) {
      throw badRequest('Vai trò phân quyền không hợp lệ.');
    }
    if (actorUserId === targetUserId && nextRole !== 'admin') {
      throw badRequest('Không thể tự hạ quyền admin của chính mình.');
    }
    const store = await readStore();
    const idx = store.users.findIndex((u) => u.id === targetUserId);
    if (idx === -1) {
      const err = new Error('Không tìm thấy người dùng.');
      err.status = 404;
      throw err;
    }
    store.users[idx] = { ...store.users[idx], role: nextRole };
    await writeStore(store);
    return sanitizeUser(store.users[idx]);
  },

  async createSubmission(userId, { profileId = null, universityId = null, targetType, title, payload = {} }) {
    if (!ALLOWED_SUBMISSION_TYPES.has(targetType)) {
      throw badRequest('Loại đóng góp không hợp lệ.');
    }
    const cleanTitle = String(title || '').trim();
    if (cleanTitle.length < 4) {
      throw badRequest('Tiêu đề đóng góp phải có ít nhất 4 ký tự.');
    }

    const store = await readStore();
    const submission = {
      id: crypto.randomUUID(),
      userId,
      profileId,
      universityId,
      targetType,
      title: cleanTitle,
      payload,
      status: 'pending',
      reviewNote: '',
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
    };

    store.submissions.push(submission);
    await writeStore(store);
    return submission;
  },

  async listMySubmissions(userId) {
    const store = await readStore();
    return store.submissions
      .filter((s) => s.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async listAllSubmissions(statusFilter = 'all') {
    const store = await readStore();
    const userMap = new Map(store.users.map((u) => [u.id, sanitizeUser(u)]));

    return store.submissions
      .filter((s) => statusFilter === 'all' || s.status === statusFilter)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((s) => ({
        ...s,
        author: userMap.get(s.userId) || null,
      }));
  },

  async reviewSubmission(reviewerId, submissionId, { decision, reviewNote = '' }) {
    if (!['approved', 'rejected'].includes(decision)) {
      throw badRequest('Quyết định kiểm duyệt phải là approved hoặc rejected.');
    }

    const store = await readStore();
    const idx = store.submissions.findIndex((s) => s.id === submissionId);
    if (idx === -1) {
      const err = new Error('Không tìm thấy mục đóng góp.');
      err.status = 404;
      throw err;
    }

    const submission = store.submissions[idx];
    if (submission.status !== 'pending') {
      throw badRequest('Mục đóng góp này đã được kiểm duyệt trước đó.');
    }

    const now = new Date().toISOString();
    store.submissions[idx] = {
      ...submission,
      status: decision,
      reviewNote: String(reviewNote || '').trim(),
      reviewedBy: reviewerId,
      reviewedAt: now,
    };

    // Nếu được duyệt, xuất bản ra hệ thống chung tương ứng
    if (decision === 'approved') {
      if (submission.targetType === 'material') {
        store.customMaterials.push({
          id: `mat-contrib-${crypto.randomUUID().slice(0, 8)}`,
          subjectId: submission.payload?.subjectId || 'sub-dsa',
          universitySubjectId: submission.payload?.universitySubjectId || null,
          type: submission.payload?.materialType || 'document',
          chapter: submission.payload?.chapter || null,
          title: submission.title,
          content: submission.payload?.content || '',
          answerHint: submission.payload?.answerHint || null,
          status: 'approved',
          isDemo: false,
        });
      } else if (submission.targetType === 'activity') {
        const startAt = submission.payload?.startAt || now;
        const endAt = submission.payload?.endAt || startAt;
        store.customActivities.push({
          id: `act-contrib-${crypto.randomUUID().slice(0, 8)}`,
          universityId: submission.universityId || null,
          title: submission.title,
          category: submission.payload?.category || 'Học thuật',
          description: submission.payload?.description || '',
          termName: submission.payload?.termName || 'Học kỳ 1 (2026 - 2027)',
          startAt,
          endAt,
          location: submission.payload?.location || 'Theo thông báo trường',
          expectedPoints: Number(submission.payload?.expectedPoints) || 4,
          officialSourceLabel:
            submission.payload?.officialSourceLabel || 'Đã kiểm duyệt bởi Quản trị viên',
          officialSourceUrl: submission.payload?.officialSourceUrl || null,
          isOfficial: true,
          isDemo: false,
        });
      }
    }

    await writeStore(store);
    return store.submissions[idx];
  },

  async listPendingTrainingVerifications() {
    const store = await readStore();
    const userMap = new Map(store.users.map((u) => [u.id, sanitizeUser(u)]));
    const profileMap = new Map(store.profiles.map((p) => [p.id, p]));
    const actMap = new Map(
      [...ACTIVITIES_SEED, ...(store.customActivities || [])].map((a) => [a.id, a])
    );

    return store.activityRecords
      .filter((r) => r.verificationStatus === 'pending_review')
      .map((r) => {
        const profile = profileMap.get(r.profileId);
        const activity = actMap.get(r.activityId);
        const evidences = store.activityEvidences.filter(
          (e) => e.activityRecordId === r.id
        );
        return {
          ...r,
          profileName: profile?.profileName || '',
          student: profile ? userMap.get(profile.userId) : null,
          activityTitle: activity?.title || r.activityId,
          expectedPoints: activity?.expectedPoints || 0,
          evidenceCount: evidences.length,
        };
      });
  },

  async verifyTrainingRecord(recordId, { decision, officialPoints }) {
    if (!['confirmed', 'unverified'].includes(decision)) {
      throw badRequest('Trạng thái xác nhận không hợp lệ.');
    }

    const store = await readStore();
    const idx = store.activityRecords.findIndex((r) => r.id === recordId);
    if (idx === -1) {
      const err = new Error('Không tìm thấy bản ghi hoạt động cần xác nhận.');
      err.status = 404;
      throw err;
    }

    const pts = Number(officialPoints);
    if (decision === 'confirmed' && (Number.isNaN(pts) || pts < 0)) {
      throw badRequest('Điểm chính thức không hợp lệ.');
    }

    store.activityRecords[idx] = {
      ...store.activityRecords[idx],
      verificationStatus: decision,
      officialPoints: decision === 'confirmed' ? pts : null,
      updatedAt: new Date().toISOString(),
    };

    await writeStore(store);
    return store.activityRecords[idx];
  },
};

/* ============================================================================
 * 2. Supabase PostgreSQL implementation
 * ========================================================================== */
const supabaseAuthModerationRepository = {
  async register({ email, password, fullName }) {
    const { cleanEmail, cleanName, cleanPassword } = validateRegisterInput({
      email,
      password,
      fullName,
    });

    const { data: existing, error: findErr } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (findErr) throw findErr;
    if (existing) {
      const err = new Error('Email này đã được đăng ký.');
      err.status = 409;
      throw err;
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .insert({
        email: cleanEmail,
        full_name: cleanName,
        role: 'student',
        password_hash: hashPassword(cleanPassword),
      })
      .select('id, email, full_name, role, created_at')
      .single();

    if (error) throw error;
    const safeUser = sanitizeUser(data);
    return { user: safeUser, token: signAuthToken(safeUser) };
  },

  async login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role, password_hash, created_at')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error) throw error;

    // Cho phép 3 tài khoản seed GĐ2/GĐ6 đăng nhập nhanh với mật khẩu '123456' nếu chưa có password_hash
    const isSeedDemo =
      !user?.password_hash &&
      cleanEmail.endsWith('@studentkit.local') &&
      cleanPassword === '123456';

    if (!user || (!isSeedDemo && !verifyPassword(cleanPassword, user.password_hash))) {
      const err = new Error('Email hoặc mật khẩu không đúng.');
      err.status = 401;
      throw err;
    }

    const safeUser = sanitizeUser(user);
    return { user: safeUser, token: signAuthToken(safeUser) };
  },

  async updateMe(userId, { fullName }) {
    const cleanName = String(fullName || '').trim();
    if (cleanName.length < 2) {
      throw badRequest('Họ tên phải có ít nhất 2 ký tự.');
    }
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ full_name: cleanName, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select('id, email, full_name, role, created_at')
      .single();

    if (error) throw error;
    return sanitizeUser(data);
  },

  async listUsers() {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role, created_at')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data || []).map(sanitizeUser);
  },

  async updateUserRole(actorUserId, targetUserId, nextRole) {
    if (!ALLOWED_ROLES.has(nextRole)) {
      throw badRequest('Vai trò phân quyền không hợp lệ.');
    }
    if (actorUserId === targetUserId && nextRole !== 'admin') {
      throw badRequest('Không thể tự hạ quyền admin của chính mình.');
    }
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role: nextRole, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select('id, email, full_name, role, created_at')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy người dùng.');
      err.status = 404;
      throw err;
    }
    return sanitizeUser(data);
  },

  async createSubmission(userId, { profileId = null, universityId = null, targetType, title, payload = {} }) {
    if (!ALLOWED_SUBMISSION_TYPES.has(targetType)) {
      throw badRequest('Loại đóng góp không hợp lệ.');
    }
    const cleanTitle = String(title || '').trim();
    if (cleanTitle.length < 4) {
      throw badRequest('Tiêu đề đóng góp phải có ít nhất 4 ký tự.');
    }

    const { data, error } = await supabaseAdmin
      .from('submissions')
      .insert({
        user_id: userId,
        profile_id: profileId,
        university_id: universityId,
        target_type: targetType,
        title: cleanTitle,
        payload,
      })
      .select('*')
      .single();

    if (error) throw error;
    return {
      id: data.id,
      userId: data.user_id,
      profileId: data.profile_id,
      universityId: data.university_id,
      targetType: data.target_type,
      title: data.title,
      payload: data.payload,
      status: data.status,
      reviewNote: data.review_note,
      reviewedBy: data.reviewed_by,
      reviewedAt: data.reviewed_at,
      createdAt: data.created_at,
    };
  },

  async listMySubmissions(userId) {
    const { data, error } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      profileId: r.profile_id,
      universityId: r.university_id,
      targetType: r.target_type,
      title: r.title,
      payload: r.payload,
      status: r.status,
      reviewNote: r.review_note,
      reviewedBy: r.reviewed_by,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
    }));
  },

  async listAllSubmissions(statusFilter = 'all') {
    let query = supabaseAdmin
      .from('submissions')
      .select('*, users!submissions_user_id_fkey(id, email, full_name, role)')
      .order('created_at', { ascending: false });

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      profileId: r.profile_id,
      universityId: r.university_id,
      targetType: r.target_type,
      title: r.title,
      payload: r.payload,
      status: r.status,
      reviewNote: r.review_note,
      reviewedBy: r.reviewed_by,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
      author: r.users ? sanitizeUser(r.users) : null,
    }));
  },

  async reviewSubmission(reviewerId, submissionId, { decision, reviewNote = '' }) {
    if (!['approved', 'rejected'].includes(decision)) {
      throw badRequest('Quyết định kiểm duyệt phải là approved hoặc rejected.');
    }

    const { data: submission, error: findErr } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .eq('id', submissionId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!submission) {
      const err = new Error('Không tìm thấy mục đóng góp.');
      err.status = 404;
      throw err;
    }
    if (submission.status !== 'pending') {
      throw badRequest('Mục đóng góp này đã được kiểm duyệt trước đó.');
    }

    const now = new Date().toISOString();
    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('submissions')
      .update({
        status: decision,
        review_note: String(reviewNote || '').trim(),
        reviewed_by: reviewerId,
        reviewed_at: now,
      })
      .eq('id', submissionId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    if (decision === 'approved') {
      if (submission.target_type === 'material') {
        await supabaseAdmin.from('materials').insert({
          id: `mat-contrib-${crypto.randomUUID().slice(0, 8)}`,
          subject_id: submission.payload?.subjectId || 'sub-dsa',
          university_subject_id: submission.payload?.universitySubjectId || null,
          type: submission.payload?.materialType || 'document',
          chapter: submission.payload?.chapter || null,
          title: submission.title,
          content: submission.payload?.content || '',
          answer_hint: submission.payload?.answerHint || null,
          status: 'approved',
          is_demo: false,
        });
      } else if (submission.target_type === 'activity') {
        const startAt = submission.payload?.startAt || now;
        const endAt = submission.payload?.endAt || startAt;
        await supabaseAdmin.from('activities').insert({
          id: `act-contrib-${crypto.randomUUID().slice(0, 8)}`,
          university_id: submission.university_id || null,
          title: submission.title,
          category: submission.payload?.category || 'Học thuật',
          description: submission.payload?.description || '',
          term_name: submission.payload?.termName || 'Học kỳ 1 (2026 - 2027)',
          start_at: startAt,
          end_at: endAt,
          location: submission.payload?.location || 'Theo thông báo trường',
          expected_points: Number(submission.payload?.expectedPoints) || 4,
          official_source_label:
            submission.payload?.officialSourceLabel || 'Đã kiểm duyệt bởi Quản trị viên',
          official_source_url: submission.payload?.officialSourceUrl || null,
          is_official: true,
          is_demo: false,
        });
      }
    }

    return updated;
  },

  async listPendingTrainingVerifications() {
    const { data, error } = await supabaseAdmin
      .from('activity_records')
      .select('*, activities(title, expected_points), user_university_profiles(profile_name, users(id, email, full_name))')
      .eq('verification_status', 'pending_review');

    if (error) throw error;
    return (data || []).map((r) => ({
      id: r.id,
      profileId: r.profile_id,
      activityId: r.activity_id,
      termName: r.term_name,
      participationStatus: r.participation_status,
      verificationStatus: r.verification_status,
      profileName: r.user_university_profiles?.profile_name || '',
      student: r.user_university_profiles?.users
        ? sanitizeUser(r.user_university_profiles.users)
        : null,
      activityTitle: r.activities?.title || r.activity_id,
      expectedPoints: r.activities?.expected_points || 0,
    }));
  },

  async verifyTrainingRecord(recordId, { decision, officialPoints }) {
    if (!['confirmed', 'unverified'].includes(decision)) {
      throw badRequest('Trạng thái xác nhận không hợp lệ.');
    }
    const pts = Number(officialPoints);
    if (decision === 'confirmed' && (Number.isNaN(pts) || pts < 0)) {
      throw badRequest('Điểm chính thức không hợp lệ.');
    }

    const { data, error } = await supabaseAdmin
      .from('activity_records')
      .update({
        verification_status: decision,
        official_points: decision === 'confirmed' ? pts : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', recordId)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy bản ghi hoạt động cần xác nhận.');
      err.status = 404;
      throw err;
    }
    return data;
  },
};

export const authAndModerationRepository = env.isSupabaseConfigured
  ? supabaseAuthModerationRepository
  : localAuthModerationRepository;
