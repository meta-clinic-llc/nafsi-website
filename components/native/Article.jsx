import Image from 'next/image';
import Shell from './Shell.jsx';
import Share from './Share.jsx';
import RichText from './RichText.jsx';
import Carousel from './Carousel.jsx';
import HomeCarousel from './HomeCarousel.jsx';
import ArticleCard from './ArticleCard.jsx';
import { nativeArticle, nativePageSchema } from '../../lib/native-content.mjs';
import headings from '../../content/shared/article-section-headings.json';
import back from '../../content/shared/article-back-link.json';
import newsHeading from '../../content/shared/news-spotlight.json';
import NewsCard from './NewsCard.jsx';
import EditorialCredits from './EditorialCredits.jsx';

export default function Article({ page }) {
  const article = nativeArticle(page);
  const locale = page.locale;
  const ar = locale === 'ar';
  const cards = article.isNews ? article.newsCards : article.recommendations;
  const label = article.isNews ? newsHeading[locale].heading : headings[locale].recommended;
  return <Shell locale={locale} alternate={page.facts.langHref}><main id="main" className={'nf-article-page' + (article.isNews ? ' nf-news-article' : '')}>
    <article className="nf-article nf-container"><div className="nf-article-toolbar"><a href={back[locale].href}><span aria-hidden="true">←</span>{back[locale].text}</a><Share locale={locale} /></div>
      <Image className="nf-article-hero" src={article.image.src} width={article.image.width} height={article.image.height} alt={article.image.alt || article.title} sizes={article.isNews ? '(max-width:767px) 80vw, 992px' : '(max-width:767px) calc(100vw - 32px), calc(100vw - 128px)'} priority />
      <h1>{article.title}</h1><div className="nf-rich-text"><RichText blocks={article.blocks} /><EditorialCredits document={page.cms} locale={locale} />{!article.isNews && <p><a href={ar ? '/ar/المعالجون/' : '/therapists/'}>{ar ? 'تصفّح ملفات المعالجين على منصة نفسي' : 'Explore therapist profiles on Nafsi Health'}</a></p>}</div>
    </article>
    {article.isNews ? <section className="nf-home-news">
      <div className="nf-container">
        <h2>{label}</h2><p>{newsHeading[locale].description}</p>
        <HomeCarousel kind="news" locale={locale} label={label}>
          {cards.map((card, index) => <NewsCard key={card.href + ':' + index} card={card} locale={locale} />)}
        </HomeCarousel>
      </div>
    </section> : <section className="nf-recommendations nf-container">
      <p className="nf-eyebrow">✦ {ar ? 'في أي مكان، وفي أي وقت مع نفسي هيلث' : 'Anywhere, Anytime with Nafsi Health'}</p><h2>{label}</h2>
      {['desktop', 'mobile'].map(device => {
        const selection = device === 'mobile' ? article.mobileRecommendations : cards;
        return <div key={device} className={'nf-content-' + device}>
          <Carousel locale={locale} label={label} count={selection.length}>
            {selection.map((card, index) => <ArticleCard key={card.href + ':' + index} card={card} locale={locale} />)}
          </Carousel>
        </div>;
      })}
      <a className="nf-button" href={back[locale].href}>{headings[locale].more} →</a>
    </section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': nativePageSchema(page) }).replaceAll('<', '\\u003c') }} />
  </main></Shell>;
}
