import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../utils/authSecurity.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '../../data/demo-store.json');

const DEMO_DEFAULT_PASS_HASH = hashPassword('123456');

const SEED_DATA = {
  universities: [
    {
      id: 'uit',
      code: 'UIT',
      name: 'Trường Đại học Công nghệ Thông tin - ĐHQG TP.HCM',
      shortName: 'ĐH CNTT (UIT)',
      city: 'TP. Hồ Chí Minh',
      system: 'ĐHQG TP.HCM',
      dataStatus: 'DEMO',
      scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
      searchKeywords: 'uit cntt cong nghe thong tin dhqg hcm thu duc',
    },
    {
      id: 'hcmus',
      code: 'HCMUS',
      name: 'Trường Đại học Khoa học Tự nhiên - ĐHQG TP.HCM',
      shortName: 'ĐH KHTN (HCMUS)',
      city: 'TP. Hồ Chí Minh',
      system: 'ĐHQG TP.HCM',
      dataStatus: 'DEMO',
      scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
      searchKeywords: 'hcmus khtn khoa hoc tu nhien dhqg hcm',
    },
    {
      id: 'hcmut',
      code: 'HCMUT',
      name: 'Trường Đại học Bách khoa - ĐHQG TP.HCM',
      shortName: 'ĐH Bách khoa (HCMUT)',
      city: 'TP. Hồ Chí Minh',
      system: 'ĐHQG TP.HCM',
      dataStatus: 'DEMO',
      scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
      searchKeywords: 'hcmut bach khoa bk dhqg hcm',
    },
    {
      id: 'utc2',
      code: 'UTC2',
      name: 'Phân hiệu Trường Đại học Giao thông Vận tải tại TP.HCM',
      shortName: 'ĐH GTVT Phân hiệu TP.HCM (UTC2)',
      city: 'TP. Hồ Chí Minh',
      system: 'Bộ GD&ĐT',
      dataStatus: 'DEMO',
      scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
      searchKeywords: 'utc2 gtvt giao thong van tai phan hieu thu duc',
    },
    {
      id: 'hcmute',
      code: 'HCMUTE',
      name: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM',
      shortName: 'ĐH SPKT TP.HCM (HCMUTE)',
      city: 'TP. Hồ Chí Minh',
      system: 'Bộ GD&ĐT',
      dataStatus: 'DEMO',
      scheduleSourceNote: 'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
      searchKeywords: 'ute hcmute spkt su pham ky thuat thu duc',
    },
  ],
  users: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'student1.demo@studentkit.local',
      fullName: 'Sinh viên Demo 1',
      role: 'student',
      passwordHash: DEMO_DEFAULT_PASS_HASH,
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'student2.demo@studentkit.local',
      fullName: 'Sinh viên Demo 2',
      role: 'student',
      passwordHash: DEMO_DEFAULT_PASS_HASH,
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'admin.demo@studentkit.local',
      fullName: 'Quản trị viên Demo',
      role: 'admin',
      passwordHash: DEMO_DEFAULT_PASS_HASH,
    },
  ],
  profiles: [],
  academicTerms: [],
};

export async function readStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    const mergedUsers = (parsed.users || SEED_DATA.users).map((u) => ({
      ...u,
      passwordHash: u.passwordHash || DEMO_DEFAULT_PASS_HASH,
    }));
    return {
      ...SEED_DATA,
      ...parsed,
      users: mergedUsers,
      grades: parsed.grades || [],
      schedules: parsed.schedules || [],
      scheduleSyncLogs: parsed.scheduleSyncLogs || [],
      gradeScalesByUni: parsed.gradeScalesByUni || {},
      studyPreferences: parsed.studyPreferences || {},
      activityRecords: parsed.activityRecords || [],
      activityEvidences: parsed.activityEvidences || [],
      submissions: parsed.submissions || [],
      customMaterials: parsed.customMaterials || [],
      customActivities: parsed.customActivities || [],
    };
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    const initial = {
      ...structuredClone(SEED_DATA),
      grades: [],
      schedules: [],
      scheduleSyncLogs: [],
      gradeScalesByUni: {},
      studyPreferences: {},
      activityRecords: [],
      activityEvidences: [],
      submissions: [],
      customMaterials: [],
      customActivities: [],
    };
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

