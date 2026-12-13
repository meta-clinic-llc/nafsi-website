import HomeCarousel from '../HomeCarousel.jsx';
import ArticleCard from '../ArticleCard.jsx';
import ArrowSwapLink from '../ArrowSwapLink.jsx';
import { nativeCard } from '../../../lib/native-content.mjs';
import { text } from './HomeShared.jsx';

export default function HomeArticles({ locale, ar, section, articles, articleHref }) {
  return <section className="nf-home-articles nf-container">
    <div className="nf-articles-head">
      <div className="nf-articles-title"><h2>{text(section['1c67dbd'])}</h2><p>{text(section['4013c0e'])}</p></div>
      <div className="nf-articles-more"><ArrowSwapLink href={articleHref} rtl={ar}>{text(section['e1023cd'])}</ArrowSwapLink></div>
    </div>
    {['desktop', 'mobile'].map(device => <div className={'nf-articles-body nf-content-' + device} key={device}>
      <HomeCarousel kind="articles" locale={locale} label={text(section['1c67dbd'])}>{articles[device].map((card, index) => <ArticleCard key={card.href + ':' + index} card={nativeCard(card)} locale={locale} plainTitle />)}</HomeCarousel>
    </div>)}
  </section>;
}
