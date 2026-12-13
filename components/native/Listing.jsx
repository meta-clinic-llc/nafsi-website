import Shell from './Shell.jsx';
import ArticleCard from './ArticleCard.jsx';
import listings from '../../content/native/listings.json';
import intro from '../../content/shared/article-listing-intro.json';

// Category and author names that have their own archive page, per locale, so archive cards can link to them.
function archiveLinks(locale) {
  const links = { categories: {}, authors: {} };
  for (const [route, listing] of Object.entries(listings)) {
    if (route.includes('/page/') || route.startsWith('/ar/') !== (locale === 'ar')) continue;
    if (route.includes('/category/')) links.categories[listing.title] = route;
    if (route.includes('/author/')) links.authors[listing.title.split(': ').pop()] = route;
  }
  return links;
}

function Pagination({ links, current, locale }) {
  const step = link => /^\d+$/.test(link.text) ? null : (/Previous|السابق/.test(link.text) ? 'prev' : 'next');
  const prev = links.find(link => step(link) === 'prev');
  const next = links.find(link => step(link) === 'next');
  const pages = [...links.filter(link => !step(link)).map(link => ({ number: Number(link.text), href: link.href })), { number: current }].sort((a, b) => a.number - b.number);
  return <nav className="nf-pagination" aria-label={locale === 'ar' ? 'صفحات المقالات' : 'Article pages'}>
    {prev && <a className="nf-page-prev" href={prev.href}>{prev.text}</a>}{' '}
    {pages.map(item => <span key={item.number} className="nf-page-slot">{item.href ? <a className="nf-page-number" href={item.href}>{item.number}</a> : <span className="nf-page-number" aria-current="page">{item.number}</span>}{' '}</span>)}
    {next && <a className="nf-page-next" href={next.href}>{next.text}</a>}
  </nav>;
}

export default function Listing({ page }) {
  const path = decodeURIComponent(page.route);
  const listing = listings[path];
  const archive = !['/articles/', '/ar/المدونات/'].includes(path);
  const author = archive && path.includes('/author/');
  const current = path.includes('/page/2/') ? 2 : 1;
  const links = archive ? archiveLinks(page.locale) : undefined;
  return <Shell locale={page.locale} alternate={page.facts.langHref}><main id="main" className={archive ? 'nf-archive' + (author ? ' nf-archive-author' : '') : 'nf-listing nf-container'}>
    <header>
      <h1 className={archive ? undefined : 'nf-sr-only'}>{listing.title}</h1>
      {author && <svg className="nf-archive-avatar" viewBox="0 0 100 100" width="100" height="100" aria-hidden="true"><rect width="100" height="100" fill="#c5c5c5" /><ellipse cx="50" cy="51" rx="21" ry="23" fill="#fff" /><path d="M41 66h18v9c14 1 25 8 27 25H14c2-17 13-24 27-25z" fill="#fff" /></svg>}
      {!archive && <><h2>{intro[page.locale].heading}</h2><p>{intro[page.locale].description}</p></>}
    </header>
    {['desktop', 'mobile'].map(device => <div key={device} className={'nf-content-' + device}>
      <div className="nf-article-grid">{listing[device].cards.map((card, index) => <ArticleCard key={card.href + ':' + index} card={card} locale={page.locale} archive={archive} links={links} />)}</div>
      {listing[device].pagination.length > 0 && <Pagination links={listing[device].pagination} current={current} locale={page.locale} />}
    </div>)}
  </main></Shell>;
}
