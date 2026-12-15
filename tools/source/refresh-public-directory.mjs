// Refresh only the fields used by the public cards and filters. Run manually before a release.
import { writeFile } from 'node:fs/promises';
import { fetchTherapists } from '../../lib/fetch-therapists.mjs';
import { loadTherapistCatalog } from '../../lib/therapist-directory.mjs';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };

const catalog = await loadTherapistCatalog(url => fetchTherapists(url, {timeoutMs: 60000}));
if (!catalog.ok || catalog.stale || !catalog.data.length) throw Error('Could not refresh the complete public directory');
const known = new Set(profiles.map(row => row.id));
const fields = ['name','name_ar','title','title_ar','languages','type','specialistType','focusAreas','specializations','yearsOfExperience','reviewCount','averageRating'];
function publicValue(value) {
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (Array.isArray(value)) return value.filter(item => typeof item === 'string');
}
const data = catalog.data.filter(row => known.has(row.id)).map(row => ({
  id: row.id,
  ...Object.fromEntries(fields.map(key => [key, publicValue(row[key])])),
}));
if (!data.length || data.some(row => !row.name || !row.title || !row.languages?.length)) throw Error('Invalid public directory');
const snapshot = { asOf: new Date().toISOString().slice(0,10), data };
await writeFile(new URL('../../content/native/directory.json', import.meta.url), JSON.stringify(snapshot, null, 2) + '\n');
console.log('Saved public directory fields for', data.length, 'of', catalog.data.length, 'published practitioners');
