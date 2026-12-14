import { trainingPointsRepository } from '../repositories/trainingPointsRepository.js';

export async function getTrainingPointsOverview(req, res, next) {
  try {
    const { search, universityId, category, termName, timeFilter } = req.query;
    const data = await trainingPointsRepository.getOverview(
      req.currentUser.id,
      req.params.profileId,
      { search, universityId, category, termName, timeFilter }
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function updateActivityRecord(req, res, next) {
  try {
    const data = await trainingPointsRepository.upsertRecord(
      req.currentUser.id,
      req.params.profileId,
      req.params.activityId,
      req.body || {}
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function uploadActivityEvidence(req, res, next) {
  try {
    const data = await trainingPointsRepository.addEvidence(
      req.currentUser.id,
      req.params.profileId,
      req.params.activityId,
      {
        file: req.file,
        note: req.body?.note || '',
      }
    );
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

export async function downloadActivityEvidence(req, res, next) {
  try {
    const fileData = await trainingPointsRepository.getEvidenceFile(
      req.currentUser.id,
      req.params.profileId,
      req.params.evidenceId
    );
    res.setHeader('Content-Type', fileData.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(fileData.fileName)}"`
    );
    res.send(fileData.buffer);
  } catch (error) {
    next(error);
  }
}

export async function deleteActivityEvidence(req, res, next) {
  try {
    const data = await trainingPointsRepository.deleteEvidence(
      req.currentUser.id,
      req.params.profileId,
      req.params.evidenceId
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}
