export default function EditorialCredits({ document, locale }) {
  if (!document) return null;
  const ar = locale === 'ar';
  return <aside className="nf-editorial-credits">
    {document.authorName && <p>{ar ? 'الكاتب: ' : 'Author: '}{document.authorName}</p>}
    {document.reviewerName && <p>{ar ? 'المراجعة: ' : 'Reviewed by: '}{document.reviewerName}{document.reviewedAt && <> · <time dateTime={document.reviewedAt}>{new Date(document.reviewedAt).toISOString().slice(0, 10)}</time></>}</p>}
    {document.sources?.length > 0 && <section><h2>{ar ? 'المصادر' : 'Sources'}</h2><ul>{document.sources.map((source, index) => <li key={source.id || index}><a href={source.url} rel="noopener noreferrer" target="_blank">{source.label}</a></li>)}</ul></section>}
  </aside>;
}
