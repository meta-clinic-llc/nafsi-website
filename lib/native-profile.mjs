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

export function withLiveProfile(profile, row) {
  if (!row) return { ...profile, rating: profileRating(null), liveDataAvailable: false };
  const ar = profile.locale === 'ar';
  const name = ar ? row.name_ar : row.name;
  const role = ar ? row.title_ar : row.title;
  const years = row.yearsOfExperience;
  const languages = Array.isArray(row.languages) ? row.languages.filter(language => typeof language === 'string').map(language => ar ? languageNames[language.toUpperCase()] || language : language).join(ar ? '، ' : ', ') : '';
  return {
    ...profile,
    name: clean(name) || profile.name,
    role: fixSpelling(clean(role)) || profile.role,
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
