import { studyHubRepository } from '../repositories/studyHubRepository.js';

export async function getStudyHubFilters(req, res, next) {
  try {
    const { universityId, facultyId, majorId, intakeYear } = req.query;
    const data = await studyHubRepository.getHierarchyFilters({
      universityId,
      facultyId,
      majorId,
      intakeYear,
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function listStudyHubSubjects(req, res, next) {
  try {
    const { curriculumId, search } = req.query;
    if (!curriculumId) {
      return res.json({ subjects: [] });
    }
    const subjects = await studyHubRepository.listCurriculumSubjects({
      curriculumId,
      search,
    });
    return res.json({ subjects });
  } catch (error) {
    return next(error);
  }
}

export async function getStudyHubSubjectDetail(req, res, next) {
  try {
    const detail = await studyHubRepository.getSubjectDetail(
      req.params.universitySubjectId
    );
    res.json(detail);
  } catch (error) {
    next(error);
  }
}

export async function getStudyHubPreference(req, res, next) {
  try {
    const preference = await studyHubRepository.getProfileStudyPreference(
      req.currentUser.id,
      req.params.profileId
    );
    res.json({ preference });
  } catch (error) {
    next(error);
  }
}

export async function saveStudyHubPreference(req, res, next) {
  try {
    const preference = await studyHubRepository.saveProfileStudyPreference(
      req.currentUser.id,
      req.params.profileId,
      req.body || {}
    );
    res.json({ preference });
  } catch (error) {
    next(error);
  }
}
