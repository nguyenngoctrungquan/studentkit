import { profileRepository } from '../repositories/profileRepository.js';
import { verifyAuthToken } from '../utils/authSecurity.js';

/**
 * Middleware xác thực người dùng bằng Bearer JWT Token.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!token) {
      return res.status(401).json({
        error: 'Bạn cần đăng nhập để thực hiện thao tác này.',
      });
    }

    const decoded = verifyAuthToken(token);
    if (!decoded) {
      return res.status(401).json({
        error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
      });
    }

    const user = await profileRepository.findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        error: 'Tài khoản không tồn tại trong hệ thống.',
      });
    }

    req.currentUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Middleware phân quyền theo vai trò (student / moderator / admin).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return res.status(401).json({ error: 'Chưa xác thực tài khoản.' });
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      return res.status(403).json({
        error: 'Bạn không có quyền truy cập chức năng quản trị này.',
      });
    }
    return next();
  };
}
