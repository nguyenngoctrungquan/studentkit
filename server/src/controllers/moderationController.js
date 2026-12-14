import { authAndModerationRepository } from '../repositories/authAndModerationRepository.js';

export async function createSubmission(req, res, next) {
  try {
    const submission = await authAndModerationRepository.createSubmission(
      req.currentUser.id,
      req.body || {}
    );
    res.status(201).json({ submission });
  } catch (error) {
    next(error);
  }
}

export async function listMySubmissions(req, res, next) {
  try {
    const submissions = await authAndModerationRepository.listMySubmissions(
      req.currentUser.id
    );
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
}

export async function listAllSubmissions(req, res, next) {
  try {
    const status = req.query.status || 'all';
    const submissions = await authAndModerationRepository.listAllSubmissions(status);
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
}

export async function reviewSubmission(req, res, next) {
  try {
    const submission = await authAndModerationRepository.reviewSubmission(
      req.currentUser.id,
      req.params.submissionId,
      req.body || {}
    );
    res.json({ submission });
  } catch (error) {
    next(error);
  }
}

export async function listAdminUsers(req, res, next) {
  try {
    const users = await authAndModerationRepository.listUsers();
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminUserRole(req, res, next) {
  try {
    const user = await authAndModerationRepository.updateUserRole(
      req.currentUser.id,
      req.params.userId,
      req.body?.role
    );
    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function listPendingTrainingVerifications(req, res, next) {
  try {
    const records =
      await authAndModerationRepository.listPendingTrainingVerifications();
    res.json({ records });
  } catch (error) {
    next(error);
  }
}

export async function verifyTrainingRecord(req, res, next) {
  try {
    const record = await authAndModerationRepository.verifyTrainingRecord(
      req.params.recordId,
      req.body || {}
    );
    res.json({ record });
  } catch (error) {
    next(error);
  }
}
