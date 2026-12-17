import { therapistHref } from './therapist-urls.mjs';
import { publicDirectory } from './public-directory.mjs';
import { THERAPIST_ENDPOINT } from './therapist-directory.mjs';

const byReader = new WeakMap();
const freshMs = 5 * 60_000;
const retryMs = 2_000;

// Only the registered public IDs can reach the upstream. One bilingual
// response serves both locales. Slow requests can finish after SSR returns.
function readDetail(id, get) {
  if (!byReader.has(get)) byReader.set(get, new Map());
  const entries = byReader.get(get);
  const previous = entries.get(id);
  if (previous && previous.until > Date.now()) return previous.promise;
  const entry = { until: Infinity };
  entries.set(id, entry);
  entry.promise = Promise.resolve()
    .then(() => get(new URL(`${THERAPIST_ENDPOINT}/${id}/profile`)))
    .then(raw => {
      const row = JSON.parse(raw);
      if (row?.id !== id || typeof row.name !== 'string' || !row.name.trim() ||
          !Array.isArray(row.languages) || !Array.isArray(row.specializations) ||
          !Array.isArray(row.education) || !Array.isArray(row.workExperience)) {
        throw new Error('Invalid therapist profile');
      }
      entry.until = Date.now() + freshMs;
      return row;
    })
    .catch(() => {
      entry.until = Date.now() + retryMs;
      return null;
    });
  return entry.promise;
}

export async function publicTherapist(id, get, budgetMs = 650) {
  if (!therapistHref(id)) return null;
  id = id.toLowerCase();
  const start = Date.now();
  let timer;
  try {
    const detail = await Promise.race([
      readDetail(id, get),
      new Promise(resolve => { timer = setTimeout(() => resolve(null), budgetMs); }),
    ]);
    if (detail) return { detail, row: detail, stale: false };
  } finally {
    clearTimeout(timer);
  }
  const catalog = await publicDirectory(get, Math.max(0, budgetMs - (Date.now() - start)));
  return { detail: null, row: catalog.data.find(row => row.id === id), stale: catalog.stale };
}
