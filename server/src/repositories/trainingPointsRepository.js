import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { ACTIVITIES_SEED } from '../data/activitiesSeed.js';
import { readStore, writeStore } from './localDemoRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EVIDENCE_DIR = path.resolve(__dirname, '../../data/evidences');
const EVIDENCE_BUCKET = 'activity-evidences';

const ALLOWED_PARTICIPATION = new Set(['none', 'registered', 'participated']);
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function sanitizeFilename(name) {
  return path
    .basename(String(name || 'evidence'))
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

function hydrateActivitiesWithRecords(activities, records, evidences, universities) {
  const uniMap = new Map(universities.map((u) => [u.id, u]));
  const recordByAct = new Map(records.map((r) => [r.activityId, r]));
  const evidencesByRec = new Map();

  for (const ev of evidences) {
    const list = evidencesByRec.get(ev.activityRecordId) || [];
    list.push(ev);
    evidencesByRec.set(ev.activityRecordId, list);
  }

  return activities.map((act) => {
    const record = recordByAct.get(act.id) || null;
    const recEvidences = record ? evidencesByRec.get(record.id) || [] : [];
    const uni = act.universityId ? uniMap.get(act.universityId) : null;

    return {
      ...act,
      universityCode: uni ? uni.code : 'LIÊN TRƯỜNG',
      record: record
        ? {
            ...record,
            evidences: recEvidences,
          }
        : {
            id: null,
            activityId: act.id,
            termName: act.termName,
            isFavorite: false,
            participationStatus: 'none',
            verificationStatus: 'unverified',
            officialPoints: null,
            note: '',
            evidences: [],
          },
    };
  });
}

function filterHydratedActivities(items, filters = {}) {
  const {
    universityId = '',
    category = '',
    termName = '',
    timeFilter = 'all',
    search = '',
  } = filters;

  const query = String(search || '').trim().toLowerCase();
  const nowMs = Date.now();

  return items
    .filter((act) => {
      if (universityId && universityId !== 'all') {
        if (act.universityId !== null && act.universityId !== universityId) {
          return false;
        }
      }
      if (category && category !== 'all' && act.category !== category) {
        return false;
      }
      if (termName && termName !== 'all' && act.termName !== termName) {
        return false;
      }
      if (timeFilter === 'upcoming' && new Date(act.endAt).getTime() < nowMs) {
        return false;
      }
      if (timeFilter === 'past' && new Date(act.endAt).getTime() >= nowMs) {
        return false;
      }
      if (query) {
        const text = `${act.title} ${act.category} ${act.description} ${act.location}`.toLowerCase();
        if (!text.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
}

function computeTrainingSummary(allHydrated) {
  let expectedParticipated = 0;
  let expectedRegistered = 0;
  let confirmedOfficialPoints = 0;
  let favoriteCount = 0;
  let registeredCount = 0;
  let participatedCount = 0;
  let evidenceCount = 0;

  const termMap = new Map();

  for (const act of allHydrated) {
    const rec = act.record;
    if (rec.isFavorite) favoriteCount += 1;
    if (rec.participationStatus === 'registered') {
      registeredCount += 1;
      expectedRegistered += act.expectedPoints;
    }
    if (rec.participationStatus === 'participated') {
      participatedCount += 1;
      expectedParticipated += act.expectedPoints;
    }
    if (rec.verificationStatus === 'confirmed' && rec.officialPoints != null) {
      confirmedOfficialPoints += Number(rec.officialPoints);
    }
    evidenceCount += rec.evidences.length;

    const hasActivityInteraction =
      rec.participationStatus !== 'none' ||
      rec.evidences.length > 0 ||
      rec.verificationStatus === 'confirmed';

    if (hasActivityInteraction) {
      const tName = rec.termName || act.termName;
      const bucket = termMap.get(tName) || {
        termName: tName,
        participatedCount: 0,
        registeredCount: 0,
        expectedParticipated: 0,
        confirmedOfficialPoints: 0,
        evidenceCount: 0,
      };
      if (rec.participationStatus === 'participated') {
        bucket.participatedCount += 1;
        bucket.expectedParticipated += act.expectedPoints;
      }
      if (rec.participationStatus === 'registered') {
        bucket.registeredCount += 1;
      }
      if (rec.verificationStatus === 'confirmed' && rec.officialPoints != null) {
        bucket.confirmedOfficialPoints += Number(rec.officialPoints);
      }
      bucket.evidenceCount += rec.evidences.length;
      termMap.set(tName, bucket);
    }
  }

  return {
    expectedParticipated,
    expectedRegistered,
    confirmedOfficialPoints,
    hasConfirmedOfficialPoints: confirmedOfficialPoints > 0,
    favoriteCount,
    registeredCount,
    participatedCount,
    evidenceCount,
    termHistory: Array.from(termMap.values()),
  };
}

/* ============================================================================
 * 1. Local JSON DEMO implementation
 * ========================================================================== */
const localTrainingPointsRepository = {
  async assertProfileOwner(userId, profileId) {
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

  async getOverview(userId, profileId, filters = {}) {
    const { store, profile } = await this.assertProfileOwner(userId, profileId);
    const records = store.activityRecords.filter((r) => r.profileId === profileId);
    const evidences = store.activityEvidences.filter((e) => e.profileId === profileId);
    const allActivities = [...ACTIVITIES_SEED, ...(store.customActivities || [])];

    const allHydrated = hydrateActivitiesWithRecords(
      allActivities,
      records,
      evidences,
      store.universities
    );

    const effectiveFilters = {
      ...filters,
      universityId: filters.universityId || profile.universityId,
    };

    return {
      summary: computeTrainingSummary(allHydrated),
      activities: filterHydratedActivities(allHydrated, effectiveFilters),
      categories: Array.from(new Set(allActivities.map((a) => a.category))),
      terms: Array.from(new Set(allActivities.map((a) => a.termName))),
    };
  },

  async upsertRecord(userId, profileId, activityId, payload) {
    const { store } = await this.assertProfileOwner(userId, profileId);
    const allActivities = [...ACTIVITIES_SEED, ...(store.customActivities || [])];
    const activity = allActivities.find((a) => a.id === activityId);
    if (!activity) {
      const err = new Error('Hoạt động không tồn tại.');
      err.status = 404;
      throw err;
    }

    if (
      payload.participationStatus !== undefined &&
      !ALLOWED_PARTICIPATION.has(payload.participationStatus)
    ) {
      throw badRequest('Trạng thái tham gia không hợp lệ.');
    }

    const now = new Date().toISOString();
    const idx = store.activityRecords.findIndex(
      (r) => r.profileId === profileId && r.activityId === activityId
    );

    if (idx >= 0) {
      const cur = store.activityRecords[idx];
      store.activityRecords[idx] = {
        ...cur,
        isFavorite:
          payload.isFavorite !== undefined
            ? Boolean(payload.isFavorite)
            : cur.isFavorite,
        participationStatus:
          payload.participationStatus !== undefined
            ? payload.participationStatus
            : cur.participationStatus,
        note: payload.note !== undefined ? String(payload.note) : cur.note,
        // Không tự nâng verificationStatus thành 'confirmed' từ phía sinh viên
        updatedAt: now,
      };
    } else {
      store.activityRecords.push({
        id: crypto.randomUUID(),
        profileId,
        activityId,
        termName: activity.termName,
        isFavorite: Boolean(payload.isFavorite),
        participationStatus: payload.participationStatus || 'none',
        verificationStatus: 'unverified',
        officialPoints: null,
        note: payload.note !== undefined ? String(payload.note) : '',
        updatedAt: now,
      });
    }

    await writeStore(store);
    return this.getOverview(userId, profileId, payload.filters || {});
  },

  async addEvidence(userId, profileId, activityId, { file, note = '' }) {
    if (!file) {
      throw badRequest('Vui lòng chọn file minh chứng (JPG, PNG, WEBP hoặc PDF).');
    }
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw badRequest('Chỉ hỗ trợ file ảnh (JPG, PNG, WEBP) hoặc PDF.');
    }

    const { store } = await this.assertProfileOwner(userId, profileId);
    const allActivities = [...ACTIVITIES_SEED, ...(store.customActivities || [])];
    const activity = allActivities.find((a) => a.id === activityId);
    if (!activity) {
      const err = new Error('Hoạt động không tồn tại.');
      err.status = 404;
      throw err;
    }

    const now = new Date().toISOString();
    let record = store.activityRecords.find(
      (r) => r.profileId === profileId && r.activityId === activityId
    );

    if (!record) {
      record = {
        id: crypto.randomUUID(),
        profileId,
        activityId,
        termName: activity.termName,
        isFavorite: false,
        participationStatus: 'participated',
        verificationStatus: 'pending_review',
        officialPoints: null,
        note: '',
        updatedAt: now,
      };
      store.activityRecords.push(record);
    } else if (record.verificationStatus === 'unverified') {
      record.verificationStatus = 'pending_review';
      record.updatedAt = now;
    }

    const evidenceId = crypto.randomUUID();
    const safeName = sanitizeFilename(file.originalname);
    const profileFolder = path.join(EVIDENCE_DIR, profileId);
    await fs.mkdir(profileFolder, { recursive: true });
    const storagePath = path.join(profileFolder, `${evidenceId}-${safeName}`);
    await fs.writeFile(storagePath, file.buffer);

    store.activityEvidences.push({
      id: evidenceId,
      activityRecordId: record.id,
      profileId,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      storagePath,
      note: String(note || '').trim(),
      uploadedAt: now,
    });

    await writeStore(store);
    return this.getOverview(userId, profileId);
  },

  async getEvidenceFile(userId, profileId, evidenceId) {
    const { store } = await this.assertProfileOwner(userId, profileId);
    const evidence = store.activityEvidences.find(
      (e) => e.id === evidenceId && e.profileId === profileId
    );
    if (!evidence) {
      const err = new Error('Không tìm thấy minh chứng thuộc hồ sơ này.');
      err.status = 404;
      throw err;
    }

    const buffer = await fs.readFile(evidence.storagePath);
    return {
      fileName: evidence.fileName,
      mimeType: evidence.mimeType,
      buffer,
    };
  },

  async deleteEvidence(userId, profileId, evidenceId) {
    const { store } = await this.assertProfileOwner(userId, profileId);
    const idx = store.activityEvidences.findIndex(
      (e) => e.id === evidenceId && e.profileId === profileId
    );
    if (idx === -1) {
      const err = new Error('Không tìm thấy minh chứng cần xóa.');
      err.status = 404;
      throw err;
    }

    const [removed] = store.activityEvidences.splice(idx, 1);
    if (removed.storagePath) {
      await fs.rm(removed.storagePath, { force: true }).catch(() => {});
    }

    await writeStore(store);
    return this.getOverview(userId, profileId);
  },
};

/* ============================================================================
 * 2. Supabase PostgreSQL implementation
 * ========================================================================== */
function mapActivityRow(row) {
  return {
    id: row.id,
    universityId: row.university_id,
    title: row.title,
    category: row.category,
    description: row.description,
    termName: row.term_name,
    startAt: row.start_at,
    endAt: row.end_at,
    location: row.location,
    expectedPoints: Number(row.expected_points),
    officialSourceLabel: row.official_source_label,
    officialSourceUrl: row.official_source_url,
    isOfficial: Boolean(row.is_official),
    isDemo: Boolean(row.is_demo),
  };
}

function mapRecordRow(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    activityId: row.activity_id,
    termName: row.term_name,
    isFavorite: Boolean(row.is_favorite),
    participationStatus: row.participation_status,
    verificationStatus: row.verification_status,
    officialPoints: row.official_points !== null ? Number(row.official_points) : null,
    note: row.note,
    updatedAt: row.updated_at,
  };
}

function mapEvidenceRow(row) {
  return {
    id: row.id,
    activityRecordId: row.activity_record_id,
    profileId: row.profile_id,
    fileName: row.file_name,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    storagePath: row.storage_path,
    note: row.note,
    uploadedAt: row.uploaded_at,
  };
}

const supabaseTrainingPointsRepository = {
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

  async getOverview(userId, profileId, filters = {}) {
    const profile = await this.assertProfileOwner(userId, profileId);

    const [
      { data: uniRows, error: uniErr },
      { data: actRows, error: actErr },
      { data: recRows, error: recErr },
      { data: evRows, error: evErr },
    ] = await Promise.all([
      supabaseAdmin.from('universities').select('id, code, name'),
      supabaseAdmin.from('activities').select('*').order('start_at', { ascending: true }),
      supabaseAdmin.from('activity_records').select('*').eq('profile_id', profileId),
      supabaseAdmin.from('activity_evidences').select('*').eq('profile_id', profileId),
    ]);

    if (uniErr) throw uniErr;
    if (actErr) throw actErr;
    if (recErr) throw recErr;
    if (evErr) throw evErr;

    const activities = (actRows || []).map(mapActivityRow);
    const records = (recRows || []).map(mapRecordRow);
    const evidences = (evRows || []).map(mapEvidenceRow);

    const allHydrated = hydrateActivitiesWithRecords(
      activities,
      records,
      evidences,
      uniRows || []
    );

    const effectiveFilters = {
      ...filters,
      universityId: filters.universityId || profile.university_id,
    };

    return {
      summary: computeTrainingSummary(allHydrated),
      activities: filterHydratedActivities(allHydrated, effectiveFilters),
      categories: Array.from(new Set(activities.map((a) => a.category))),
      terms: Array.from(new Set(activities.map((a) => a.termName))),
    };
  },

  async upsertRecord(userId, profileId, activityId, payload) {
    await this.assertProfileOwner(userId, profileId);

    const { data: actRow, error: actErr } = await supabaseAdmin
      .from('activities')
      .select('id, term_name')
      .eq('id', activityId)
      .maybeSingle();

    if (actErr) throw actErr;
    if (!actRow) {
      const err = new Error('Hoạt động không tồn tại.');
      err.status = 404;
      throw err;
    }

    if (
      payload.participationStatus !== undefined &&
      !ALLOWED_PARTICIPATION.has(payload.participationStatus)
    ) {
      throw badRequest('Trạng thái tham gia không hợp lệ.');
    }

    const { data: existing, error: exErr } = await supabaseAdmin
      .from('activity_records')
      .select('*')
      .eq('profile_id', profileId)
      .eq('activity_id', activityId)
      .maybeSingle();

    if (exErr) throw exErr;

    const nextPayload = {
      profile_id: profileId,
      activity_id: activityId,
      term_name: actRow.term_name,
      is_favorite:
        payload.isFavorite !== undefined
          ? Boolean(payload.isFavorite)
          : existing?.is_favorite ?? false,
      participation_status:
        payload.participationStatus !== undefined
          ? payload.participationStatus
          : existing?.participation_status ?? 'none',
      note:
        payload.note !== undefined ? String(payload.note) : existing?.note ?? '',
      updated_at: new Date().toISOString(),
    };

    const { error: upsertErr } = await supabaseAdmin
      .from('activity_records')
      .upsert(nextPayload, { onConflict: 'profile_id,activity_id' });

    if (upsertErr) throw upsertErr;
    return this.getOverview(userId, profileId, payload.filters || {});
  },

  async addEvidence(userId, profileId, activityId, { file, note = '' }) {
    if (!file) {
      throw badRequest('Vui lòng chọn file minh chứng (JPG, PNG, WEBP hoặc PDF).');
    }
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw badRequest('Chỉ hỗ trợ file ảnh (JPG, PNG, WEBP) hoặc PDF.');
    }

    await this.assertProfileOwner(userId, profileId);

    const { data: actRow, error: actErr } = await supabaseAdmin
      .from('activities')
      .select('id, term_name')
      .eq('id', activityId)
      .maybeSingle();
    if (actErr) throw actErr;
    if (!actRow) {
      const err = new Error('Hoạt động không tồn tại.');
      err.status = 404;
      throw err;
    }

    let { data: record, error: recErr } = await supabaseAdmin
      .from('activity_records')
      .select('*')
      .eq('profile_id', profileId)
      .eq('activity_id', activityId)
      .maybeSingle();
    if (recErr) throw recErr;

    if (!record) {
      const { data: created, error: createErr } = await supabaseAdmin
        .from('activity_records')
        .insert({
          profile_id: profileId,
          activity_id: activityId,
          term_name: actRow.term_name,
          participation_status: 'participated',
          verification_status: 'pending_review',
        })
        .select('*')
        .single();
      if (createErr) throw createErr;
      record = created;
    } else if (record.verification_status === 'unverified') {
      await supabaseAdmin
        .from('activity_records')
        .update({ verification_status: 'pending_review', updated_at: new Date().toISOString() })
        .eq('id', record.id);
    }

    await supabaseAdmin.storage
      .createBucket(EVIDENCE_BUCKET, { public: false })
      .catch(() => {});

    const storagePath = `${profileId}/${crypto.randomUUID()}-${sanitizeFilename(file.originalname)}`;
    const { error: uploadErr } = await supabaseAdmin.storage
      .from(EVIDENCE_BUCKET)
      .upload(storagePath, file.buffer, { contentType: file.mimetype });
    if (uploadErr) throw uploadErr;

    const { error: evErr } = await supabaseAdmin.from('activity_evidences').insert({
      activity_record_id: record.id,
      profile_id: profileId,
      file_name: file.originalname,
      mime_type: file.mimetype,
      file_size: file.size,
      storage_path: storagePath,
      note: String(note || '').trim(),
    });
    if (evErr) throw evErr;

    return this.getOverview(userId, profileId);
  },

  async getEvidenceFile(userId, profileId, evidenceId) {
    await this.assertProfileOwner(userId, profileId);
    const { data: ev, error } = await supabaseAdmin
      .from('activity_evidences')
      .select('*')
      .eq('id', evidenceId)
      .eq('profile_id', profileId)
      .maybeSingle();
    if (error) throw error;
    if (!ev) {
      const err = new Error('Không tìm thấy minh chứng thuộc hồ sơ này.');
      err.status = 404;
      throw err;
    }

    const { data: blob, error: dlErr } = await supabaseAdmin.storage
      .from(EVIDENCE_BUCKET)
      .download(ev.storage_path);
    if (dlErr) throw dlErr;

    const arrayBuffer = await blob.arrayBuffer();
    return {
      fileName: ev.file_name,
      mimeType: ev.mime_type,
      buffer: Buffer.from(arrayBuffer),
    };
  },

  async deleteEvidence(userId, profileId, evidenceId) {
    await this.assertProfileOwner(userId, profileId);
    const { data: ev, error } = await supabaseAdmin
      .from('activity_evidences')
      .delete()
      .eq('id', evidenceId)
      .eq('profile_id', profileId)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!ev) {
      const err = new Error('Không tìm thấy minh chứng cần xóa.');
      err.status = 404;
      throw err;
    }
    if (ev.storage_path) {
      await supabaseAdmin.storage.from(EVIDENCE_BUCKET).remove([ev.storage_path]);
    }
    return this.getOverview(userId, profileId);
  },
};

export const trainingPointsRepository = env.isSupabaseConfigured
  ? supabaseTrainingPointsRepository
  : localTrainingPointsRepository;
