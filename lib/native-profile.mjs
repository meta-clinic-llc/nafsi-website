import { therapistHref, siteOrigin } from './therapist-urls.mjs';
import { reviewedText } from './editorial-policy.mjs';

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const text = node => node?.tag === 'br' ? ' ' : node?.text ?? (node?.children || []).map(text).join('');
const descendants = (node, predicate) => node ? [...(predicate(node) ? [node] : []), ...(node.children || []).flatMap(child => descendants(child, predicate))] : [];
const fixSpelling = value => value.replace(/Psycologist/g, 'Psychologist');
const languageNames = { AR: 'العربية', EN: 'الإنكليزية', FR: 'الفرنسية', IT: 'الإيطالية', UR: 'الأردية', HI: 'الهندية', TR: 'التركية', TL: 'التاغالوغية', RU: 'الروسية' };

export function profileRating(row) {
  if (!Number.isInteger(row?.reviewCount) || row.reviewCount < 0) return { available: false, count: null, average: null };
  const average = row.averageRating;
  return { available: true, count: row.reviewCount, average: row.reviewCount > 0 && typeof average === 'number' && Number.isFinite(average) && average > 0 && average <= 5 ? average : null };
}

// Owner decision 2026-12-12: visible text must match the live site, whose Arabic profile card
// shows the experience as "N yrs". The saved snapshot was localised earlier, so map it back.
function originalYears(label) {
  if (label === 'سنة واحدة') return '1 yrs';
  if (label === 'سنتان') return '2 yrs';
  const match = typeof label === 'string' && label.match(/^(\d+) (?:سنوات|سنة)$/);
  return match ? `${match[1]} yrs` : label;
}

export function extractProfile(page) {
  const sections = Object.fromEntries((page.data?.biographySections || []).filter(section => section.name).map(section => [section.name, section.node]));
  const entries = name => {
    const structured = descendants(sections[name], node => /^(?:edu-item|exp-item)$/.test(node.attributes?.class || '')).map(node => ({
      title: fixSpelling(clean(text(descendants(node, child => /^h[1-6]$/.test(child.tag))[0]))),
      description: clean(text(descendants(node, child => child.tag === 'p')[0])),
    }));
    const plain = clean(text(sections[name]));
    return structured.length ? structured : plain ? [{ title: '', description: plain }] : [];
  };
  const heroes = Object.fromEntries((page.data?.heroDesktop || []).filter(section => section.name).map(section => [section.name, section.node]));
  const details = descendants(heroes.details, node => node.tag === 'p').map(node => clean(text(node)));
  const ar = page.locale === 'ar';
  return {
    id: page.profileId,
    locale: page.locale,
    href: page.facts.path,
    alternate: page.facts.langHref,
    name: page.profileMetadata.name,
    role: fixSpelling(page.profileMetadata.role),
    image: page.data.portraitDesktop.children.find(node => node.type === 'image')?.src || null,
    bookingHref: page.data.buttonHref,
    experienceLabel: originalYears(details[0] || clean(page.data.iconBoxText2)),
    languagesLabel: details[1] || clean(page.data.iconBoxText3),
    about: page.cms?.biography || clean(text(sections.about)),
    education: entries('education'),
    experience: entries('experience'),
    specialtiesInline: descendants(sections.specialties, node => node.tag === 'li').length === 0,
    specialties: descendants(sections.specialties, node => node.tag === 'li').length
      ? descendants(sections.specialties, node => node.tag === 'li').map(node => clean(text(node)))
      : clean(text(sections.specialties)).split(/[,،]\s*/).filter(Boolean),
    headings: Object.fromEntries(['about', 'education', 'specialties', 'experience', 'reviews'].map(name => [name, clean(text(sections[name + 'Heading']))])),
    bookingLabel: ar ? 'احجز عبر واتساب' : 'Book on WhatsApp',
  };
}

const field = value => typeof value === 'string' ? clean(value) : '';
const plainQuotes = value => value.replace(/[“”]/g, '"').replace(/’/g, "'");
const localized = (value, locale) => field(value?.[locale] || value?.en);

