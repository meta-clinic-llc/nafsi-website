import { createElement } from 'react';
import { homeHeadlines } from '../../content/home-headline.mjs';
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };

// IDs and classes continue to be used by the existing reveal animation.
export default function HomeHeroHeadline({ locale, mobile = false, primary = false }) {
  const copy = homeHeadlines[locale]?.[mobile ? 'mobile' : 'desktop'];
  if (!copy) throw new Error(`Unsupported home headline locale: ${locale}`);
  const headline = approvedPageSeo[locale === 'ar' ? '/ar/' : '/'].h1;
  return createElement(primary ? 'h1' : 'h2', { className: copy.className, id: copy.id }, headline);
}
