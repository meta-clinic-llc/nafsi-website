import { cache } from 'react';
import { loadPage, resolve } from './pages.mjs';
import { canonicalSiteHref } from './therapist-urls.mjs';
import recommendations from '../content/site/recommendations.json' with { type: 'json' };
import legal from '../content/site/legal.json' with { type: 'json' };
import seo from '../content/shared/page-seo.json' with { type: 'json' };
import { reviewedBlocks, reviewedText } from './editorial-policy.mjs';
import { publishedCmsPage, withCmsContent } from './cms-content.mjs';
import { lexicalToBlocks } from '../cms/rich-text.mjs';

export const getNativePage = cache(async path => {
  const found = resolve(path, new URLSearchParams());
  const page = found.status === 200 && found.key ? await loadPage(found.key) : null;
  return withCmsContent(page, await publishedCmsPage(path));
});

const clean = value => reviewedText(String(value || '')).replace(/\s+/g, ' ').trim();

export function semanticBlocks(blocks) {
  return blocks.map(node => {
    if (Object.hasOwn(node, 'text')) return { text: node.text };
    const blockText = nodes => nodes.map(child => child.text ?? blockText(child.children || [])).join('');
    const standaloneHeading = node.tag === 'p' && node.children?.some(child => child.tag === 'strong') && node.children.every(child => child.tag === 'strong' || typeof child.text === 'string' && !child.text.trim()) && clean(blockText(node.children)).length <= 120;
    const tag = node.tag === 'h3' || standaloneHeading ? 'h2' : node.tag;
    const attrs = Object.fromEntries(Object.entries(node.attrs || {}).filter(([key]) => ['href', 'title', 'src', 'alt', 'width', 'height', 'start'].includes(key)).map(([key, value]) => [key, key === 'href' ? canonicalSiteHref(value) : value]));
    // A bold-only paragraph is promoted to a heading for document structure, but the original page
    // shows it as an ordinary bold paragraph: mark it so the stylesheet can keep that appearance.
    if (standaloneHeading) attrs['data-paragraph-heading'] = 'true';
    return { tag, attrs, children: semanticBlocks(node.children || []) };
  });
}
export function nativeCard(card) {
  const image = card.image || card.cover?.image;
  const rawLogo = card.logo?.image || card.publisherLogo?.picture?.image;
  const logo = rawLogo?.attrs || rawLogo;
  const readingTime = card.readingTime || (/^(?:\d+\s*mins? read|\d+\s*دقائق)/.test(clean(card.textEditorText)) ? card.textEditorText : '');
  return { title: clean(card.postTitleText || card.title), href: canonicalSiteHref(card.buttonHref || card.href), image: { src: card.imageSrc || image?.src, width: Number(card.imageWidth || image?.width || 1024), height: Number(card.imageHeight || image?.height || 768), alt: card.imageAlt || image?.alt || clean(card.postTitleText || card.title) }, readingTime: clean(readingTime), button: card.button || '', excerpt: clean(card.excerpt || (!readingTime && card.textEditorText)), date: clean(card.textEditorText2 || card.date), logo: logo?.src ? { src: logo.src, width: Number(logo.width), height: Number(logo.height), alt: logo.alt || '' } : null };
}
export function nativeArticle(page) {
  const news = page.data.newsContent;
  const image = news?.image?.attrs;
  return {
    locale: page.locale, title: page.cms?.heading || seo[decodeURIComponent(page.route)]?.h1 || news?.title || page.data.postTitleText,
    image: image ? { src: image.src, width: Number(image.width), height: Number(image.height), alt: image.alt } : { src: page.data.imageSrc, width: Number(page.data.imageWidth), height: Number(page.data.imageHeight), alt: page.data.imageAlt },
    blocks: semanticBlocks(reviewedBlocks(page.cms ? lexicalToBlocks(page.cms.body) : news?.bodyBlocks || page.data.bodyBlocks || [])),
    recommendations: (page.data.recommendationIds || []).map(id => nativeCard(recommendations[id])),
    mobileRecommendations: (page.data.mobileRecommendationIds || page.data.recommendationIds || []).map(id => nativeCard(recommendations[id])),
    newsCards: (page.data.cards || []).map(nativeCard),
    isNews: Boolean(news),
  };
}
export function nativeLegal(page) {
  if (page.cms) return { heading: page.cms.heading, blocks: lexicalToBlocks(page.cms.body) };
  const [heading, ...body] = legal[page.content];
  const text = nodes => nodes.map(node => node.text || text(node.children || [])).join('');
  return { heading: seo[page.route]?.h1 || clean(text(heading.blocks)), blocks: semanticBlocks(body.flatMap(widget => widget.blocks)) };
}
export function nativePageSchema(page) {
  if (page.cms) {
    const document = page.cms;
    const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical').attrs.href;
    return [{ '@type': ['article', 'profile', 'service'].includes(document.kind) ? 'MedicalWebPage' : 'WebPage', '@id': canonical, url: canonical, name: document.title, description: document.description, inLanguage: page.locale, ...(document.authorName ? { author: { '@type': 'Person', name: document.authorName } } : {}), reviewedBy: { '@type': 'Person', name: document.reviewerName }, lastReviewed: document.reviewedAt, citation: (document.sources || []).map(source => source.url) }];
  }
  return page.head.filter(item => item.tag === 'script' && item.attrs?.type === 'application/ld+json').flatMap(item => {
    const schema = JSON.parse(item.html);
    return (schema['@graph'] || [schema]).filter(node => ['MedicalWebPage', 'Service'].includes(node['@type'])).map(node => ({ ...node, ...(node.description ? { description: clean(node.description) } : {}) }));
  });
}
