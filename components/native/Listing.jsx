import Shell from './Shell.jsx';
import ArticleCard from './ArticleCard.jsx';
import listings from '../../content/native/listings.json';
import intro from '../../content/shared/article-listing-intro.json';

export default function Listing({ page }) {
  const path = decodeURIComponent(page.route);
  const listing = listings[path];
  const archive = !['/articles/', '/ar/المدونات/'].includes(path);
  const current = path.includes('/page/2/') ? 2 : 1;
  return <Shell locale={page.locale} alternate={page.facts.langHref}><main id="main" className={archive ? 'nf-archive' : 'nf-listing nf-container'}>
    <header>
      <h1 className={archive ? undefined : 'nf-sr-only'}>{listing.title}</h1>
      {!archive && <><h2>{intro[page.locale].heading}</h2><p>{intro[page.locale].description}</p></>}
    </header>
    {['desktop', 'mobile'].map(device => <div key={device} className={'nf-content-' + device}>
      <div className="nf-article-grid">{listing[device].cards.map((card, index) => <ArticleCard key={card.href + ':' + index} card={card} locale={page.locale} archive={archive} />)}</div>
      {listing[device].pagination.length > 0 && <nav className="nf-pagination" aria-label={page.locale === 'ar' ? 'صفحات المقالات' : 'Article pages'}><span aria-current="page">{current}</span>{listing[device].pagination.map(link => <a key={link.text} href={link.href}>{link.text}</a>)}</nav>}
    </div>)}
  </main></Shell>;
}
