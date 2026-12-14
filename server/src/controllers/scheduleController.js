import { studyToolsRepository } from '../repositories/studyToolsRepository.js';
import { getScheduleAdapter } from '../adapters/schedule/adapterRegistry.js';

export async function getScheduleOverview(req, res, next) {
  try {
    const profile = await studyToolsRepository.assertProfileOwner(
      req.currentUser.id,
      req.params.profileId
    );
    const universityId = profile.universityId || profile.university_id;
    const adapter = getScheduleAdapter(universityId);
    const overview = await studyToolsRepository.getScheduleOverview(
      req.currentUser.id,
      req.params.profileId
    );

    res.json({
      adapterMetadata: adapter.getMetadata(),
      ...overview,
    });
  } catch (error) {
    next(error);
  }
}

export async function lookupScheduleByMssv(req, res, next) {
  try {
    const profile = await studyToolsRepository.assertProfileOwner(
      req.currentUser.id,
      req.params.profileId
    );
    const universityId = profile.universityId || profile.university_id;
    const adapter = getScheduleAdapter(universityId);

    const { studentId, useDemo = false } = req.body || {};

    // Không ghi studentId vào log hay database
    const lookupResult = await adapter.lookupByStudentId(studentId, {
      useDemo: Boolean(useDemo),
    });

    const overview = await studyToolsRepository.syncSchedules(
      req.currentUser.id,
      req.params.profileId,
      {
        items: lookupResult.items,
        sourceType: adapter.sourceStatus === 'public_api' && !useDemo ? 'official_api' : 'demo_mssv',
        fileFormat: null,
        status: lookupResult.status,
        isDemo: lookupResult.isDemo,
        connectionNote: lookupResult.connectionNote,
      }
    );

    res.json({
      adapterMetadata: adapter.getMetadata(),
      syncStatus: lookupResult.status,
      connectionNote: lookupResult.connectionNote,
      ...overview,
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadScheduleFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'Vui lòng chọn file thời khóa biểu (.csv, .xlsx hoặc .pdf).',
      });
    }

    const profile = await studyToolsRepository.assertProfileOwner(
      req.currentUser.id,
      req.params.profileId
    );
    const universityId = profile.universityId || profile.university_id;
    const adapter = getScheduleAdapter(universityId);

    const parsed = await adapter.parseUploadedFile(
      req.file.buffer,
      req.file.originalname
    );

    const overview = await studyToolsRepository.syncSchedules(
      req.currentUser.id,
      req.params.profileId,
      {
        items: parsed.items,
        sourceType: 'file_upload',
        fileFormat: parsed.fileFormat,
        status: 'success',
        isDemo: false,
        connectionNote: parsed.connectionNote,
      }
    );

    return res.json({
      adapterMetadata: adapter.getMetadata(),
      syncStatus: 'success',
      connectionNote: parsed.connectionNote,
      ...overview,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateScheduleCustom(req, res, next) {
  try {
    const overview = await studyToolsRepository.updateScheduleCustom(
      req.currentUser.id,
      req.params.profileId,
      req.params.scheduleId,
      req.body || {}
    );
    res.json(overview);
  } catch (error) {
    next(error);
  }
}

export async function deleteScheduleItem(req, res, next) {
  try {
    const overview = await studyToolsRepository.deleteScheduleItem(
      req.currentUser.id,
      req.params.profileId,
      req.params.scheduleId
    );
    res.json(overview);
  } catch (error) {
    next(error);
  }
}

export async function downloadSampleCsv(req, res, next) {
  try {
    const profile = await studyToolsRepository.assertProfileOwner(
      req.currentUser.id,
      req.params.profileId
    );
    const universityId = profile.universityId || profile.university_id;
    const code = universityId.toUpperCase();

    const csvLines = [
      'Mã môn,Tên môn,Thứ,Tiết BĐ,Tiết KT,Phòng,Giảng viên,Ngày BĐ,Ngày KT',
      `${code}101,Cấu trúc dữ liệu và Giải thuật (Mẫu),Thứ 2,1,3,B2.04,ThS. Nguyễn Văn A,2026-09-07,2026-12-26`,
      `${code}202,Hệ điều hành (Mẫu),Thứ 4,6,8,C1.12,TS. Trần Thị B,2026-09-07,2026-12-26`,
      `${code}303,Công nghệ Web (Mẫu),Thứ 6,2,4,A3.01,ThS. Lê Văn C,2026-09-07,2026-12-26`,
    ];

    const csvWithBom = `\uFEFF${csvLines.join('\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="tkb-mau-${universityId}.csv"`
    );
    res.send(csvWithBom);
  } catch (error) {
    next(error);
  }
}
