import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { readStore, writeStore } from './localDemoRepository.js';
import {
  getDefaultGradeScale,
  normalizeScaleRules,
  convertScore10To4,
  calculateGpaSummary,
} from '../utils/gpaCalculator.js';

function hydrateScheduleRecord(row) {
  const overrides = row.customOverrides || row.custom_overrides || {};
  const original = {
    courseCode: row.courseCode ?? row.course_code,
    courseName: row.courseName ?? row.course_name,
    dayOfWeek: row.dayOfWeek ?? row.day_of_week,
    startPeriod: row.startPeriod ?? row.start_period ?? null,
    endPeriod: row.endPeriod ?? row.end_period ?? null,
    startTime: row.startTime ?? row.start_time,
    endTime: row.endTime ?? row.end_time,
    room: row.room ?? 'Chưa rõ',
    lecturer: row.lecturer ?? '',
    startDate: row.startDate ?? row.start_date ?? null,
    endDate: row.endDate ?? row.end_date ?? null,
  };

  const hasOverrides = Object.keys(overrides).length > 0;

  return {
    id: row.id,
    profileId: row.profileId ?? row.profile_id,
    externalKey: row.externalKey ?? row.external_key,
    sourceType: row.sourceType ?? row.source_type,
    isDemo: row.isDemo ?? row.is_demo ?? true,
    customNote: row.customNote ?? row.custom_note ?? '',
    customOverrides: overrides,
    hasCustomEdits: hasOverrides || Boolean(row.customNote ?? row.custom_note),
    isHidden: Boolean(row.isHidden ?? row.is_hidden),
    original,
    effective: {
      ...original,
      courseName: overrides.courseName || original.courseName,
      dayOfWeek: overrides.dayOfWeek ? Number(overrides.dayOfWeek) : original.dayOfWeek,
      startTime: overrides.startTime || original.startTime,
      endTime: overrides.endTime || original.endTime,
      room: overrides.room || original.room,
      lecturer: overrides.lecturer !== undefined ? overrides.lecturer : original.lecturer,
    },
    updatedAt: row.updatedAt ?? row.updated_at,
  };
}

function sanitizeOverrides(input = {}) {
  const allowed = ['courseName', 'dayOfWeek', 'startTime', 'endTime', 'room', 'lecturer'];
  const clean = {};

  for (const key of allowed) {
    if (input[key] !== undefined && input[key] !== null && String(input[key]).trim() !== '') {
      clean[key] =
        key === 'dayOfWeek' ? Number(input[key]) : String(input[key]).trim();
    }
  }
  return clean;
}

function validateGradeInput({ courseCode, courseName, credits, score10 }) {
  const code = String(courseCode || '').trim().toUpperCase();
  const name = String(courseName || '').trim();
  const parsedCredits = Number(credits);
  const parsedScore10 = Number(score10);

  if (!code || !name) {
    const err = new Error('Mã môn học và tên môn học không được để trống.');
    err.status = 400;
    throw err;
  }
  if (!Number.isInteger(parsedCredits) || parsedCredits <= 0 || parsedCredits > 30) {
    const err = new Error('Số tín chỉ phải là số nguyên từ 1 đến 30.');
    err.status = 400;
    throw err;
  }
  if (Number.isNaN(parsedScore10) || parsedScore10 < 0 || parsedScore10 > 10) {
    const err = new Error('Điểm hệ 10 phải từ 0 đến 10.');
    err.status = 400;
    throw err;
  }

  return { code, name, parsedCredits, parsedScore10 };
}

/* ============================================================================
 * 1. Local JSON DEMO implementation
 * ========================================================================== */
