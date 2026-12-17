// Save only the public text that changed since the original profile capture.
// Build the complete update in memory so a failed fetch leaves the file intact.
import { writeFile } from 'node:fs/promises';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };
import { loadPage, resolve } from '../../lib/pages.mjs';
import { extractProfile, withProfileDetails } from '../../lib/native-profile.mjs';
import { therapistHref } from '../../lib/therapist-urls.mjs';
import { publicTherapist } from '../../lib/therapist-detail.mjs';
import { fetchTherapists } from '../../lib/fetch-therapists.mjs';

const fields = ['about', 'education', 'specialties', 'experience'];
export async function profileUpdates(get) {
  const updates = {};
  for (const { id } of profiles) {
    const { detail } = await publicTherapist(id, get, 60_000);
    if (!detail) throw Error('Incomplete public profile refresh');
    for (const locale of ['en', 'ar']) {
      const path = therapistHref(id, locale);
      const original = extractProfile(await loadPage(resolve(path, new URLSearchParams()).key));
      const current = withProfileDetails(original, detail);
      const changes = fields.filter(key => JSON.stringify(original[key]) !== JSON.stringify(current[key]));
      if (changes.length) updates[path] = Object.fromEntries(changes.map(key => [key, current[key]]));
    }
  }
  return updates;
}

if (import.meta.main) {
  const updates = await profileUpdates(url => fetchTherapists(url, { timeoutMs: 55_000 }));
  await writeFile(new URL('../../content/native/profile-updates.json', import.meta.url), JSON.stringify(updates, null, 2) + '\n');
  console.log('Updated public text for', Object.keys(updates).length, 'localized profiles');
}
