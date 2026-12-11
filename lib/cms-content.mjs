import { siteOrigin } from './therapist-urls.mjs';

let instance;
export async function getCms() {
  if (!instance) instance = (async () => {
    const [{ getPayload }, { default: config }] = await Promise.all([import('payload'), import('../payload.config.mjs')]);
    return getPayload({ config });
  })().catch(error => { instance = null; throw error; });
  return instance;
}

export async function publishedCmsPage(path) {
  if (process.env.NAFSI_CMS_ENABLED !== 'true') return null;
  const cms = await getCms();
  const result = await cms.find({ collection: 'pages', overrideAccess: false, depth: 0, limit: 1, draft: false, where: { and: [{ route: { equals: decodeURIComponent(path) } }, { _status: { equals: 'published' } }] } });
  return result.docs[0] || null;
}

export async function publishedCmsRoutes() {
  if (process.env.NAFSI_CMS_ENABLED !== 'true') return [];
  const cms = await getCms();
  const result = await cms.find({ collection: 'pages', overrideAccess: false, depth: 0, pagination: false, draft: false, select: { route: true, locale: true }, where: { _status: { equals: 'published' } } });
  return result.docs;
}

export function withCmsContent(page, document) {
  if (!document) return page;
  const canonical = new URL(document.route, siteOrigin).href;
  const result = page || { route: document.route, locale: document.locale, facts: { path: document.route }, head: [], data: {} };
  return { ...result, cms: document, head: [
    ...result.head.filter(item => item.tag !== 'title' && !(item.tag === 'meta' && ['description', 'og:description', 'og:title', 'twitter:title', 'twitter:description'].includes(item.attrs?.name || item.attrs?.property)) && !(item.tag === 'link' && item.attrs?.rel === 'canonical')),
    { tag: 'title', html: document.title },
    { tag: 'meta', attrs: { name: 'description', content: document.description } },
    { tag: 'meta', attrs: { property: 'og:title', content: document.title } },
    { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
    ...(!page ? [{ tag: 'link', attrs: { rel: 'alternate', hreflang: document.locale, href: canonical } }, ...(document.locale === 'en' ? [{ tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: canonical } }] : [])] : []),
  ] };
}
