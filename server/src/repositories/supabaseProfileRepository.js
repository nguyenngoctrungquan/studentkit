import { supabaseAdmin } from '../config/supabase.js';

function mapUniversityRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    shortName: row.short_name,
    city: row.city,
    system: row.system_name,
    dataStatus: row.data_status,
    scheduleSourceNote: row.schedule_source_note,
    searchKeywords: row.search_keywords,
  };
}

function mapUserRow(row) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
}

function mapTermRow(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    name: row.name,
    isCurrent: row.is_current,
    createdAt: row.created_at,
  };
}

function mapProfileRow(row, termsByProfile) {
  const terms = termsByProfile.get(row.id) || [];
  const currentTermObj =
    terms.find((t) => t.id === row.current_term_id) ||
    terms.find((t) => t.isCurrent) ||
    null;

  return {
    id: row.id,
    userId: row.user_id,
    universityId: row.university_id,
    profileName: row.profile_name,
    studentCode: row.student_code || '',
    status: row.status,
    currentTermId: row.current_term_id,
    activatedAt: row.activated_at,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    university: mapUniversityRow(row.universities),
    currentTerm: currentTermObj ? currentTermObj.name : 'Chưa thiết lập',
    terms,
  };
}

/**
 * Repository kết nối trực tiếp Supabase PostgreSQL.
 */
export const supabaseProfileRepository = {
  storageMode: 'supabase',
  databaseLabel: 'Supabase PostgreSQL (Kết nối thật)',

  async listUniversities() {
    const { data, error } = await supabaseAdmin
      .from('universities')
      .select('*')
      .eq('is_active', true)
      .order('code', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapUniversityRow);
  },

  async listDemoUsers() {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role')
      .order('email', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapUserRow);
  },

  async findUserById(userId) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    return data ? mapUserRow(data) : null;
  },

  async listProfilesByUser(userId) {
    const { data: profileRows, error: profileErr } = await supabaseAdmin
      .from('user_university_profiles')
      .select('*, universities(*)')
      .eq('user_id', userId)
      .order('activated_at', { ascending: false });

    if (profileErr) throw profileErr;
    if (!profileRows || profileRows.length === 0) return [];

    const profileIds = profileRows.map((p) => p.id);
    const { data: termRows, error: termErr } = await supabaseAdmin
      .from('academic_terms')
      .select('*')
      .in('profile_id', profileIds)
      .order('created_at', { ascending: true });

    if (termErr) throw termErr;

    const termsByProfile = new Map();
    for (const row of termRows || []) {
      const mapped = mapTermRow(row);
      const list = termsByProfile.get(mapped.profileId) || [];
      list.push(mapped);
      termsByProfile.set(mapped.profileId, list);
    }

    return profileRows.map((row) => mapProfileRow(row, termsByProfile));
  },

  async createAndActivateProfile(userId, universityId) {
    const { data: uniRow, error: uniErr } = await supabaseAdmin
      .from('universities')
      .select('*')
      .eq('id', universityId)
      .maybeSingle();

    if (uniErr) throw uniErr;
    if (!uniRow) {
      const err = new Error('Trường đại học không tồn tại.');
      err.status = 404;
      throw err;
    }

    const now = new Date().toISOString();

    // 1. Archive hồ sơ đang Active (bắt buộc trước khi insert hồ sơ Active mới vì có Unique Index)
    const { error: archiveErr } = await supabaseAdmin
      .from('user_university_profiles')
      .update({ status: 'archived', archived_at: now })
      .eq('user_id', userId)
      .eq('status', 'active');

    if (archiveErr) throw archiveErr;

    // 2. Đếm số hồ sơ đã có của trường này để đặt tên gợi nhớ
    const { count, error: countErr } = await supabaseAdmin
      .from('user_university_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('university_id', universityId);

    if (countErr) throw countErr;

    const profileName = `Hồ sơ ${uniRow.code} #${(count || 0) + 1}`;

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from('user_university_profiles')
      .insert({
        user_id: userId,
        university_id: universityId,
        profile_name: profileName,
        status: 'active',
        activated_at: now,
        archived_at: null,
      })
      .select('id')
      .single();

    if (insertErr) throw insertErr;

    const all = await this.listProfilesByUser(userId);
    return all.find((p) => p.id === inserted.id);
  },

  async restoreProfile(userId, profileId) {
    const { data: target, error: findErr } = await supabaseAdmin
      .from('user_university_profiles')
      .select('id')
      .eq('id', profileId)
      .eq('user_id', userId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const now = new Date().toISOString();

    // Archive hồ sơ đang active khác trước
    const { error: archiveErr } = await supabaseAdmin
      .from('user_university_profiles')
      .update({ status: 'archived', archived_at: now })
      .eq('user_id', userId)
      .eq('status', 'active')
      .neq('id', profileId);

    if (archiveErr) throw archiveErr;

    // Kích hoạt lại hồ sơ được chọn
    const { error: activateErr } = await supabaseAdmin
      .from('user_university_profiles')
      .update({ status: 'active', activated_at: now, archived_at: null })
      .eq('id', profileId)
      .eq('user_id', userId);

    if (activateErr) throw activateErr;

    const all = await this.listProfilesByUser(userId);
    return all.find((p) => p.id === profileId);
  },

  async setProfileTerm(userId, profileId, termName) {
    const { data: target, error: findErr } = await supabaseAdmin
      .from('user_university_profiles')
      .select('id')
      .eq('id', profileId)
      .eq('user_id', userId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const cleanName = (termName || '').trim();
    const isUnset = !cleanName || cleanName === 'Chưa thiết lập';

    // Reset is_current trên tất cả học kỳ của profile_id này
    const { error: resetErr } = await supabaseAdmin
      .from('academic_terms')
      .update({ is_current: false })
      .eq('profile_id', profileId);

    if (resetErr) throw resetErr;

    let nextTermId = null;

    if (!isUnset) {
      const { data: upsertedTerm, error: upsertErr } = await supabaseAdmin
        .from('academic_terms')
        .upsert(
          {
            profile_id: profileId,
            name: cleanName,
            is_current: true,
          },
          { onConflict: 'profile_id,name' }
        )
        .select('id')
        .single();

      if (upsertErr) throw upsertErr;
      nextTermId = upsertedTerm.id;
    }

    const { error: updateProfileErr } = await supabaseAdmin
      .from('user_university_profiles')
      .update({ current_term_id: nextTermId })
      .eq('id', profileId)
      .eq('user_id', userId);

    if (updateProfileErr) throw updateProfileErr;

    const all = await this.listProfilesByUser(userId);
    return all.find((p) => p.id === profileId);
  },

  async updateProfileStudentCode(userId, profileId, studentCode) {
    const { data: target, error: findErr } = await supabaseAdmin
      .from('user_university_profiles')
      .select('id')
      .eq('id', profileId)
      .eq('user_id', userId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const cleanCode = String(studentCode || '').trim();
    const { error: updateErr } = await supabaseAdmin
      .from('user_university_profiles')
      .update({ student_code: cleanCode || null })
      .eq('id', profileId)
      .eq('user_id', userId);

    if (updateErr) throw updateErr;

    const all = await this.listProfilesByUser(userId);
    return all.find((p) => p.id === profileId);
  },
};
