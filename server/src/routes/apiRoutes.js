import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  register,
  login,
  getMe,
  updateMe,
} from '../controllers/authController.js';
import {
  getHealth,
  listUniversities,
  listMyProfiles,
  activateProfile,
  updateProfileTerm,
  updateProfileStudentCode,
  exportProfileBackup,
} from '../controllers/profileController.js';
import {
  getGpaOverview,
  updateGradeScale,
  createGrade,
  updateGrade,
  deleteGrade,
} from '../controllers/gpaController.js';
import {
  getScheduleOverview,
  lookupScheduleByMssv,
  uploadScheduleFile,
  updateScheduleCustom,
  deleteScheduleItem,
  downloadSampleCsv,
} from '../controllers/scheduleController.js';
import {
  getStudyHubFilters,
  listStudyHubSubjects,
  getStudyHubSubjectDetail,
  getStudyHubPreference,
  saveStudyHubPreference,
} from '../controllers/studyHubController.js';
import {
  getTrainingPointsOverview,
  updateActivityRecord,
  uploadActivityEvidence,
  downloadActivityEvidence,
  deleteActivityEvidence,
} from '../controllers/trainingPointsController.js';
import {
  createSubmission,
  listMySubmissions,
  listAllSubmissions,
  reviewSubmission,
  listAdminUsers,
  updateAdminUserRole,
  listPendingTrainingVerifications,
  verifyTrainingRecord,
} from '../controllers/moderationController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const apiRouter = Router();

// Public routes
apiRouter.get('/health', getHealth);
apiRouter.get('/universities', listUniversities);
apiRouter.post('/auth/register', register);
apiRouter.post('/auth/login', login);

// Auth profile routes (GĐ6)
apiRouter.get('/auth/me', requireAuth, getMe);
apiRouter.put('/auth/me', requireAuth, updateMe);

// Hồ sơ trường (GĐ2 & cập nhật MSSV GĐ6)
apiRouter.get('/profiles', requireAuth, listMyProfiles);
apiRouter.post('/profiles/activate', requireAuth, activateProfile);
apiRouter.put('/profiles/:profileId/term', requireAuth, updateProfileTerm);
apiRouter.put('/profiles/:profileId/student-code', requireAuth, updateProfileStudentCode);
apiRouter.get('/profiles/:profileId/backup', requireAuth, exportProfileBackup);

// Công cụ tính GPA (GĐ3)
apiRouter.get('/profiles/:profileId/gpa', requireAuth, getGpaOverview);
apiRouter.put('/profiles/:profileId/gpa/scale', requireAuth, updateGradeScale);
apiRouter.post('/profiles/:profileId/gpa/grades', requireAuth, createGrade);
apiRouter.put('/profiles/:profileId/gpa/grades/:gradeId', requireAuth, updateGrade);
apiRouter.delete('/profiles/:profileId/gpa/grades/:gradeId', requireAuth, deleteGrade);

// Thời khóa biểu (GĐ3)
apiRouter.get('/profiles/:profileId/schedules', requireAuth, getScheduleOverview);
apiRouter.get('/profiles/:profileId/schedules/sample-csv', requireAuth, downloadSampleCsv);
apiRouter.post('/profiles/:profileId/schedules/lookup-mssv', requireAuth, lookupScheduleByMssv);
apiRouter.post(
  '/profiles/:profileId/schedules/upload',
  requireAuth,
  upload.single('file'),
  uploadScheduleFile
);
apiRouter.put('/profiles/:profileId/schedules/:scheduleId', requireAuth, updateScheduleCustom);
apiRouter.delete('/profiles/:profileId/schedules/:scheduleId', requireAuth, deleteScheduleItem);

// Kho học tập (GĐ4)
apiRouter.get('/study-hub/filters', getStudyHubFilters);
apiRouter.get('/study-hub/subjects', listStudyHubSubjects);
apiRouter.get('/study-hub/subjects/:universitySubjectId', getStudyHubSubjectDetail);
apiRouter.get('/profiles/:profileId/study-hub-preference', requireAuth, getStudyHubPreference);
apiRouter.put('/profiles/:profileId/study-hub-preference', requireAuth, saveStudyHubPreference);

// Điểm rèn luyện (GĐ5)
apiRouter.get('/profiles/:profileId/training-points', requireAuth, getTrainingPointsOverview);
apiRouter.put(
  '/profiles/:profileId/training-points/activities/:activityId',
  requireAuth,
  updateActivityRecord
);
apiRouter.post(
  '/profiles/:profileId/training-points/activities/:activityId/evidences',
  requireAuth,
  upload.single('file'),
  uploadActivityEvidence
);
apiRouter.get(
  '/profiles/:profileId/training-points/evidences/:evidenceId/download',
  requireAuth,
  downloadActivityEvidence
);
apiRouter.delete(
  '/profiles/:profileId/training-points/evidences/:evidenceId',
  requireAuth,
  deleteActivityEvidence
);

// Đóng góp nội dung (Mọi tài khoản đã đăng nhập)
apiRouter.get('/submissions/mine', requireAuth, listMySubmissions);
apiRouter.post('/submissions', requireAuth, createSubmission);

// Kiểm duyệt & Phân quyền Quản trị (Moderator / Admin)
apiRouter.get(
  '/admin/submissions',
  requireAuth,
  requireRole('moderator', 'admin'),
  listAllSubmissions
);
apiRouter.post(
  '/admin/submissions/:submissionId/review',
  requireAuth,
  requireRole('moderator', 'admin'),
  reviewSubmission
);
apiRouter.get(
  '/admin/training-verifications',
  requireAuth,
  requireRole('moderator', 'admin'),
  listPendingTrainingVerifications
);
apiRouter.post(
  '/admin/training-verifications/:recordId',
  requireAuth,
  requireRole('moderator', 'admin'),
  verifyTrainingRecord
);
apiRouter.get(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  listAdminUsers
);
apiRouter.put(
  '/admin/users/:userId/role',
  requireAuth,
  requireRole('admin'),
  updateAdminUserRole
);
