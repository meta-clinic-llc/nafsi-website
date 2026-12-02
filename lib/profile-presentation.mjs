// Narrow, non-claim-bearing metadata for profiles rendered from archived pages.
// Does not modify canonical URLs, hreflang, images, clinical copy or rating data.
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

export function rewriteProfilePresentation(document, profile, locale) {
  const data = profile?.[locale];
  if (!data || typeof data.name !== 'string' || !data.name.trim()) return document;
  const name = data.name.trim();
  const role = typeof data.role === 'string' ? data.role.trim() : '';
  const title = locale === 'ar'
    ? [name, role, 'نفسي هيلث'].filter(Boolean).join(' | ')
    : [name, role, 'Nafsi Health'].filter(Boolean).join(' | ');
  const description = locale === 'ar'
    ? `تعرّف على الملف التعريفي لـ${name} على نفسي هيلث.`
    : `View ${name}'s profile on Nafsi Health.`;

  document = document.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
    head = head.replace(/<!--nafsi-profile-meta-->[\s\S]*?<!--\/nafsi-profile-meta-->/g, '');
    head = head.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '');
    head = head.replace(/<meta\b[^>]*>/gi, tag =>
      /\b(?:name|property)\s*=\s*(["'])(?:description|og:title|og:description|twitter:title|twitter:description)\1/i.test(tag) ? '' : tag);
    const t = escapeHtml(title), d = escapeHtml(description);
    return head.replace(/<\/head>/i, `<!--nafsi-profile-meta--><title>${t}</title>\n<meta name="description" content="${d}">\n<meta property="og:title" content="${t}">\n<meta property="og:description" content="${d}">\n<meta name="twitter:title" content="${t}">\n<meta name="twitter:description" content="${d}"><!--/nafsi-profile-meta--></head>`);
  });

  if (locale === 'ar') {
    // Preserve all experience values; only localize their unit.
    document = document.replace(/(\d+)\s+yrs(?=\s*<\/p>)/gi, '$1 سنة')
      .replaceAll('${t.yearsOfExperience||0} yrs', '${t.yearsOfExperience||0} سنة');
  }
  return document;
}
