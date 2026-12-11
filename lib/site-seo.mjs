import { canonicalSiteHref, siteOrigin, therapistHref } from './therapist-urls.mjs';
import approvedPageSeo from '../content/shared/page-seo.json' with { type: 'json' };

function rewriteUrls(value) {
  if (typeof value === 'string') return canonicalSiteHref(value);
  if (Array.isArray(value)) return value.map(rewriteUrls);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, rewriteUrls(entry)]));
  return value;
}

function setMeta(page, attribute, name, content) {
  page.head = page.head.filter(item => !(item.tag === 'meta' && item.attrs?.[attribute] === name));
  page.head.push({ tag: 'meta', attrs: { [attribute]: name, content } });
}

function textOf(node) {
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (!node || typeof node !== 'object') return '';
  return node.text ?? textOf(node.children || node.node);
}

function excerpt(value, length = 165) {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= length) return text;
  return text.slice(0, length - 1).replace(/\s+\S*$/, '').replace(/[,،;:]$/, '') + '…';
}

function descriptionFor(page, title) {
  const arabic = page.locale === 'ar';
  if (page.profileMetadata?.name) {
    const { name, role } = page.profileMetadata;
    const biography = textOf(page.data?.biographySections?.find(section => section.name === 'about'));
    if (biography.trim()) return excerpt(biography);
    return arabic
      ? `${name}، ${role}. تعرّف على الخلفية المهنية ومجالات العمل ولغات الجلسات، واطّلع على الملف الشخصي على منصة نفسي.`
      : `${name}, ${role}. Explore professional background, therapy approach and session languages in this therapist profile on Nafsi Health.`;
  }
  const existing = page.head.find(item => item.tag === 'meta' && item.attrs?.name === 'description')?.attrs.content;
  if (existing?.trim()) return existing.trim();
  const topic = title.replace(/\s*[-|]\s*Nafsi Health.*$/, '').trim();
  if (page.route === '/ar/') return 'تعرّف على خدمات العلاج النفسي عبر الإنترنت مع نفسي. تصفّح ملفات الأخصائيين النفسيين والأطباء النفسيين ولغات الجلسات في الإمارات.';
  if (page.route === '/ar/المعالجون/') return 'تصفّح المعالجين والأخصائيين النفسيين على منصة نفسي. ابحث حسب التخصص واللغة ونوع الجلسة، واطّلع على الخلفية المهنية لكل أخصائي.';
  if (page.route === '/privacy-policy/') return 'Read the Nafsi Health privacy policy, including information about personal data, how it is handled and how to contact our team.';
  if (page.route === '/terms-conditions/') return 'Read the terms and conditions for using Nafsi Health, including service information, user responsibilities and contact details.';
  if (page.data?.bodyBlocks || page.data?.newsContent?.bodyBlocks) {
    const blocks = page.data.bodyBlocks || page.data.newsContent.bodyBlocks;
    const paragraph = blocks.find(block => block.tag === 'p' && textOf(block).trim().length > 60);
    if (paragraph) return excerpt(textOf(paragraph));
  }
  if (page.content && /(?:category|author|المدونات)/.test(page.route)) return arabic
    ? excerpt(`تصفّح ${topic} على منصة نفسي: مقالات عن الصحة النفسية والعلاج عبر الإنترنت والرفاهية. انتقل إلى المقالات للاطلاع على التفاصيل.`)
    : excerpt(`Browse ${topic}: Nafsi Health articles about mental health, online therapy and wellbeing. Explore the collection and read each article in full.`);
  const news = page.route.includes('/news/');
  return arabic
    ? excerpt(`${news ? 'من أخبار نفسي' : 'على منصة نفسي'}: ${topic}. اقرأ المحتوى الكامل والتفاصيل ذات الصلة.`)
    : excerpt(`${news ? 'Nafsi Health news' : 'Explore Nafsi Health'}: ${topic}. Read the full page and related information.`);
}

