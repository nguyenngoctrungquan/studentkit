import { uitAdapter } from './uitAdapter.js';
import { hcmusAdapter } from './hcmusAdapter.js';
import { hcmutAdapter } from './hcmutAdapter.js';
import { utc2Adapter } from './utc2Adapter.js';
import { hcmuteAdapter } from './hcmuteAdapter.js';

const ADAPTERS = {
  uit: uitAdapter,
  hcmus: hcmusAdapter,
  hcmut: hcmutAdapter,
  utc2: utc2Adapter,
  hcmute: hcmuteAdapter,
};

export function getScheduleAdapter(universityId) {
  const adapter = ADAPTERS[universityId];
  if (!adapter) {
    const err = new Error(
      `Chưa có Schedule Adapter hỗ trợ cho trường "${universityId}".`
    );
    err.status = 400;
    throw err;
  }
  return adapter;
}
