import { canonicalSiteHref } from '../../lib/therapist-urls.mjs';

export function canonicalLinks(source) {
  return source.replace(/href=\{("(?:[^"\\]|\\.)*")\}/g, (attribute, literal) => {
    const href = JSON.parse(literal);
    const updated = canonicalSiteHref(href);
    if (updated === href) return attribute;
    const id = new URL(href, 'https://nafsihealth.com').searchParams.get('id');
    return `href={${JSON.stringify(updated)}}${id ? ` data-nafsi-profile-id={${JSON.stringify(id)}}` : ''}`;
  });
}
