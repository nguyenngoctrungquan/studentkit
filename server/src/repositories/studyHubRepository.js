import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { STUDY_HUB_SEED } from '../data/studyHubSeed.js';
import { readStore, writeStore } from './localDemoRepository.js';

const MATERIAL_TYPES = [
  'overview',
  'syllabus',
  'theory',
  'document',
  'exercise',
  'review',
  'mock_exam',
];

function groupMaterialsByType(materials, universitySubjectId) {
  const grouped = Object.fromEntries(MATERIAL_TYPES.map((t) => [t, []]));

  for (const m of materials) {
    if (!grouped[m.type]) continue;
    grouped[m.type].push({
      id: m.id,
      type: m.type,
      chapter: m.chapter || null,
      title: m.title,
      content: m.content,
      answerHint: m.answerHint ?? m.answer_hint ?? null,
      resourceUrl: m.resourceUrl ?? m.resource_url ?? null,
      isDemo: m.isDemo ?? m.is_demo ?? true,
      scope:
        (m.universitySubjectId ?? m.university_subject_id) === universitySubjectId
          ? 'university_specific'
          : 'shared_canonical',
    });
  }

  return grouped;
}

/* ============================================================================
 * 1. Local JSON DEMO implementation
 * ========================================================================== */
const localStudyHubRepository = {
  async getHierarchyFilters({ universityId, facultyId, majorId, intakeYear }) {
    const store = await readStore();
    const universities = store.universities;

    const faculties = universityId
      ? STUDY_HUB_SEED.faculties.filter((f) => f.universityId === universityId)
      : [];

    const majors = facultyId
      ? STUDY_HUB_SEED.majors.filter((m) => m.facultyId === facultyId)
      : [];

    const majorCurricula = majorId
      ? STUDY_HUB_SEED.curricula.filter((c) => c.majorId === majorId)
      : [];

    const intakeYears = Array.from(
      new Set(majorCurricula.map((c) => c.intakeYear))
    );

    const curricula = majorId
      ? majorCurricula.filter((c) => !intakeYear || c.intakeYear === intakeYear)
      : [];

    return {
      universities,
      faculties,
      majors,
      intakeYears,
      curricula,
    };
  },

  async listCurriculumSubjects({ curriculumId, search = '' }) {
    const store = await readStore();
    const uniMap = new Map(store.universities.map((u) => [u.id, u]));
    const subMap = new Map(STUDY_HUB_SEED.subjects.map((s) => [s.id, s]));

    const query = String(search || '').trim().toLowerCase();

    const rows = STUDY_HUB_SEED.universitySubjects
      .filter((us) => us.curriculumId === curriculumId)
      .filter((us) => {
        if (!query) return true;
        const canonical = subMap.get(us.subjectId);
        const text = `${us.localCode} ${us.localName} ${canonical?.canonicalCode || ''} ${canonical?.name || ''}`.toLowerCase();
        return text.includes(query);
      })
      .sort((a, b) => a.semesterOrder - b.semesterOrder)
      .map((us) => {
        const canonical = subMap.get(us.subjectId);
        const equivalents = STUDY_HUB_SEED.universitySubjects
          .filter((other) => other.subjectId === us.subjectId && other.id !== us.id)
          .map((other) => ({
            universitySubjectId: other.id,
            universityId: other.universityId,
            universityCode: uniMap.get(other.universityId)?.code || other.universityId.toUpperCase(),
            localCode: other.localCode,
            localName: other.localName,
          }));

        return {
          ...us,
          universityCode: uniMap.get(us.universityId)?.code || us.universityId.toUpperCase(),
          canonicalSubject: canonical || null,
          sharedAcrossCount: equivalents.length,
        };
      });

    return rows;
  },

  async getSubjectDetail(universitySubjectId) {
    const store = await readStore();
    const uniMap = new Map(store.universities.map((u) => [u.id, u]));

    const us = STUDY_HUB_SEED.universitySubjects.find(
      (item) => item.id === universitySubjectId
    );
    if (!us) {
      const err = new Error('Không tìm thấy môn học trong Kho học tập.');
      err.status = 404;
      throw err;
    }

    const canonicalSubject = STUDY_HUB_SEED.subjects.find(
      (s) => s.id === us.subjectId
    );

    const equivalents = STUDY_HUB_SEED.universitySubjects
      .filter((other) => other.subjectId === us.subjectId && other.id !== us.id)
      .map((other) => ({
        universitySubjectId: other.id,
        universityId: other.universityId,
        universityCode: uniMap.get(other.universityId)?.code || other.universityId.toUpperCase(),
        localCode: other.localCode,
        localName: other.localName,
        credits: other.credits,
      }));

    // Lấy tài liệu riêng của universitySubjectId HOẶC tài liệu chuẩn hóa dùng chung (universitySubjectId === null)
    const allMaterials = [
      ...STUDY_HUB_SEED.materials,
      ...(store.customMaterials || []),
    ];
    const rawMaterials = allMaterials.filter(
      (m) =>
        m.status === 'approved' &&
        m.subjectId === us.subjectId &&
        (m.universitySubjectId === null || m.universitySubjectId === us.id)
    );

    return {
      universitySubject: {
        ...us,
        universityCode: uniMap.get(us.universityId)?.code || us.universityId.toUpperCase(),
        universityName: uniMap.get(us.universityId)?.name || '',
      },
      canonicalSubject,
      equivalents,
      materialsByType: groupMaterialsByType(rawMaterials, us.id),
    };
  },

  async getProfileStudyPreference(userId, profileId) {
    const store = await readStore();
    const profile = store.profiles.find(
      (p) => p.id === profileId && p.userId === userId
    );
    if (!profile) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }
    return store.studyPreferences?.[profileId] || null;
  },

  async saveProfileStudyPreference(userId, profileId, payload) {
    const store = await readStore();
    const profile = store.profiles.find(
      (p) => p.id === profileId && p.userId === userId
    );
    if (!profile) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const pref = {
      profileId,
      universityId: payload.universityId || profile.universityId,
      facultyId: payload.facultyId || null,
      majorId: payload.majorId || null,
      intakeYear: payload.intakeYear || null,
      curriculumId: payload.curriculumId || null,
      updatedAt: new Date().toISOString(),
    };

    store.studyPreferences[profileId] = pref;
    await writeStore(store);
    return pref;
  },
};

