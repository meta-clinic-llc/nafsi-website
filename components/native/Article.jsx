import Image from 'next/image';
import { articleImageSources, mediaSrc } from '../../lib/native-media.mjs';
import Shell from './Shell.jsx';
import Share from './Share.jsx';
import RichText from './RichText.jsx';
import HomeCarousel from './HomeCarousel.jsx';
import ArticleCard from './ArticleCard.jsx';
import { nativeArticle, nativePageSchema } from '../../lib/native-content.mjs';
import headings from '../../content/shared/article-section-headings.json';
import back from '../../content/shared/article-back-link.json';
import newsHeading from '../../content/shared/news-spotlight.json';
import NewsCard from './NewsCard.jsx';
import EditorialCredits from './EditorialCredits.jsx';
import ArrowSwapLink from './ArrowSwapLink.jsx';

// The live recommendation card template prints this fixed label on every card, in English and Arabic alike.
const recommendedReadingTime = '4 mins read';

export default function Article({ page }) {
  const article = nativeArticle(page);
  const sources = articleImageSources(page.data);
  // Full stories use the wide article template. Short media mentions are inset.
  const feature = article.isNews && article.blocks.some(block => block.tag);
  const layout = !article.isNews ? '' : feature ? ' nf-news-article nf-news-feature' : ' nf-news-article';
  const locale = page.locale;
  const ar = locale === 'ar';
  const cards = article.isNews ? article.newsCards : article.recommendations;
  const label = article.isNews ? newsHeading[locale].heading : headings[locale].recommended;
  return <Shell locale={locale} alternate={page.facts.langHref}><main id="main" className={'nf-article-page' + layout}>
    <article className="nf-article nf-container"><div className="nf-article-toolbar">{!article.isNews && <a className="nf-article-back" href={back[locale].href}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.75 15.75L3 12L6.75 8.25M3 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{back[locale].text}</span></a>}<Share locale={locale} /></div>
      <picture>
        {sources.map(source => <source key={source.type} {...source} />)}
        <Image className="nf-article-hero" src={mediaSrc(article.image.src)} width={article.image.width} height={article.image.height} alt={article.image.alt || article.title} sizes={article.isNews && !feature ? '(max-width:767px) 80vw, 992px' : '(max-width:767px) calc(100vw - 32px), calc(100vw - 128px)'} loading="eager" fetchPriority="high" />
      </picture>
      <h1>{article.title}</h1><div className="nf-rich-text"><RichText blocks={article.blocks} /><EditorialCredits document={page.cms} locale={locale} /></div>
    </article>
    {article.isNews ? <section className="nf-home-news">
      <div className="nf-container">
        <h2>{label}</h2><p>{newsHeading[locale].description}</p>
        <HomeCarousel kind="news" locale={locale} label={label} dir="ltr">
          {cards.map((card, index) => <NewsCard key={card.href + ':' + index} card={card} locale={locale} sources={articleImageSources(page.data.cards[index])} />)}
        </HomeCarousel>
      </div>
    </section> : <section className="nf-recommendations nf-container"><div className="nf-recommendations-panel">
      <p className="nf-eyebrow"><svg width="21" height="21" viewBox="0 0 21 21" fill="none" aria-hidden="true"><path d="M9.18031 0.653159C9.50247 -0.217459 10.7339 -0.21746 11.056 0.653158L13.1997 6.44632C13.301 6.72004 13.5168 6.93585 13.7905 7.03714L19.5837 9.1808C20.4543 9.50296 20.4543 10.7343 19.5837 11.0565L13.7905 13.2002C13.5168 13.3015 13.301 13.5173 13.1997 13.791L11.056 19.5841C10.7339 20.4548 9.50247 20.4548 9.18031 19.5841L7.03665 13.791C6.93536 13.5173 6.71955 13.3015 6.44583 13.2002L0.652671 11.0565C-0.217947 10.7343 -0.217948 9.50296 0.65267 9.1808L6.44583 7.03714C6.71955 6.93585 6.93536 6.72004 7.03665 6.44632L9.18031 0.653159Z" fill="#25A6AA" /></svg><span>{ar ? 'في أي مكان وزمان مع (Nafsi Health)' : 'Anywhere, Anytime with Nafsi Health'}</span></p><h2>{label}</h2>
      {['desktop', 'mobile'].map(device => {
        const selection = device === 'mobile' ? article.mobileRecommendations : cards;
        return <div key={device} className={'nf-content-' + device}>
          <HomeCarousel kind="recommended" locale={locale} label={label}>
            {selection.map((card, index) => <ArticleCard key={card.href + ':' + index} card={{ ...card, readingTime: card.readingTime || recommendedReadingTime }} locale={locale} />)}
          </HomeCarousel>
        </div>;
      })}
      <ArrowSwapLink href={back[locale].href} rtl={ar}>{headings[locale].more}</ArrowSwapLink>
    </div></section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': nativePageSchema(page) }).replaceAll('<', '\\u003c') }} />
  </main></Shell>;
}
