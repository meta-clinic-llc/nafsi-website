import news from '../../../content/site/home-news-cards.json';
import HomeCarousel from '../HomeCarousel.jsx';
import NewsCard from '../NewsCard.jsx';
import { nativeCard } from '../../../lib/native-content.mjs';
import { text } from './HomeShared.jsx';

export default function HomeNews({ locale, ar, copy, section, businessCopy, featured, articles, articleHref, directoryHref, directoryLabel }) {
  return <section className="nf-home-news"><div className="nf-container"><h2>{text(section['d3c9751'])}</h2><p>{text(section['8773041'])}</p><HomeCarousel kind="news" locale={locale} label={text(section['d3c9751'])}>{news[locale].map((card, index) => <NewsCard key={card.href + ':' + index} card={nativeCard(card)} locale={locale} />)}</HomeCarousel></div></section>;
}