/* ============================================================================
 * 2. Supabase PostgreSQL implementation
 * ========================================================================== */
const supabaseStudyHubRepository = {
  async getHierarchyFilters({ universityId, facultyId, majorId, intakeYear }) {
    const { data: uniRows, error: uniErr } = await supabaseAdmin
      .from('universities')
      .select('id, code, name, short_name, city, system_name')
      .eq('is_active', true)
      .order('code', { ascending: true });
    if (uniErr) throw uniErr;

    let faculties = [];
    if (universityId) {
      const { data, error } = await supabaseAdmin
        .from('faculties')
        .select('id, university_id, code, name')
        .eq('university_id', universityId)
        .order('name', { ascending: true });
      if (error) throw error;
      faculties = (data || []).map((r) => ({
        id: r.id,
        universityId: r.university_id,
        code: r.code,
        name: r.name,
      }));
    }

    let majors = [];
    if (facultyId) {
      const { data, error } = await supabaseAdmin
        .from('majors')
        .select('id, faculty_id, code, name')
        .eq('faculty_id', facultyId)
        .order('name', { ascending: true });
      if (error) throw error;
      majors = (data || []).map((r) => ({
        id: r.id,
        facultyId: r.faculty_id,
        code: r.code,
        name: r.name,
      }));
    }

    let intakeYears = [];
    let curricula = [];
    if (majorId) {
      const { data, error } = await supabaseAdmin
        .from('curricula')
        .select('id, major_id, intake_year, name, total_credits, is_demo')
        .eq('major_id', majorId)
        .order('intake_year', { ascending: false });
      if (error) throw error;

      const mapped = (data || []).map((r) => ({
        id: r.id,
        majorId: r.major_id,
        intakeYear: r.intake_year,
        name: r.name,
        totalCredits: r.total_credits,
        isDemo: r.is_demo,
      }));

      intakeYears = Array.from(new Set(mapped.map((c) => c.intakeYear)));
      curricula = intakeYear
        ? mapped.filter((c) => c.intakeYear === intakeYear)
        : mapped;
    }

    return {
      universities: (uniRows || []).map((u) => ({
        id: u.id,
        code: u.code,
        name: u.name,
        shortName: u.short_name,
        city: u.city,
        system: u.system_name,
      })),
      faculties,
      majors,
      intakeYears,
      curricula,
    };
  },

  async listCurriculumSubjects({ curriculumId, search = '' }) {
    const { data, error } = await supabaseAdmin
      .from('university_subjects')
      .select('*, subjects(*), universities(code, name)')
      .eq('curriculum_id', curriculumId)
      .order('semester_order', { ascending: true });

    if (error) throw error;
    const rows = data || [];
    const subjectIds = Array.from(new Set(rows.map((r) => r.subject_id)));

    const equivalentsCountMap = new Map();
    if (subjectIds.length > 0) {
      const { data: eqRows, error: eqErr } = await supabaseAdmin
        .from('university_subjects')
        .select('id, subject_id')
        .in('subject_id', subjectIds);
      if (eqErr) throw eqErr;
      for (const eq of eqRows || []) {
        equivalentsCountMap.set(
          eq.subject_id,
          (equivalentsCountMap.get(eq.subject_id) || 0) + 1
        );
      }
    }

    const query = String(search || '').trim().toLowerCase();

    return rows
      .filter((r) => {
        if (!query) return true;
        const text = `${r.local_code} ${r.local_name} ${r.subjects?.canonical_code || ''} ${r.subjects?.name || ''}`.toLowerCase();
        return text.includes(query);
      })
      .map((r) => ({
        id: r.id,
        universityId: r.university_id,
        curriculumId: r.curriculum_id,
        subjectId: r.subject_id,
        localCode: r.local_code,
        localName: r.local_name,
        credits: r.credits,
        semesterOrder: r.semester_order,
        syllabusSummary: r.syllabus_summary,
        isDemo: r.is_demo,
        universityCode: r.universities?.code || r.university_id.toUpperCase(),
        canonicalSubject: r.subjects
          ? {
              id: r.subjects.id,
              canonicalCode: r.subjects.canonical_code,
              name: r.subjects.name,
              description: r.subjects.description,
              defaultCredits: r.subjects.default_credits,
            }
          : null,
        sharedAcrossCount: Math.max(
          0,
          (equivalentsCountMap.get(r.subject_id) || 1) - 1
        ),
      }));
  },

  async getSubjectDetail(universitySubjectId) {
    const { data: row, error } = await supabaseAdmin
      .from('university_subjects')
      .select('*, subjects(*), universities(code, name)')
      .eq('id', universitySubjectId)
      .maybeSingle();

    if (error) throw error;
    if (!row) {
      const err = new Error('Không tìm thấy môn học trong Kho học tập.');
      err.status = 404;
      throw err;
    }

    const [{ data: eqRows, error: eqErr }, { data: matRows, error: matErr }] =
      await Promise.all([
        supabaseAdmin
          .from('university_subjects')
          .select('id, university_id, local_code, local_name, credits, universities(code)')
          .eq('subject_id', row.subject_id)
          .neq('id', row.id),
        supabaseAdmin
          .from('materials')
          .select('*')
          .eq('subject_id', row.subject_id)
          .eq('status', 'approved')
          .or(`university_subject_id.is.null,university_subject_id.eq.${row.id}`),
      ]);

    if (eqErr) throw eqErr;
    if (matErr) throw matErr;

    return {
      universitySubject: {
        id: row.id,
        universityId: row.university_id,
        curriculumId: row.curriculum_id,
        subjectId: row.subject_id,
        localCode: row.local_code,
        localName: row.local_name,
        credits: row.credits,
        semesterOrder: row.semester_order,
        syllabusSummary: row.syllabus_summary,
        isDemo: row.is_demo,
        universityCode: row.universities?.code || row.university_id.toUpperCase(),
        universityName: row.universities?.name || '',
      },
      canonicalSubject: row.subjects
        ? {
            id: row.subjects.id,
            canonicalCode: row.subjects.canonical_code,
            name: row.subjects.name,
            description: row.subjects.description,
            defaultCredits: row.subjects.default_credits,
          }
        : null,
      equivalents: (eqRows || []).map((e) => ({
        universitySubjectId: e.id,
        universityId: e.university_id,
        universityCode: e.universities?.code || e.university_id.toUpperCase(),
        localCode: e.local_code,
        localName: e.local_name,
        credits: e.credits,
      })),
      materialsByType: groupMaterialsByType(matRows || [], row.id),
    };
  },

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

  async getProfileStudyPreference(userId, profileId) {
    await this.assertProfileOwner(userId, profileId);
    const { data, error } = await supabaseAdmin
      .from('profile_study_preferences')
      .select('*')
      .eq('profile_id', profileId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return {
      profileId: data.profile_id,
      universityId: data.university_id,
      facultyId: data.faculty_id,
      majorId: data.major_id,
      intakeYear: data.intake_year,
      curriculumId: data.curriculum_id,
      updatedAt: data.updated_at,
    };
  },

  async saveProfileStudyPreference(userId, profileId, payload) {
    const profile = await this.assertProfileOwner(userId, profileId);
    const { data, error } = await supabaseAdmin
      .from('profile_study_preferences')
      .upsert(
        {
          profile_id: profileId,
          university_id: payload.universityId || profile.university_id,
          faculty_id: payload.facultyId || null,
          major_id: payload.majorId || null,
          intake_year: payload.intakeYear || null,
          curriculum_id: payload.curriculumId || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'profile_id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    return {
      profileId: data.profile_id,
      universityId: data.university_id,
      facultyId: data.faculty_id,
      majorId: data.major_id,
      intakeYear: data.intake_year,
      curriculumId: data.curriculum_id,
      updatedAt: data.updated_at,
    };
  },
};

export const studyHubRepository = env.isSupabaseConfigured
  ? supabaseStudyHubRepository
  : localStudyHubRepository;
