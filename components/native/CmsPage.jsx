import Shell from './Shell.jsx';
import RichText from './RichText.jsx';
import EditorialCredits from './EditorialCredits.jsx';
import { lexicalToBlocks } from '../../cms/rich-text.mjs';
import { siteOrigin } from '../../lib/therapist-urls.mjs';

export default function CmsPage({ page }) {
  const document = page.cms;
  const url = new URL(page.route, siteOrigin).href;
  const clinical = document.kind === 'service' || document.kind === 'article';
  const schema = { '@context': 'https://schema.org', '@type': clinical ? 'MedicalWebPage' : 'WebPage', '@id': url, url, name: document.title, description: document.description, inLanguage: document.locale, publisher: { '@id': siteOrigin + '/#organization' }, ...(document.authorName ? { author: { '@type': 'Person', name: document.authorName } } : {}), ...(document.reviewerName ? { reviewedBy: { '@type': 'Person', name: document.reviewerName }, lastReviewed: document.reviewedAt } : {}) };
  return <Shell locale={page.locale} alternate={page.facts.langHref}><main id="main" className="nf-article-page"><article className="nf-article nf-container"><h1>{document.heading}</h1><div className="nf-rich-text"><RichText blocks={lexicalToBlocks(document.body)} /><EditorialCredits document={document} locale={page.locale} /></div></article></main><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll('<', '\\u003c') }} /></Shell>;
}
