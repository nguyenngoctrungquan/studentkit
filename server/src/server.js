import { app } from './app.js';
import { env } from './config/env.js';
import { profileRepository } from './repositories/profileRepository.js';

app.listen(env.port, () => {
  console.log(`[StudentKit Server] Đang chạy tại http://localhost:${env.port}`);
  console.log(`[StudentKit Server] Chế độ lưu trữ: ${profileRepository.databaseLabel}`);
});
