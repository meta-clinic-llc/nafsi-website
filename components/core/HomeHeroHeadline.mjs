import { createElement } from 'react';
import { homeHeadlines } from '../../content/home-headline.mjs';

// IDs and classes continue to be used by the existing reveal animation.
export default function HomeHeroHeadline({ locale, mobile = false }) {
  const copy = homeHeadlines[locale]?.[mobile ? 'mobile' : 'desktop'];
  if (!copy) throw new Error(`Unsupported home headline locale: ${locale}`);
  return createElement('h2', { className: copy.className, id: copy.id }, copy.text);
}
