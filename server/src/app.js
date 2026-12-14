import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { env } from './config/env.js';
import { apiRouter } from './routes/apiRoutes.js';

export const app = express();

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  cors({
    origin: env.clientOrigin,
  })
);
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRouter);

app.use('/api', (req, res) => {
  res.status(404).json({
    error: `Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Kích thước file vượt quá giới hạn cho phép (5MB).'
        : 'Lỗi tải tệp lên máy chủ.';
    return res.status(400).json({ error: message });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
  }

  const status = err.status || 500;
  const safeMessage =
    status >= 500
      ? 'Đã xảy ra lỗi máy chủ nội bộ. Vui lòng thử lại sau.'
      : err.message || 'Yêu cầu không hợp lệ.';

  return res.status(status).json({ error: safeMessage });
});