export function applySiteSeo(input) {
  const sourceUrl = new URL(input.route, siteOrigin);
  const profileId = sourceUrl.searchParams.get('id');
  const page = rewriteUrls(input);
  const canonical = new URL(page.route, siteOrigin).href;
  const profile = profileId && therapistHref(profileId, page.locale);
  if (profile) {
    page.profileId = profileId;
    page.facts.langHref = therapistHref(profileId, page.locale === 'ar' ? 'en' : 'ar');
  }
  const approved = approvedPageSeo[decodeURIComponent(new URL(canonical).pathname)];
  const title = approved?.title || page.head.find(item => item.tag === 'title')?.html || 'Nafsi Health';
  const description = (approved?.description || descriptionFor(page, title)).replace(/\s+/g, ' ').trim();
  if (approved) {
    page.head = page.head.filter(item => item.tag !== 'title');
    page.head.push({ tag: 'title', attrs: {}, html: title });
    setMeta(page, 'property', 'og:title', title);
    setMeta(page, 'name', 'twitter:title', title);
  }
  setMeta(page, 'name', 'description', description);
  setMeta(page, 'property', 'og:description', description);
  setMeta(page, 'name', 'twitter:description', description);
  setMeta(page, 'property', 'og:url', canonical);
  setMeta(page, 'name', 'robots', 'noindex, nofollow');
  page.head = page.head.filter(item => !(item.tag === 'link' && item.attrs?.rel === 'canonical'));
  page.head.push({ tag: 'link', attrs: { rel: 'canonical', href: canonical } });
  const english = page.head.find(item => item.tag === 'link' && item.attrs?.hreflang === 'en')?.attrs.href;
  page.head = page.head.filter(item => !(item.tag === 'link' && item.attrs?.hreflang === 'x-default'));
  page.head.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: english || canonical } });
  for (const item of page.head) {
    if (item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs.href?.startsWith(siteOrigin)) item.attrs.href = new URL(item.attrs.href).href;
    if (item.tag === 'script' && item.attrs?.type === 'application/ld+json' && item.html) {
      try {
        const schema = rewriteUrls(JSON.parse(item.html));
        if (approved) for (const node of schema['@graph'] || [schema]) {
          const types = [].concat(node['@type'] || []);
          const url = node.url || node['@id'];
          if (types.some(type => ['WebPage', 'CollectionPage', 'MedicalWebPage'].includes(type)) &&
              typeof url === 'string' && decodeURI(new URL(url, siteOrigin).href) === decodeURI(canonical)) {
            node.name = title;
            node.description = description;
          }
        }
        item.html = JSON.stringify(schema).replaceAll('<', '\\u003c');
      } catch {}
    }
  }
  page.head = page.head.filter(item => item.attrs?.id !== 'nafsi-site-schema');
  if (profile) page.head = page.head.filter(item => !(item.tag === 'script' && item.attrs?.type === 'application/ld+json'));
  const organization = { '@type': 'MedicalOrganization', '@id': siteOrigin + '/#organization', name: 'Nafsi Health', url: siteOrigin + '/', telephone: '+97143930096' };
  const graph = [organization];
  const clinicalArticles = new Set(['P873', 'P875', 'P877', 'P879', 'P881', 'P883', 'P885', 'P2347', 'P2351', 'P2355', 'P2359', 'P2361', 'P2365', 'P2367']);
  if (clinicalArticles.has(page.key)) graph.push({
    '@type': 'MedicalWebPage', '@id': canonical, url: canonical, name: title, description,
    inLanguage: page.locale, publisher: { '@id': organization['@id'] },
  });
  if (['/', '/ar/'].includes(page.route)) graph.push({
    '@type': 'Service', '@id': siteOrigin + '/#online-therapy-service',
    name: page.locale === 'ar' ? 'العلاج النفسي عبر الإنترنت' : 'Online psychological therapy',
    provider: { '@id': organization['@id'] },
  });
  if (profile) {
    const portrait = page.head.find(item => item.attrs?.property === 'og:image')?.attrs.content;
    graph.push({
      '@type': 'ProfilePage', '@id': canonical, url: canonical, name: title, description,
      inLanguage: page.locale, mainEntity: { '@id': canonical + '#person' },
      publisher: { '@id': organization['@id'] },
    }, {
      '@type': 'Person', '@id': canonical + '#person', url: canonical,
      name: page.profileMetadata.name, jobTitle: page.profileMetadata.role,
      description, ...(portrait ? { image: portrait } : {}), worksFor: { '@id': organization['@id'] },
    });
  }
  page.head.push({ tag: 'script', attrs: { id: 'nafsi-site-schema', type: 'application/ld+json' }, html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c') });
  return page;
}
