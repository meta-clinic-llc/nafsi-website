import { cache } from 'react';
import { loadPage, resolve } from './pages.mjs';
import { publicDirectory } from './public-directory.mjs';
import { getTherapists } from './therapist-upstream.mjs';
import { therapistHref, therapistDirectories, profileForPath } from './therapist-urls.mjs';
import { extractProfile, withLiveProfile } from './native-profile.mjs';
import profiles from '../content/therapist-slugs.json' with { type: 'json' };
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
  const found = resolve(therapistHref(registry.id, locale), new URLSearchParams());
  if (!found.key) return null;
  const page = withCmsContent(await loadPage(found.key), await publishedCmsPage(therapistHref(registry.id, locale)));
  const catalog = await publicDirectory(getTherapists);
  const profile = withLiveProfile(extractProfile(page), catalog.data.find(row => row.id === registry.id));
  if (catalog.stale) profile.liveDataAvailable = false;
  return { page, profile, stale: catalog.stale };
});

export const getNativeDirectory = cache(async locale => {
  const page = await loadPage(resolve(therapistDirectories[locale], new URLSearchParams()).key);
  const [catalog, portraits] = await Promise.all([publicDirectory(getTherapists), getPortraits(locale)]);
  return { page, catalog: { ...catalog, data: catalog.data.map(row => ({ ...row, nativeImage: portraits.get(row.id) || null, profileHref: therapistHref(row.id, locale) })) } };
});
