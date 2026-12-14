import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { app } from '../src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEMO_STORE_PATH = path.resolve(__dirname, '../data/demo-store.json');
const EVIDENCE_DIR = path.resolve(__dirname, '../data/evidences');

let server;
let baseUrl;

before(async () => {
  await fs.rm(DEMO_STORE_PATH, { force: true });
  await fs.rm(EVIDENCE_DIR, { recursive: true, force: true });
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await fs.rm(DEMO_STORE_PATH, { force: true });
  await fs.rm(EVIDENCE_DIR, { recursive: true, force: true });
});

async function registerUser(fullName, email, password = 'password123') {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  });
  return { status: res.status, data: await res.json() };
}

async function loginUser(email, password) {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { status: res.status, data: await res.json() };
}

test('1. Bảo mật HTTP, Xác thực JWT & Phân quyền', async () => {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(healthRes.headers.get('x-powered-by'), null);

  // Thiếu token & token giả mạo bị chặn 401
  assert.equal((await fetch(`${baseUrl}/profiles`)).status, 401);
  assert.equal(
    (
      await fetch(`${baseUrl}/profiles`, {
        headers: { Authorization: 'Bearer fake.jwt.token' },
      })
    ).status,
    401
  );

  // Malformed JSON -> 400 & route lạ -> 404
  const badJsonRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad-json',
  });
  assert.equal(badJsonRes.status, 400);

  const notFoundRes = await fetch(`${baseUrl}/non-existent-route`);
  assert.equal(notFoundRes.status, 404);

  // Đăng ký & từ chối trùng email / mật khẩu yếu
  const r1 = await registerUser('Sinh viên A', 'sva@test.local', 'secret123');
  assert.equal(r1.status, 201);
  assert.equal(r1.data.user.role, 'student');

  const rDup = await registerUser('Sinh viên A2', 'sva@test.local', 'secret123');
  assert.equal(rDup.status, 409);

  const rWeak = await registerUser('Ngắn', 'weak@test.local', '123');
  assert.equal(rWeak.status, 400);

  // Sinh viên thường không được gọi route admin -> 403
  const forbidden = await fetch(`${baseUrl}/admin/users`, {
    headers: { Authorization: `Bearer ${r1.data.token}` },
  });
  assert.equal(forbidden.status, 403);

  // Admin không được tự hạ quyền chính mình -> 400
  const adminLogin = await loginUser('admin.demo@studentkit.local', '123456');
  assert.equal(adminLogin.status, 200);
  const selfDemote = await fetch(
    `${baseUrl}/admin/users/${adminLogin.data.user.id}/role`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminLogin.data.token}`,
      },
      body: JSON.stringify({ role: 'student' }),
    }
  );
  assert.equal(selfDemote.status, 400);
});

test('2. Hồ sơ trường Active/Archived, Khôi phục & Cô lập tài khoản', async () => {
  const { data: authA } = await registerUser('User Alpha', 'alpha@test.local');
  const { data: authB } = await registerUser('User Beta', 'beta@test.local');

  // User Alpha tạo UIT và đặt học kỳ HK1
  const createUit = await fetch(`${baseUrl}/profiles/activate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authA.token}`,
    },
    body: JSON.stringify({ universityId: 'uit', mode: 'create_new' }),
  });
  assert.equal(createUit.status, 201);
  const { profile: uitProfile } = await createUit.json();

  await fetch(`${baseUrl}/profiles/${uitProfile.id}/term`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authA.token}`,
    },
    body: JSON.stringify({ termName: 'Học kỳ 1 (2026 - 2027)' }),
  });

  // Chuyển sang HCMUS -> UIT thành Archived nhưng giữ nguyên HK1
  const createHcmus = await fetch(`${baseUrl}/profiles/activate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authA.token}`,
    },
    body: JSON.stringify({ universityId: 'hcmus', mode: 'create_new' }),
  });
  assert.equal(createHcmus.status, 201);

  const listA = await (
    await fetch(`${baseUrl}/profiles`, {
      headers: { Authorization: `Bearer ${authA.token}` },
    })
  ).json();
  assert.equal(listA.activeProfile.universityId, 'hcmus');
  assert.equal(listA.archivedProfiles.length, 1);
  assert.equal(listA.archivedProfiles[0].currentTerm, 'Học kỳ 1 (2026 - 2027)');

  // Khôi phục lại UIT
  const restoreUit = await fetch(`${baseUrl}/profiles/activate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authA.token}`,
    },
    body: JSON.stringify({ mode: 'restore', profileId: uitProfile.id }),
  });
  assert.equal(restoreUit.status, 200);
  const restored = await restoreUit.json();
  assert.equal(restored.profile.currentTerm, 'Học kỳ 1 (2026 - 2027)');

  // User Beta không thể truy cập, sửa hoặc sao lưu profile của User Alpha (404)
  assert.equal(
    (
      await fetch(`${baseUrl}/profiles/${uitProfile.id}/gpa`, {
        headers: { Authorization: `Bearer ${authB.token}` },
      })
    ).status,
    404
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/profiles/${uitProfile.id}/backup`, {
        headers: { Authorization: `Bearer ${authB.token}` },
      })
    ).status,
    404
  );
});

test('3. Tính GPA trọng số tín chỉ, cấu hình riêng từng trường & validation', async () => {
  const { data: auth } = await registerUser('GPA Tester', 'gpa@test.local');
  const { profile } = await (
    await fetch(`${baseUrl}/profiles/activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ universityId: 'uit', mode: 'create_new' }),
    })
  ).json();

  // Điểm > 10 hoặc tín chỉ <= 0 -> 400
  const badGrade = await fetch(`${baseUrl}/profiles/${profile.id}/gpa/grades`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`,
    },
    body: JSON.stringify({
      courseCode: 'ERR1',
      courseName: 'Lỗi',
      credits: 0,
      score10: 11,
    }),
  });
  assert.equal(badGrade.status, 400);

  // Thêm 2 môn và tính GPA trọng số
  await fetch(`${baseUrl}/profiles/${profile.id}/gpa/grades`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`,
    },
    body: JSON.stringify({
      termName: 'Học kỳ 1 (2026 - 2027)',
      courseCode: 'IT001',
      courseName: 'Nhập môn Lập trình',
      credits: 4,
      score10: 9.0,
    }),
  });
  const after2 = await (
    await fetch(`${baseUrl}/profiles/${profile.id}/gpa/grades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        termName: 'Học kỳ 1 (2026 - 2027)',
        courseCode: 'IT002',
        courseName: 'OOP',
        credits: 2,
        score10: 7.0,
      }),
    })
  ).json();
  // (4*4.0 + 2*3.0) / 6 = 3.67
  assert.equal(after2.summary.totalCredits, 6);
  assert.equal(after2.summary.cumulativeGpa4, 3.67);
});

test('4. Thời khóa biểu: Adapter, chặn xác thực, CSV/XLSX, giữ ghi chú & xử lý file lỗi', async () => {
  const { data: auth } = await registerUser('TKB Tester', 'tkb@test.local');
  const { profile } = await (
    await fetch(`${baseUrl}/profiles/activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ universityId: 'hcmut', mode: 'create_new' }),
    })
  ).json();

  // useDemo=false bị chặn xác thực và không lộ MSSV
  const blocked = await (
    await fetch(`${baseUrl}/profiles/${profile.id}/schedules/lookup-mssv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ studentId: 'MSSV_SECRET_1234', useDemo: false }),
    })
  ).json();
  assert.equal(blocked.syncStatus, 'blocked_auth');
  assert.ok(!JSON.stringify(blocked).includes('MSSV_SECRET_1234'));

  // Đồng bộ DEMO -> chỉnh cá nhân -> đồng bộ lại không mất ghi chú
  const synced = await (
    await fetch(`${baseUrl}/profiles/${profile.id}/schedules/lookup-mssv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ studentId: 'DEMO2026', useDemo: true }),
    })
  ).json();
  assert.equal(synced.syncStatus, 'success');
  const schId = synced.items[0].id;

  await fetch(`${baseUrl}/profiles/${profile.id}/schedules/${schId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`,
    },
    body: JSON.stringify({
      customNote: 'Ghi chú cá nhân',
      customOverrides: { room: 'PHONG-RIENG' },
    }),
  });

  const resynced = await (
    await fetch(`${baseUrl}/profiles/${profile.id}/schedules/lookup-mssv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ studentId: 'DEMO2026', useDemo: true }),
    })
  ).json();
  const item = resynced.items.find((i) => i.id === schId);
  assert.equal(item.customNote, 'Ghi chú cá nhân');
  assert.equal(item.effective.room, 'PHONG-RIENG');

  // Upload XLSX hợp lệ
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('TKB');
  ws.addRow(['Mã môn', 'Tên môn', 'Thứ', 'Tiết BĐ', 'Tiết KT', 'Phòng']);
  ws.addRow(['CO3001', 'Công nghệ Phần mềm', 'Thứ 4', 2, 4, 'H6-301']);
  const xlsxBuf = await wb.xlsx.writeBuffer();
  const xlsxForm = new FormData();
  xlsxForm.append(
    'file',
    new Blob([xlsxBuf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    'tkb.xlsx'
  );
  const xlsxRes = await fetch(`${baseUrl}/profiles/${profile.id}/schedules/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${auth.token}` },
    body: xlsxForm,
  });
  assert.equal(xlsxRes.status, 200);

  // File thay đổi cấu trúc thiếu cột -> 400
  const badCsvForm = new FormData();
  badCsvForm.append('file', new Blob(['cot_la,cot_2\n1,2\n'], { type: 'text/csv' }), 'bad.csv');
  const badCsvRes = await fetch(`${baseUrl}/profiles/${profile.id}/schedules/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${auth.token}` },
    body: badCsvForm,
  });
  assert.equal(badCsvRes.status, 400);

  // File quá dung lượng 5MB -> MulterError trả HTTP 400
  const hugeForm = new FormData();
  hugeForm.append(
    'file',
    new Blob([Buffer.alloc(5 * 1024 * 1024 + 100, 'a')], { type: 'text/csv' }),
    'huge.csv'
  );
  const hugeRes = await fetch(`${baseUrl}/profiles/${profile.id}/schedules/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${auth.token}` },
    body: hugeForm,
  });
  assert.equal(hugeRes.status, 400);
});

test('5. Kho học tập, Điểm rèn luyện, Kiểm duyệt & Sao lưu dữ liệu hồ sơ (Backup JSON)', async () => {
  // Kho học tập tách môn chuẩn hóa & riêng trường
  const uitDetail = await (
    await fetch(`${baseUrl}/study-hub/subjects/usub-uit-dsa-26`)
  ).json();
  assert.equal(uitDetail.canonicalSubject.canonicalCode, 'STD-DSA');
  assert.equal(uitDetail.materialsByType.syllabus[0].scope, 'university_specific');

  const { data: student } = await registerUser('Backup User', 'backup@test.local');
  const { profile } = await (
    await fetch(`${baseUrl}/profiles/activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${student.token}`,
      },
      body: JSON.stringify({ universityId: 'uit', mode: 'create_new' }),
    })
  ).json();

  // Điểm rèn luyện: bỏ qua officialPoints giả mạo từ client
  const tpRes = await (
    await fetch(
      `${baseUrl}/profiles/${profile.id}/training-points/activities/act-uit-career-2026`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${student.token}`,
        },
        body: JSON.stringify({
          isFavorite: true,
          participationStatus: 'participated',
          officialPoints: 50,
          verificationStatus: 'confirmed',
        }),
      }
    )
  ).json();
  assert.equal(tpRes.summary.expectedParticipated, 5);
  assert.equal(tpRes.summary.confirmedOfficialPoints, 0);

  // Gửi đóng góp & Admin duyệt
  const subRes = await (
    await fetch(`${baseUrl}/submissions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${student.token}`,
      },
      body: JSON.stringify({
        profileId: profile.id,
        universityId: 'uit',
        targetType: 'activity',
        title: 'Hội thảo An toàn Thông tin UIT 2027',
        payload: { category: 'Học thuật', expectedPoints: 3 },
      }),
    })
  ).json();

  const { data: admin } = await loginUser('admin.demo@studentkit.local', '123456');
  await fetch(`${baseUrl}/admin/submissions/${subRes.submission.id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${admin.token}`,
    },
    body: JSON.stringify({ decision: 'approved', reviewNote: 'Hợp lệ' }),
  });

  // Xuất bản sao lưu JSON theo profile_id
  const backupRes = await fetch(`${baseUrl}/profiles/${profile.id}/backup`, {
    headers: { Authorization: `Bearer ${student.token}` },
  });
  assert.equal(backupRes.status, 200);
  const backup = await backupRes.json();
  assert.equal(backup.schemaVersion, '1.0');
  assert.equal(backup.profile.id, profile.id);
  assert.equal(backup.trainingPoints.trackedActivities.length, 1);
  assert.ok(!JSON.stringify(backup).includes('passwordHash'));
});
