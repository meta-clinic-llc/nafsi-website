import { loadTherapistCatalog } from './therapist-directory.mjs';
import snapshot from '../content/native/directory.json' with { type: 'json' };

export async function publicDirectory(get, budgetMs = 650) {
  const result = await loadTherapistCatalog(get, { budgetMs });
  if (result.ok) return result;
  return { ok: true, stale: true, asOf: snapshot.asOf, data: snapshot.data };
}
