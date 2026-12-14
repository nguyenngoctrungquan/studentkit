import { profileRepository } from '../repositories/profileRepository.js';

const DEFAULT_DEMO_USER_ID = '11111111-1111-4111-8111-111111111111';

/**
 * Middleware xác định tài khoản đang thao tác ở Giai đoạn 2 (trước khi nối Đăng nhập GĐ6).
 * Cho phép gửi header `x-demo-user-id` để kiểm thử cô lập dữ liệu giữa 2 tài khoản Demo.
 */
export async function attachDemoUser(req, res, next) {
  try {
    const requestedUserId = (req.headers['x-demo-user-id'] || DEFAULT_DEMO_USER_ID).toString().trim();
    const user = await profileRepository.findUserById(requestedUserId);

    if (!user) {
      return res.status(401).json({
        error: 'Tài khoản không hợp lệ hoặc không tồn tại trong hệ thống.',
      });
    }

    req.currentUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
