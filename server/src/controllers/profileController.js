import { profileRepository } from '../repositories/profileRepository.js';
import { studyToolsRepository } from '../repositories/studyToolsRepository.js';
import { studyHubRepository } from '../repositories/studyHubRepository.js';
import { trainingPointsRepository } from '../repositories/trainingPointsRepository.js';

export async function getHealth(req, res) {
  res.json({
    ok: true,
    stage: 7,
    storageMode: profileRepository.storageMode,
    databaseLabel: profileRepository.databaseLabel,
  });
}

export async function listUniversities(req, res, next) {
  try {
    const universities = await profileRepository.listUniversities();
    res.json({ universities });
  } catch (error) {
    next(error);
  }
}

export async function listDemoUsers(req, res, next) {
  try {
    const users = await profileRepository.listDemoUsers();
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function listMyProfiles(req, res, next) {
  try {
    const profiles = await profileRepository.listProfilesByUser(req.currentUser.id);
    const activeProfile = profiles.find((p) => p.status === 'active') || null;
    const archivedProfiles = profiles.filter((p) => p.status === 'archived');

    res.json({
      user: req.currentUser,
      activeProfile,
      archivedProfiles,
      profiles,
    });
  } catch (error) {
    next(error);
  }
}

export async function activateProfile(req, res, next) {
  try {
    const { universityId, mode = 'create_new', profileId } = req.body || {};

    if (mode === 'restore') {
      if (!profileId) {
        return res.status(400).json({
          error: 'Thiếu profileId khi chọn khôi phục hồ sơ cũ.',
        });
      }
      const restored = await profileRepository.restoreProfile(
        req.currentUser.id,
        profileId
      );
      return res.json({ profile: restored, action: 'restored' });
    }

    if (!universityId) {
      return res.status(400).json({
        error: 'Thiếu universityId để tạo hồ sơ trường.',
      });
    }

    const created = await profileRepository.createAndActivateProfile(
      req.currentUser.id,
      universityId
    );
    return res.status(201).json({ profile: created, action: 'created' });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfileTerm(req, res, next) {
  try {
    const { profileId } = req.params;
    const { termName } = req.body || {};

    const updated = await profileRepository.setProfileTerm(
      req.currentUser.id,
      profileId,
      termName
    );
    res.json({ profile: updated });
  } catch (error) {
    next(error);
  }
}

export async function updateProfileStudentCode(req, res, next) {
  try {
    const { profileId } = req.params;
    const { studentCode } = req.body || {};

    const updated = await profileRepository.updateProfileStudentCode(
      req.currentUser.id,
      profileId,
      studentCode
    );
    res.json({ profile: updated });
  } catch (error) {
    next(error);
  }
}

export async function exportProfileBackup(req, res, next) {
  try {
    const { profileId } = req.params;
    const userId = req.currentUser.id;

    const profiles = await profileRepository.listProfilesByUser(userId);
    const profile = profiles.find((p) => p.id === profileId);
    if (!profile) {
      return res.status(404).json({
        error: 'Không tìm thấy hồ sơ thuộc tài khoản này.',
      });
    }

    const [gpa, schedule, studyHubPreference, trainingPoints] = await Promise.all([
      studyToolsRepository.getGpaOverview(userId, profileId),
      studyToolsRepository.getScheduleOverview(userId, profileId),
      studyHubRepository.getProfileStudyPreference(userId, profileId),
      trainingPointsRepository.getOverview(userId, profileId, {
        universityId: 'all',
      }),
    ]);

    const trackedActivities = (trainingPoints.activities || []).filter(
      (a) =>
        a.record.id !== null ||
        a.record.isFavorite ||
        a.record.participationStatus !== 'none' ||
        (a.record.evidences || []).length > 0
    );

    const backupPayload = {
      schemaVersion: '1.0',
      exportedAt: new Date().toISOString(),
      storageMode: profileRepository.storageMode,
      account: {
        id: req.currentUser.id,
        email: req.currentUser.email,
        fullName: req.currentUser.fullName,
        role: req.currentUser.role,
      },
      profile,
      gpa,
      schedule,
      studyHubPreference,
      trainingPoints: {
        summary: trainingPoints.summary,
        trackedActivities,
      },
    };

    const uniCode = (profile.university?.code || 'profile').toLowerCase();
    const dateStamp = new Date().toISOString().slice(0, 10);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="studentkit-backup-${uniCode}-${dateStamp}.json"`
    );
    return res.send(JSON.stringify(backupPayload, null, 2));
  } catch (error) {
    return next(error);
  }
}
