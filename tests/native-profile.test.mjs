import test from 'node:test';
import assert from 'node:assert/strict';
import profiles from '../content/therapist-slugs.json' with { type: 'json' };
import { loadPage, resolve } from '../lib/pages.mjs';
import { therapistHref } from '../lib/therapist-urls.mjs';
import { extractProfile, nativeMetadata, organizationSchema, profileRating, profileSchema, withLiveProfile, withProfileDetails } from '../lib/native-profile.mjs';
import { publicTherapist } from '../lib/therapist-detail.mjs';
import { filterTherapists } from '../lib/therapist-directory.mjs';
import nextConfig from '../next.config.mjs';
import nextUrls from 'next/dist/lib/metadata/resolvers/resolve-url.js';

test('Next renders the exact root canonical and hreflang URLs used by the sitemap', async () => {
  for (const path of ['/', '/ar/']) {
    const metadata = nativeMetadata(await loadPage(resolve(path, new URLSearchParams()).key));
    const urls = [metadata.alternates.canonical, ...Object.values(metadata.alternates.languages)];
    for (const url of urls) assert.equal(nextUrls.resolveAbsoluteUrlWithPathname(url, metadata.metadataBase, path, nextConfig), url);
  }
});

test('all 50 native profiles retain structured biographies and canonical metadata without captured DOM', async () => {
  for (const entry of profiles) for (const locale of ['en', 'ar']) {
    const href = therapistHref(entry.id, locale);
    const page = await loadPage(resolve(href, new URLSearchParams()).key);
    const profile = extractProfile(page);
    assert.equal(profile.id, entry.id);
    assert.equal(profile.href, href);
    assert.equal(profile.name, page.profileMetadata.name);
    assert.ok(profile.about.length > 30);
    const education = page.data.biographySections.find(section => section.name === 'education');
    const text = node => node?.text || (node?.children || []).map(text).join('');
    assert.equal(profile.education.length > 0, Boolean(text(education?.node).trim()), href + ' education');
    assert.ok(profile.specialties.length > 0, href + ' specialties');
    assert.ok(profile.headings.about && profile.headings.education);
    assert.ok(profile.image.startsWith('/vendor/'));
    assert.doesNotMatch(JSON.stringify(profile), /elementor|data-widget|291 reviews|291 تقييم/);
    const metadata = nativeMetadata(page);
    assert.equal(decodeURI(metadata.alternates.canonical), 'https://nafsihealth.com' + href);
    assert.ok(metadata.alternates.languages.en && metadata.alternates.languages.ar && metadata.alternates.languages['x-default']);
    assert.ok(metadata.description.length > 60);
    assert.equal(profileSchema(profile).mainEntity['@type'], 'Person');
  }
});

test('native ratings distinguish zero reviews from unavailable ratings', () => {
  assert.deepEqual(profileRating(null), { available: false, count: null, average: null });
  assert.deepEqual(profileRating({ reviewCount: 0, averageRating: 4.8 }), { available: true, count: 0, average: null });
  for (const averageRating of [NaN, Infinity, -1, 0, 6, '4.9']) assert.equal(profileRating({ reviewCount: 2, averageRating }).average, null);
  assert.equal(profileRating({ reviewCount: 2, averageRating: 4.4 }).average, 4.4);
});

test('native pages identify the medical organization with the approved contact number', () => {
  const schema = organizationSchema();
  assert.equal(schema['@type'], 'MedicalOrganization');
  assert.equal(schema['@id'], 'https://nafsihealth.com/#organization');
  assert.equal(schema.telephone, '+97143930096');
  assert.doesNotMatch(JSON.stringify(schema), /800|24\/7/);
});

test('native profile uses live labels without inventing biography or credentials', () => {
  const profile = { locale: 'en', name: 'Name', role: 'Role', about: 'Approved biography', experienceLabel: '8 yrs', languagesLabel: 'EN' };
  const updated = withLiveProfile(profile, { name: 'New name', title: 'Clinical Psycologist', yearsOfExperience: 17, languages: ['AR'], reviewCount: 0, averageRating: 0 });
  assert.equal(updated.role, 'Clinical Psychologist');
  assert.equal(updated.experienceLabel, '17 yrs');
  assert.equal(updated.about, profile.about);
  assert.equal(updated.rating.average, null);
});

const sample = {
  id: profiles[0].id, name: 'Example', languages: ['EN'], bio: 'Updated text', bio_ar: 'نبذة جديدة',
  education: [{ degree: { en: 'Degree', ar: 'شهادة' }, university: { en: 'University', ar: 'جامعة' }, year: 2017 }],
  workExperience: [{ role: { en: 'Role', ar: 'منصب' }, organization: { en: 'Clinic', ar: 'عيادة' }, years: 2 }],
  specializations: [{ name_en: 'Field', name_ar: 'مجال' }],
};