const localStudyToolsRepository = {
  async assertProfileOwnerWithStore(userId, profileId) {
    const store = await readStore();
    const profile = store.profiles.find(
      (p) => p.id === profileId && p.userId === userId
    );
    if (!profile) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }
    return { store, profile };
  },

  async assertProfileOwner(userId, profileId) {
    const { profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    return profile;
  },

  getScaleFromStore(store, universityId) {
    const saved = store.gradeScalesByUni?.[universityId];
    if (saved && Array.isArray(saved.rules) && saved.rules.length > 0) {
      return saved;
    }
    return getDefaultGradeScale(universityId);
  },

  async getGpaOverview(userId, profileId) {
    const { store, profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    const scaleConfig = this.getScaleFromStore(store, profile.universityId);
    const grades = store.grades.filter((g) => g.profileId === profileId);

    return {
      scaleConfig,
      grades,
      summary: calculateGpaSummary(grades),
    };
  },

  async updateGradeScale(userId, profileId, { presetName, rules, resetDefault }) {
    const { store, profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    const nextScale = resetDefault
      ? getDefaultGradeScale(profile.universityId)
      : {
          presetName: String(presetName || 'Quy đổi tùy chỉnh').trim(),
          isReference: false,
          note: 'Bảng quy đổi đã được tùy chỉnh cho trường này.',
          rules: normalizeScaleRules(rules),
        };

    store.gradeScalesByUni[profile.universityId] = nextScale;

    // Quy đổi lại toàn bộ điểm của profile này theo bảng mới
    store.grades = store.grades.map((g) => {
      if (g.profileId !== profileId) return g;
      const converted = convertScore10To4(g.score10, nextScale);
      return {
        ...g,
        score4: converted.score4,
        letterGrade: converted.letterGrade,
        updatedAt: new Date().toISOString(),
      };
    });

    await writeStore(store);
    return this.getGpaOverview(userId, profileId);
  },

  async addGrade(userId, profileId, payload) {
    const { store, profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    const { code, name, parsedCredits, parsedScore10 } = validateGradeInput(payload);
    const scaleConfig = this.getScaleFromStore(store, profile.universityId);
    const converted = convertScore10To4(parsedScore10, scaleConfig);

    const now = new Date().toISOString();
    store.grades.push({
      id: crypto.randomUUID(),
      profileId,
      termName: String(payload.termName || 'Chưa phân học kỳ').trim() || 'Chưa phân học kỳ',
      courseCode: code,
      courseName: name,
      credits: parsedCredits,
      score10: converted.score10,
      score4: converted.score4,
      letterGrade: converted.letterGrade,
      createdAt: now,
      updatedAt: now,
    });

    await writeStore(store);
    return this.getGpaOverview(userId, profileId);
  },

  async updateGrade(userId, profileId, gradeId, payload) {
    const { store, profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    const index = store.grades.findIndex(
      (g) => g.id === gradeId && g.profileId === profileId
    );
    if (index === -1) {
      const err = new Error('Không tìm thấy môn học trong hồ sơ này.');
      err.status = 404;
      throw err;
    }

    const { code, name, parsedCredits, parsedScore10 } = validateGradeInput(payload);
    const scaleConfig = this.getScaleFromStore(store, profile.universityId);
    const converted = convertScore10To4(parsedScore10, scaleConfig);

    store.grades[index] = {
      ...store.grades[index],
      termName: String(payload.termName || store.grades[index].termName).trim(),
      courseCode: code,
      courseName: name,
      credits: parsedCredits,
      score10: converted.score10,
      score4: converted.score4,
      letterGrade: converted.letterGrade,
      updatedAt: new Date().toISOString(),
    };

    await writeStore(store);
    return this.getGpaOverview(userId, profileId);
  },

  async deleteGrade(userId, profileId, gradeId) {
    const { store } = await this.assertProfileOwnerWithStore(userId, profileId);
    const before = store.grades.length;
    store.grades = store.grades.filter(
      (g) => !(g.id === gradeId && g.profileId === profileId)
    );
    if (store.grades.length === before) {
      const err = new Error('Không tìm thấy môn học cần xóa.');
      err.status = 404;
      throw err;
    }
    await writeStore(store);
    return this.getGpaOverview(userId, profileId);
  },

  async getScheduleOverview(userId, profileId) {
    const { store } = await this.assertProfileOwnerWithStore(userId, profileId);
    const items = store.schedules
      .filter((s) => s.profileId === profileId)
      .map(hydrateScheduleRecord)
      .sort((a, b) => a.effective.dayOfWeek - b.effective.dayOfWeek);

    const logs = store.scheduleSyncLogs
      .filter((l) => l.profileId === profileId)
      .sort((a, b) => new Date(b.syncedAt) - new Date(a.syncedAt));

    return {
      items,
      lastSync: logs[0] || null,
    };
  },

  async syncSchedules(
    userId,
    profileId,
    { items = [], sourceType, fileFormat = null, status, isDemo, connectionNote }
  ) {
    const { store, profile } = await this.assertProfileOwnerWithStore(userId, profileId);
    const now = new Date().toISOString();

    store.scheduleSyncLogs.push({
      id: crypto.randomUUID(),
      profileId,
      universityId: profile.universityId,
      sourceType,
      fileFormat,
      status,
      isDemo: Boolean(isDemo),
      connectionNote,
      syncedAt: now,
    });

    if (status === 'success' && items.length > 0) {
      for (const item of items) {
        const idx = store.schedules.findIndex(
          (s) => s.profileId === profileId && s.externalKey === item.externalKey
        );

        if (idx >= 0) {
          // Cập nhật dữ liệu gốc từ trường nhưng GIỮ NGUYÊN ghi chú & chỉnh sửa cá nhân
          store.schedules[idx] = {
            ...store.schedules[idx],
            courseCode: item.courseCode,
            courseName: item.courseName,
            dayOfWeek: item.dayOfWeek,
            startPeriod: item.startPeriod,
            endPeriod: item.endPeriod,
            startTime: item.startTime,
            endTime: item.endTime,
            room: item.room,
            lecturer: item.lecturer,
            startDate: item.startDate,
            endDate: item.endDate,
            sourceType: item.sourceType,
            isDemo: item.isDemo,
            updatedAt: now,
          };
        } else {
          store.schedules.push({
            id: crypto.randomUUID(),
            profileId,
            ...item,
            customNote: '',
            customOverrides: {},
            isHidden: false,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }

    await writeStore(store);
    return this.getScheduleOverview(userId, profileId);
  },

  async updateScheduleCustom(userId, profileId, scheduleId, payload) {
    const { store } = await this.assertProfileOwnerWithStore(userId, profileId);
    const idx = store.schedules.findIndex(
      (s) => s.id === scheduleId && s.profileId === profileId
    );
    if (idx === -1) {
      const err = new Error('Không tìm thấy buổi học trong hồ sơ này.');
      err.status = 404;
      throw err;
    }

    const current = store.schedules[idx];
    const nextOverrides = payload.resetOverrides
      ? {}
      : payload.customOverrides !== undefined
        ? sanitizeOverrides(payload.customOverrides)
        : current.customOverrides || {};

    store.schedules[idx] = {
      ...current,
      customNote:
        payload.customNote !== undefined
          ? String(payload.customNote)
          : current.customNote,
      customOverrides: nextOverrides,
      isHidden:
        payload.isHidden !== undefined
          ? Boolean(payload.isHidden)
          : current.isHidden,
      updatedAt: new Date().toISOString(),
    };

    await writeStore(store);
    return this.getScheduleOverview(userId, profileId);
  },

  async deleteScheduleItem(userId, profileId, scheduleId) {
    const { store } = await this.assertProfileOwnerWithStore(userId, profileId);
    const before = store.schedules.length;
    store.schedules = store.schedules.filter(
      (s) => !(s.id === scheduleId && s.profileId === profileId)
    );
    if (store.schedules.length === before) {
      const err = new Error('Không tìm thấy buổi học cần xóa.');
      err.status = 404;
      throw err;
    }
    await writeStore(store);
    return this.getScheduleOverview(userId, profileId);
  },
};

/* ============================================================================
 * 2. Supabase PostgreSQL implementation
 * ========================================================================== */
function mapGradeRow(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    termName: row.term_name,
    courseCode: row.course_code,
    courseName: row.course_name,
    credits: Number(row.credits),
    score10: Number(row.score_10),
    score4: Number(row.score_4),
    letterGrade: row.letter_grade,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSyncLogRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    profileId: row.profile_id,
    universityId: row.university_id,
    sourceType: row.source_type,
    fileFormat: row.file_format,
    status: row.status,
    isDemo: row.is_demo,
    connectionNote: row.connection_note,
    syncedAt: row.synced_at,
  };
}

const supabaseStudyToolsRepository = {
  async assertProfileOwner(userId, profileId) {
    const { data, error } = await supabaseAdmin
      .from('user_university_profiles')
      .select('id, user_id, university_id')
      .eq('id', profileId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }
    return data;
  },

  async getScaleConfig(universityId) {
    const { data, error } = await supabaseAdmin
      .from('universities')
      .select('grade_scale_config')
      .eq('id', universityId)
      .maybeSingle();

    if (error) throw error;
    const saved = data?.grade_scale_config;
    if (saved && Array.isArray(saved.rules) && saved.rules.length > 0) {
      return saved;
    }
    return getDefaultGradeScale(universityId);
  },

  async getGpaOverview(userId, profileId) {
    const profile = await this.assertProfileOwner(userId, profileId);
    const scaleConfig = await this.getScaleConfig(profile.university_id);

    const { data, error } = await supabaseAdmin
      .from('user_grades')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    const grades = (data || []).map(mapGradeRow);

    return {
      scaleConfig,
      grades,
      summary: calculateGpaSummary(grades),
    };
  },

  async updateGradeScale(userId, profileId, { presetName, rules, resetDefault }) {
    const profile = await this.assertProfileOwner(userId, profileId);
    const nextScale = resetDefault
      ? getDefaultGradeScale(profile.university_id)
      : {
          presetName: String(presetName || 'Quy đổi tùy chỉnh').trim(),
          isReference: false,
          note: 'Bảng quy đổi đã được tùy chỉnh cho trường này.',
          rules: normalizeScaleRules(rules),
        };

    const { error: uniErr } = await supabaseAdmin
      .from('universities')
      .update({ grade_scale_config: nextScale })
      .eq('id', profile.university_id);

    if (uniErr) throw uniErr;

    const { data: gradeRows, error: gradeErr } = await supabaseAdmin
      .from('user_grades')
      .select('*')
      .eq('profile_id', profileId);

    if (gradeErr) throw gradeErr;

    for (const row of gradeRows || []) {
      const converted = convertScore10To4(row.score_10, nextScale);
      await supabaseAdmin
        .from('user_grades')
        .update({
          score_4: converted.score4,
          letter_grade: converted.letterGrade,
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);
    }

    return this.getGpaOverview(userId, profileId);
  },

  async addGrade(userId, profileId, payload) {
    const profile = await this.assertProfileOwner(userId, profileId);
    const { code, name, parsedCredits, parsedScore10 } = validateGradeInput(payload);
    const scaleConfig = await this.getScaleConfig(profile.university_id);
    const converted = convertScore10To4(parsedScore10, scaleConfig);

    const { error } = await supabaseAdmin.from('user_grades').insert({
      profile_id: profileId,
      term_name: String(payload.termName || 'Chưa phân học kỳ').trim() || 'Chưa phân học kỳ',
      course_code: code,
      course_name: name,
      credits: parsedCredits,
      score_10: converted.score10,
      score_4: converted.score4,
      letter_grade: converted.letterGrade,
    });

    if (error) throw error;
    return this.getGpaOverview(userId, profileId);
  },

  async updateGrade(userId, profileId, gradeId, payload) {
    const profile = await this.assertProfileOwner(userId, profileId);
    const { code, name, parsedCredits, parsedScore10 } = validateGradeInput(payload);
    const scaleConfig = await this.getScaleConfig(profile.university_id);
    const converted = convertScore10To4(parsedScore10, scaleConfig);

    const { data, error } = await supabaseAdmin
      .from('user_grades')
      .update({
        term_name: String(payload.termName || 'Chưa phân học kỳ').trim(),
        course_code: code,
        course_name: name,
        credits: parsedCredits,
        score_10: converted.score10,
        score_4: converted.score4,
        letter_grade: converted.letterGrade,
        updated_at: new Date().toISOString(),
      })
      .eq('id', gradeId)
      .eq('profile_id', profileId)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy môn học trong hồ sơ này.');
      err.status = 404;
      throw err;
    }

    return this.getGpaOverview(userId, profileId);
  },

  async deleteGrade(userId, profileId, gradeId) {
    await this.assertProfileOwner(userId, profileId);
    const { data, error } = await supabaseAdmin
      .from('user_grades')
      .delete()
      .eq('id', gradeId)
      .eq('profile_id', profileId)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy môn học cần xóa.');
      err.status = 404;
      throw err;
    }
    return this.getGpaOverview(userId, profileId);
  },

  async getScheduleOverview(userId, profileId) {
    await this.assertProfileOwner(userId, profileId);

    const [{ data: scheduleRows, error: schErr }, { data: logRows, error: logErr }] =
      await Promise.all([
        supabaseAdmin
          .from('schedules')
          .select('*')
          .eq('profile_id', profileId)
          .order('day_of_week', { ascending: true }),
        supabaseAdmin
          .from('schedule_sync_logs')
          .select('*')
          .eq('profile_id', profileId)
          .order('synced_at', { ascending: false })
          .limit(1),
      ]);

    if (schErr) throw schErr;
    if (logErr) throw logErr;

    return {
      items: (scheduleRows || []).map(hydrateScheduleRecord),
      lastSync: mapSyncLogRow((logRows || [])[0]),
    };
  },

  async syncSchedules(
    userId,
    profileId,
    { items = [], sourceType, fileFormat = null, status, isDemo, connectionNote }
  ) {
    const profile = await this.assertProfileOwner(userId, profileId);

    const { error: logErr } = await supabaseAdmin
      .from('schedule_sync_logs')
      .insert({
        profile_id: profileId,
        university_id: profile.university_id,
        source_type: sourceType,
        file_format: fileFormat,
        status,
        is_demo: Boolean(isDemo),
        connection_note: connectionNote,
      });

    if (logErr) throw logErr;

    if (status === 'success' && items.length > 0) {
      const rows = items.map((item) => ({
        profile_id: profileId,
        external_key: item.externalKey,
        course_code: item.courseCode,
        course_name: item.courseName,
        day_of_week: item.dayOfWeek,
        start_period: item.startPeriod,
        end_period: item.endPeriod,
        start_time: item.startTime,
        end_time: item.endTime,
        room: item.room,
        lecturer: item.lecturer,
        start_date: item.startDate,
        end_date: item.endDate,
        source_type: item.sourceType,
        is_demo: item.isDemo,
        updated_at: new Date().toISOString(),
      }));

      // Upsert chỉ cập nhật các cột gốc, không đụng custom_note / custom_overrides
      const { error: upsertErr } = await supabaseAdmin
        .from('schedules')
        .upsert(rows, { onConflict: 'profile_id,external_key' });

      if (upsertErr) throw upsertErr;
    }

    return this.getScheduleOverview(userId, profileId);
  },

  async updateScheduleCustom(userId, profileId, scheduleId, payload) {
    await this.assertProfileOwner(userId, profileId);

    const { data: existing, error: findErr } = await supabaseAdmin
      .from('schedules')
      .select('*')
      .eq('id', scheduleId)
      .eq('profile_id', profileId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!existing) {
      const err = new Error('Không tìm thấy buổi học trong hồ sơ này.');
      err.status = 404;
      throw err;
    }

    const nextOverrides = payload.resetOverrides
      ? {}
      : payload.customOverrides !== undefined
        ? sanitizeOverrides(payload.customOverrides)
        : existing.custom_overrides;

    const { error: updateErr } = await supabaseAdmin
      .from('schedules')
      .update({
        custom_note:
          payload.customNote !== undefined
            ? String(payload.customNote)
            : existing.custom_note,
        custom_overrides: nextOverrides,
        is_hidden:
          payload.isHidden !== undefined
            ? Boolean(payload.isHidden)
            : existing.is_hidden,
        updated_at: new Date().toISOString(),
      })
      .eq('id', scheduleId)
      .eq('profile_id', profileId);

    if (updateErr) throw updateErr;
    return this.getScheduleOverview(userId, profileId);
  },

  async deleteScheduleItem(userId, profileId, scheduleId) {
    await this.assertProfileOwner(userId, profileId);
    const { data, error } = await supabaseAdmin
      .from('schedules')
      .delete()
      .eq('id', scheduleId)
      .eq('profile_id', profileId)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const err = new Error('Không tìm thấy buổi học cần xóa.');
      err.status = 404;
      throw err;
    }
    return this.getScheduleOverview(userId, profileId);
  },
};

export const studyToolsRepository = env.isSupabaseConfigured
  ? supabaseStudyToolsRepository
  : localStudyToolsRepository;
