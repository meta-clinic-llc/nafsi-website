import baseline from './article-section-headings-baseline.json' with { type: 'json' };
const localeFor = name => name === 'SinglePost1802' ? 'en' : name === 'SinglePost2384' ? 'ar' : null;

function transform(source, name, restore) {
  const locale = localeFor(name);
  if (!locale) return source;
  for (const [field, original] of Object.entries(baseline[locale])) {
    const indent = original.match(/^\s*/)[0];
    const marker = `${indent}<ArticleSectionHeading locale={"${locale}"} field={"${field}"} />`;
    const before = restore ? marker : original;
    if (source.split(before).length !== 2) throw new Error(`Unexpected ${name} article heading ${field}`);
    source = source.replace(before, restore ? original : marker);
  }
  return source;
}
export const migrateArticleSectionHeadings = (source, name) => transform(source, name, false);
export const restoreArticleSectionHeadings = (source, name) => transform(source, name, true);
