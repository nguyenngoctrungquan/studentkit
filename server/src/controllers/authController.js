import { authAndModerationRepository } from '../repositories/authAndModerationRepository.js';

export async function register(req, res, next) {
  try {
    const result = await authAndModerationRepository.register(req.body || {});
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authAndModerationRepository.login(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res) {
  res.json({ user: req.currentUser });
}

export async function updateMe(req, res, next) {
  try {
    const user = await authAndModerationRepository.updateMe(
      req.currentUser.id,
      req.body || {}
    );
    res.json({ user });
  } catch (error) {
    next(error);
  }
}