export async function writeStore(store) {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function hydrateProfiles(store, userId) {
  const uniMap = new Map(store.universities.map((u) => [u.id, u]));

  return store.profiles
    .filter((p) => p.userId === userId)
    .sort((a, b) => new Date(b.activatedAt) - new Date(a.activatedAt))
    .map((p) => {
      const terms = store.academicTerms.filter((t) => t.profileId === p.id);
      const currentTermObj =
        terms.find((t) => t.id === p.currentTermId) ||
        terms.find((t) => t.isCurrent) ||
        null;

      return {
        ...p,
        university: uniMap.get(p.universityId) || null,
        currentTerm: currentTermObj ? currentTermObj.name : 'Chưa thiết lập',
        terms,
      };
    });
}

/**
 * Repository lưu cục bộ bằng file JSON (chỉ dùng khi chưa cấu hình Supabase).
 */
export const localDemoRepository = {
  storageMode: 'local_demo',
  databaseLabel: 'Local JSON Store (DEMO — chưa kết nối Supabase)',

  async listUniversities() {
    const store = await readStore();
    return store.universities;
  },

  async listDemoUsers() {
    const store = await readStore();
    return store.users.map(({ passwordHash: _ignored, ...safeUser }) => safeUser);
  },

  async findUserById(userId) {
    const store = await readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;
    const { passwordHash: _ignored, ...safeUser } = user;
    return safeUser;
  },

  async listProfilesByUser(userId) {
    const store = await readStore();
    return hydrateProfiles(store, userId);
  },

  async createAndActivateProfile(userId, universityId) {
    const store = await readStore();
    const university = store.universities.find((u) => u.id === universityId);
    if (!university) {
      const err = new Error('Trường đại học không tồn tại.');
      err.status = 404;
      throw err;
    }

    const now = new Date().toISOString();

    // Lưu trữ (Archive) hồ sơ đang Active trước khi tạo hồ sơ mới
    store.profiles = store.profiles.map((p) =>
      p.userId === userId && p.status === 'active'
        ? { ...p, status: 'archived', archivedAt: now }
        : p
    );

    const existingCount = store.profiles.filter(
      (p) => p.userId === userId && p.universityId === universityId
    ).length;

    const newProfile = {
      id: crypto.randomUUID(),
      userId,
      universityId,
      profileName: `Hồ sơ ${university.code} #${existingCount + 1}`,
      status: 'active',
      currentTermId: null,
      activatedAt: now,
      archivedAt: null,
      createdAt: now,
    };

    store.profiles.push(newProfile);
    await writeStore(store);

    const hydrated = hydrateProfiles(store, userId);
    return hydrated.find((p) => p.id === newProfile.id);
  },

  async restoreProfile(userId, profileId) {
    const store = await readStore();
    const target = store.profiles.find(
      (p) => p.id === profileId && p.userId === userId
    );
    if (!target) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const now = new Date().toISOString();

    store.profiles = store.profiles.map((p) => {
      if (p.userId !== userId) return p;
      if (p.id === profileId) {
        return {
          ...p,
          status: 'active',
          activatedAt: now,
          archivedAt: null,
        };
      }
      if (p.status === 'active') {
        return {
          ...p,
          status: 'archived',
          archivedAt: now,
        };
      }
      return p;
    });

    await writeStore(store);

    const hydrated = hydrateProfiles(store, userId);
    return hydrated.find((p) => p.id === profileId);
  },

  async setProfileTerm(userId, profileId, termName) {
    const store = await readStore();
    const target = store.profiles.find(
      (p) => p.id === profileId && p.userId === userId
    );
    if (!target) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    const cleanName = (termName || '').trim();
    const isUnset = !cleanName || cleanName === 'Chưa thiết lập';

    // Bỏ trạng thái current ở các học kỳ cũ thuộc profile_id này
    store.academicTerms = store.academicTerms.map((t) =>
      t.profileId === profileId ? { ...t, isCurrent: false } : t
    );

    let nextTermId = null;

    if (!isUnset) {
      let existing = store.academicTerms.find(
        (t) => t.profileId === profileId && t.name === cleanName
      );
      if (existing) {
        existing.isCurrent = true;
        nextTermId = existing.id;
      } else {
        const created = {
          id: crypto.randomUUID(),
          profileId,
          name: cleanName,
          isCurrent: true,
          createdAt: new Date().toISOString(),
        };
        store.academicTerms.push(created);
        nextTermId = created.id;
      }
    }

    store.profiles = store.profiles.map((p) =>
      p.id === profileId ? { ...p, currentTermId: nextTermId } : p
    );

    await writeStore(store);

    const hydrated = hydrateProfiles(store, userId);
    return hydrated.find((p) => p.id === profileId);
  },

  async updateProfileStudentCode(userId, profileId, studentCode) {
    const store = await readStore();
    const idx = store.profiles.findIndex(
      (p) => p.id === profileId && p.userId === userId
    );
    if (idx === -1) {
      const err = new Error('Không tìm thấy hồ sơ thuộc tài khoản này.');
      err.status = 404;
      throw err;
    }

    store.profiles[idx] = {
      ...store.profiles[idx],
      studentCode: String(studentCode || '').trim(),
    };
    await writeStore(store);

    const hydrated = hydrateProfiles(store, userId);
    return hydrated.find((p) => p.id === profileId);
  },
};
