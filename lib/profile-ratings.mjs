// Clear values from captured WordPress profiles before a live lookup. The
// profile template reuses these fragments for both languages.
export function prepareProfileRatings(page) {
  if (!['WpPage1437', 'WpPage2449'].includes(page.template)) return page;
  const next = structuredClone(page);
  next.head = next.head.filter(item => !(item.tag === 'meta' && /291/.test(item.attrs?.content || '') && /description/i.test(item.attrs?.name || item.attrs?.property || '')));
  if (!next.data) return next;
  next.data.iconBoxText = '';
  if (page.template === 'WpPage1437') next.data.iconBoxText2 = '';
  else next.data.iconBoxText4 = '';
  // Structured profile biographies keep the same Elementor nodes but no longer
  // have an HTML string to sanitize. Remove cached counts and stars before the
  // live API fills them, including when the API is unavailable.
  if (Array.isArray(next.data.biographySections)) {
    function clearCachedRating(node, inImageBox = false) {
      if (!node) return;
      const id = node.attributes?.['data-id'];
      const imageBox = inImageBox || id === 'abfb163';
      if (id === '6724cd2' || (imageBox && node.tag === 'figure')) node.children = [];
      if (typeof node.text === 'string') node.text = node.text.replaceAll('Based on 291 reviews', '').replaceAll('بناءً على 291 تقييمًا', '');
      for (const child of node.children ?? []) clearCachedRating(child, imageBox);
    }
    for (const section of next.data.biographySections) clearCachedRating(section.node);
  }
  if (typeof next.data.html_e92afb6 === 'string') {
    next.data.html_e92afb6 = next.data.html_e92afb6
      .replace(/(<div\b[^>]*data-id=["']6724cd2["'][^>]*>)[\s\S]*?(<\/div>)/gi, '$1$2')
      .replace(/(<div\b[^>]*data-id=["']abfb163["'][^>]*>[\s\S]*?<figure\b[^>]*>)[\s\S]*?(<\/figure>)/gi, '$1$2')
      .replaceAll('Based on 291 reviews', '')
      .replaceAll('بناءً على 291 تقييمًا', '');
  }
  return next;
}
