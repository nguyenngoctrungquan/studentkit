import { studyToolsRepository } from '../repositories/studyToolsRepository.js';

export async function getGpaOverview(req, res, next) {
  try {
    const data = await studyToolsRepository.getGpaOverview(
      req.currentUser.id,
      req.params.profileId
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function updateGradeScale(req, res, next) {
  try {
    const data = await studyToolsRepository.updateGradeScale(
      req.currentUser.id,
      req.params.profileId,
      req.body || {}
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function createGrade(req, res, next) {
  try {
    const data = await studyToolsRepository.addGrade(
      req.currentUser.id,
      req.params.profileId,
      req.body || {}
    );
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

export async function updateGrade(req, res, next) {
  try {
    const data = await studyToolsRepository.updateGrade(
      req.currentUser.id,
      req.params.profileId,
      req.params.gradeId,
      req.body || {}
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function deleteGrade(req, res, next) {
  try {
    const data = await studyToolsRepository.deleteGrade(
      req.currentUser.id,
      req.params.profileId,
      req.params.gradeId
    );
    res.json(data);
  } catch (error) {
    next(error);
  }
}