test('one bilingual detail request serves concurrent renders and never accepts arbitrary IDs', async () => {
  const urls = [];
  const get = async url => { urls.push(url.href); return JSON.stringify(sample); };
  assert.equal(await publicTherapist('../other', get), null);
  const load = () => publicTherapist(sample.id, get);
  const [en, ar] = await Promise.all([load(), load()]);
  assert.deepEqual(en.detail, sample);
  assert.equal(en.detail, ar.detail);
  assert.equal((await load()).detail, en.detail);
  assert.deepEqual(urls, ['https://api.nafsihealth.com/api/public/therapists/' + sample.id + '/profile']);
});

test('profile fields use the requested language, preserving published CMS text and section fallbacks', () => {
  const saved = { id: sample.id, locale: 'en', about: 'Local text', education: [], experience: [], specialties: ['Saved'] };
  const en = withProfileDetails(saved, sample);
  assert.equal(en.about, 'Updated text');
  assert.deepEqual(en.education, [{ title: 'Degree', description: 'University (2017)' }]);
  assert.deepEqual(en.experience, [{ title: 'Role', description: 'Clinic – 2 yrs' }]);
  assert.deepEqual(en.specialties, ['Field']);
  const ar = withProfileDetails({ ...saved, locale: 'ar' }, sample);
  assert.equal(ar.about, 'نبذة جديدة');
  assert.deepEqual(ar.education, [{ title: '', description: 'شهادة – جامعة (2017)' }]);
  assert.deepEqual(ar.experience, [{ title: 'منصب', description: 'عيادة – 2 سنة' }]);
  assert.deepEqual(ar.specialties, ['مجال']);
  assert.equal(withProfileDetails(saved, sample, 'Published biography').about, 'Published biography');
  assert.equal(withProfileDetails(saved, null, 'Published biography').about, 'Published biography');
  const incomplete = withProfileDetails(saved, { ...sample, bio: null, education: [null], specializations: [{}] });
  assert.equal(incomplete.about, saved.about);
  assert.equal(incomplete.education, saved.education);
  assert.equal(incomplete.specialties, saved.specialties);
  assert.equal(withProfileDetails(saved, { ...sample, id: profiles[1].id }), saved);
});

test('wrong, malformed or offline details cannot replace the registered profile', async () => {
  for (const raw of ['invalid', '{}', JSON.stringify({ ...sample, id: profiles[1].id })]) {
    const result = await publicTherapist(sample.id, async url => url.pathname.endsWith('/profile') ? raw :
      JSON.stringify({ data: [{ id: sample.id, name: 'Directory' }], meta: { total: 1, pageSize: 20, page: 1, totalPages: 1 } }));
    assert.equal(result.detail, null);
    assert.equal(result.row.name, 'Directory');
  }
  const offline = await publicTherapist(sample.id, async () => { throw Error('Offline'); });
  assert.equal(offline.detail, null);
  assert.equal(offline.row.id, sample.id);
  assert.ok(offline.stale);
});

test('a slow detail load can finish after the first render without issuing another profile call', async () => {
  let complete;
  let calls = 0;
  const get = async url => {
    if (!url.pathname.endsWith('/profile')) throw Error('Directory unavailable');
    calls++;
    return new Promise(resolve => { complete = resolve; });
  };
  assert.equal((await publicTherapist(sample.id, get, 5)).detail, null);
  complete(JSON.stringify(sample));
  assert.deepEqual((await publicTherapist(sample.id, get)).detail, sample);
  assert.equal(calls, 1);
});

test('native filters use the same multilingual matching rules as SSR', () => {
  const data = [{ id: 'one', name: 'Greta', name_ar: 'غريتا', languages: ['EN', 'IT'], specialistType: 'psychologist', focusAreas: ['Eating Disorders'] }, { id: 'two', name: 'Other', languages: ['AR'], specialistType: 'psychiatrist' }];
  assert.equal(filterTherapists(data, { filters: { language: ['italian'] } })[0].id, 'one');
  assert.equal(filterTherapists(data, { q: 'غريتا' })[0].id, 'one');
  assert.equal(filterTherapists(data, { filters: { focus: ['EatingDisorders'] } })[0].id, 'one');
  assert.equal(filterTherapists(data, { filters: { language: ['arabic'], specialistType: ['psychologist'] } }).length, 0);
});
