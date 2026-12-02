/** Accept only a published store record, never a draft. Unsupported optional data stays absent. */
export function toPublishedArticle(published) {
  if (!published || published.type !== 'article' || !['en', 'ar'].includes(published.locale) ||
      typeof published.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(published.slug) ||
      !Number.isSafeInteger(published.revision) || published.revision < 1 ||
      typeof published.publishedAt !== 'string' || !Number.isFinite(Date.parse(published.publishedAt)) ||
      !published.content || typeof published.content !== 'object' || Array.isArray(published.content) ||
      !Array.isArray(published.content.blocks)) throw new Error('Expected published article record');
  // Shape is intentionally copied, not HTML; the component validates block data and URLs.
  return {
    locale: published.locale,
    title: published.content.title,
    hero: published.content.hero ? { ...published.content.hero } : undefined,
    author: published.content.metadata?.author,
    // Free-text reviewer metadata is not proof of the authorized reviewer.
    description: published.content.metadata?.seoDescription,
    blocks: published.content.blocks.map(block => ({ ...block })),
    recommended: [],
  };
}