// WordPress renders education as one line in Arabic and as separate
// qualifications in English. Never combine jobs or degrees by array index.
function qualifications(rows, locale, work) {
  const ar = locale === 'ar';
  const items = [];
  for (const row of rows) {
    const title = localized(work ? row?.role : row?.degree, locale);
    const place = localized(work ? row?.organization : row?.university, locale);
    const number = work ? row?.years : row?.year;
    if (!title || !place || !Number.isInteger(number) || number < 0) return null;
    const suffix = work
      ? (number || ar ? ` – ${number} ${ar ? 'سنة' : 'yrs'}` : '')
      : (number ? ` (${number})` : '');
    items.push({ title, description: place.replace(/ - /g, ' – ') + suffix });
  }
  if (!work && ar && items.length) {
    return [{ title: '', description: items.map(item => item.title + ' – ' + item.description).join('، ') }];
  }
  return items;
}

export function withProfileDetails(profile, detail, cmsBiography) {
  if (!detail || detail.id !== profile.id) return cmsBiography ? { ...profile, about: cmsBiography } : profile;
  const { locale } = profile;
  const bio = reviewedText(field(locale === 'ar' ? detail.bio_ar : detail.bio));
  // Preserve the published quotation marks when the words have not changed.
  const about = bio && plainQuotes(bio) !== plainQuotes(profile.about) ? bio : profile.about;
  const specialties = detail.specializations.map(item => field(item?.['name_' + locale]));
  return {
    ...profile,
    about: cmsBiography || about,
    education: qualifications(detail.education, locale, false) ?? profile.education,
    experience: qualifications(detail.workExperience, locale, true) ?? profile.experience,
    specialties: specialties.every(Boolean) ? [...new Set(specialties)] : profile.specialties,
  };
}

export function withLiveProfile(profile, row) {
  if (!row) return { ...profile, rating: profileRating(null), liveDataAvailable: false };
  const ar = profile.locale === 'ar';
  const name = field(ar ? row.name_ar : row.name);
  const role = field(ar ? row.title_ar : row.title);
  const years = row.yearsOfExperience;
  const languages = Array.isArray(row.languages) ? row.languages.filter(language => typeof language === 'string').map(language => ar ? languageNames[language.toUpperCase()] || language : language).join(ar ? '، ' : ', ') : '';
  return {
    ...profile,
    name: name || profile.name,
    role: fixSpelling(role) || profile.role,
    experienceLabel: typeof years === 'number' && Number.isFinite(years) && years >= 0 ? `${years} yrs` : profile.experienceLabel,
    languagesLabel: languages || profile.languagesLabel,
    rating: profileRating(row),
    liveDataAvailable: true,
  };
}

export function nativeMetadata(page) {
  const meta = name => page.head.find(item => item.tag === 'meta' && (item.attrs?.name === name || item.attrs?.property === name))?.attrs?.content;
  const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical')?.attrs?.href;
  const languages = Object.fromEntries(page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs?.hreflang).map(item => [item.attrs.hreflang, item.attrs.href]));
  const title = page.head.find(item => item.tag === 'title')?.html;
  const description = reviewedText(meta('description') || '').replace(/\s+/g, ' ').trim();
  return { title, description, metadataBase: new URL(siteOrigin), alternates: { canonical, languages }, robots: { index: false, follow: false }, openGraph: { title, description, url: canonical, images: meta('og:image') ? [meta('og:image')] : [] }, twitter: { card: 'summary_large_image', title, description, images: meta('twitter:image') ? [meta('twitter:image')] : [] } };
}

export function profileSchema(profile) {
  const url = siteOrigin + therapistHref(profile.id, profile.locale);
  return { '@context': 'https://schema.org', '@type': 'ProfilePage', '@id': url + '#webpage', url, inLanguage: profile.locale, mainEntity: { '@type': 'Person', '@id': url + '#person', name: profile.name, jobTitle: profile.role, description: profile.about, url, image: profile.image ? siteOrigin + profile.image : undefined, worksFor: { '@type': 'MedicalOrganization', '@id': siteOrigin + '/#organization', name: 'Nafsi Health', url: siteOrigin, telephone: '+97143930096' } } };
}

export function organizationSchema() {
  return { '@context': 'https://schema.org', '@type': 'MedicalOrganization', '@id': siteOrigin + '/#organization', name: 'Nafsi Health', url: siteOrigin + '/', telephone: '+97143930096' };
}
