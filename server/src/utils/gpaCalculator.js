/**
 * Bảng quy đổi điểm tham khảo mặc định cho từng trường.
 * Ghi chú: Đây là cấu hình tham khảo ban đầu (isReference: true),
 * sinh viên có thể xem và tùy chỉnh trực tiếp theo quy chế hiện hành của trường mình.
 */
const PRESET_9_LEVELS = [
  { minScore10: 9.0, score4: 4.0, letter: 'A+' },
  { minScore10: 8.5, score4: 4.0, letter: 'A' },
  { minScore10: 8.0, score4: 3.5, letter: 'B+' },
  { minScore10: 7.0, score4: 3.0, letter: 'B' },
  { minScore10: 6.5, score4: 2.5, letter: 'C+' },
  { minScore10: 5.5, score4: 2.0, letter: 'C' },
  { minScore10: 5.0, score4: 1.5, letter: 'D+' },
  { minScore10: 4.0, score4: 1.0, letter: 'D' },
  { minScore10: 0.0, score4: 0.0, letter: 'F' },
];

const PRESET_VNU_STYLE = [
  { minScore10: 9.0, score4: 4.0, letter: 'A+' },
  { minScore10: 8.0, score4: 3.5, letter: 'A' },
  { minScore10: 7.0, score4: 3.0, letter: 'B+' },
  { minScore10: 6.0, score4: 2.5, letter: 'B' },
  { minScore10: 5.0, score4: 2.0, letter: 'C' },
  { minScore10: 4.0, score4: 1.0, letter: 'D' },
  { minScore10: 0.0, score4: 0.0, letter: 'F' },
];

export const DEFAULT_GRADE_SCALES_BY_UNI = {
  uit: {
    presetName: 'Quy đổi tham khảo UIT (7 mức)',
    isReference: true,
    note: 'Cấu hình tham khảo — bạn có thể chỉnh lại từng mốc điểm cho khớp quy chế mới nhất của UIT.',
    rules: PRESET_VNU_STYLE,
  },
  hcmus: {
    presetName: 'Quy đổi tham khảo HCMUS (7 mức)',
    isReference: true,
    note: 'Cấu hình tham khảo — bạn có thể chỉnh lại từng mốc điểm cho khớp quy chế hiện hành của HCMUS.',
    rules: PRESET_VNU_STYLE,
  },
  hcmut: {
    presetName: 'Quy đổi tham khảo HCMUT (9 mức)',
    isReference: true,
    note: 'Cấu hình tham khảo thang 9 bậc — bạn có thể điều chỉnh tùy theo khóa tuyển sinh.',
    rules: PRESET_9_LEVELS,
  },
  utc2: {
    presetName: 'Quy đổi tham khảo UTC2 (9 mức)',
    isReference: true,
    note: 'Cấu hình tham khảo thang 9 bậc theo quy chế tín chỉ — có thể chỉnh sửa trực tiếp.',
    rules: PRESET_9_LEVELS,
  },
  hcmute: {
    presetName: 'Quy đổi tham khảo HCMUTE (9 mức)',
    isReference: true,
    note: 'Cấu hình tham khảo thang 9 bậc — có thể điều chỉnh lại theo quy chế của trường.',
    rules: PRESET_9_LEVELS,
  },
};

export function getDefaultGradeScale(universityId) {
  const found = DEFAULT_GRADE_SCALES_BY_UNI[universityId];
  if (found) return structuredClone(found);
  return {
    presetName: 'Quy đổi chuẩn 9 mức (Tham khảo)',
    isReference: true,
    note: 'Cấu hình mặc định tham khảo.',
    rules: structuredClone(PRESET_9_LEVELS),
  };
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export function normalizeScaleRules(rules) {
  if (!Array.isArray(rules) || rules.length === 0) {
    throw badRequest('Bảng quy đổi phải có ít nhất 1 mức điểm.');
  }

  const normalized = rules.map((r) => {
    const minScore10 = Number(r.minScore10);
    const score4 = Number(r.score4);
    const letter = String(r.letter || '').trim();

    if (Number.isNaN(minScore10) || minScore10 < 0 || minScore10 > 10) {
      throw badRequest('Mốc điểm hệ 10 phải nằm trong khoảng từ 0 đến 10.');
    }
    if (Number.isNaN(score4) || score4 < 0 || score4 > 4) {
      throw badRequest('Điểm quy đổi hệ 4 phải nằm trong khoảng từ 0 đến 4.');
    }
    if (!letter) {
      throw badRequest('Điểm chữ không được để trống.');
    }

    return {
      minScore10: Number(minScore10.toFixed(2)),
      score4: Number(score4.toFixed(2)),
      letter,
    };
  });

  normalized.sort((a, b) => b.minScore10 - a.minScore10);
  if (normalized[normalized.length - 1].minScore10 > 0) {
    normalized.push({ minScore10: 0, score4: 0, letter: 'F' });
  }

  return normalized;
}

export function convertScore10To4(score10Input, scaleConfig) {
  const score10 = Number(score10Input);
  if (Number.isNaN(score10) || score10 < 0 || score10 > 10) {
    throw badRequest('Điểm hệ 10 phải nằm trong khoảng 0 đến 10.');
  }

  const rules = [...(scaleConfig?.rules || PRESET_9_LEVELS)].sort(
    (a, b) => b.minScore10 - a.minScore10
  );

  for (const rule of rules) {
    if (score10 >= rule.minScore10) {
      return {
        score10: Number(score10.toFixed(2)),
        score4: Number(rule.score4),
        letterGrade: rule.letter,
      };
    }
  }

  return { score10: Number(score10.toFixed(2)), score4: 0, letterGrade: 'F' };
}

export function calculateGpaSummary(grades = []) {
  let totalCredits = 0;
  let weightedScore4 = 0;
  let weightedScore10 = 0;
  const termBuckets = new Map();

  for (const g of grades) {
    const credits = Number(g.credits) || 0;
    const score4 = Number(g.score4) || 0;
    const score10 = Number(g.score10) || 0;
    if (credits <= 0) continue;

    totalCredits += credits;
    weightedScore4 += credits * score4;
    weightedScore10 += credits * score10;

    const termName = g.termName || 'Chưa phân học kỳ';
    const bucket = termBuckets.get(termName) || {
      termName,
      credits: 0,
      weighted4: 0,
      weighted10: 0,
      courseCount: 0,
    };

    bucket.credits += credits;
    bucket.weighted4 += credits * score4;
    bucket.weighted10 += credits * score10;
    bucket.courseCount += 1;
    termBuckets.set(termName, bucket);
  }

  const termSummaries = Array.from(termBuckets.values()).map((b) => ({
    termName: b.termName,
    credits: b.credits,
    courseCount: b.courseCount,
    gpa4: b.credits > 0 ? Number((b.weighted4 / b.credits).toFixed(2)) : 0,
    gpa10: b.credits > 0 ? Number((b.weighted10 / b.credits).toFixed(2)) : 0,
  }));

  return {
    totalCredits,
    courseCount: grades.length,
    cumulativeGpa4:
      totalCredits > 0 ? Number((weightedScore4 / totalCredits).toFixed(2)) : 0,
    cumulativeGpa10:
      totalCredits > 0 ? Number((weightedScore10 / totalCredits).toFixed(2)) : 0,
    termSummaries,
  };
}
