import { cache } from 'react';
import { loadPage, resolve } from './pages.mjs';
import { publicDirectory } from './public-directory.mjs';
import { publicTherapist } from './therapist-detail.mjs';
import { getTherapists } from './therapist-upstream.mjs';
import { therapistHref, therapistDirectories, profileForPath } from './therapist-urls.mjs';
import { extractProfile, withLiveProfile, withProfileDetails } from './native-profile.mjs';
import profiles from '../content/therapist-slugs.json' with { type: 'json' };
import profileUpdates from '../content/native/profile-updates.json' with { type: 'json' };
import { publishedCmsPage, withCmsContent } from './cms-content.mjs';

const portraitCache = new Map();

async function getPortraits(locale) {
  if (!portraitCache.has(locale)) portraitCache.set(locale, (async () => {
    const portraits = new Map();
    for (const profile of profiles) {
      const snapshot = await loadPage(resolve(therapistHref(profile.id, locale), new URLSearchParams()).key);
      portraits.set(profile.id, snapshot.data.portraitDesktop.children.find(node => node.type === 'image')?.src);
    }
    return portraits;
  })());
  try { return await portraitCache.get(locale); }
  catch (error) { portraitCache.delete(locale); throw error; }
}

export const getNativeProfile = cache(async (slug, locale) => {
  const registry = profileForPath(therapistDirectories[locale] + slug + '/');
  if (!registry) return null;
  const href = therapistHref(registry.id, locale);
  const found = resolve(href, new URLSearchParams());
  if (!found.key) return null;
  const page = withCmsContent(await loadPage(found.key), await publishedCmsPage(href));
  const { row, detail, stale } = await publicTherapist(registry.id, getTherapists);
  const saved = { ...extractProfile(page), ...profileUpdates[href] };
  const profile = withProfileDetails(withLiveProfile(saved, row), detail, page.cms?.biography);
  if (stale) profile.liveDataAvailable = false;
  return { page, profile, stale };
});

export const getNativeDirectory = cache(async locale => {
  const page = await loadPage(resolve(therapistDirectories[locale], new URLSearchParams()).key);
  const [catalog, portraits] = await Promise.all([publicDirectory(getTherapists), getPortraits(locale)]);
  return { page, catalog: { ...catalog, data: catalog.data.map(row => ({ ...row, nativeImage: portraits.get(row.id) || null, profileHref: therapistHref(row.id, locale) })) } };
});
