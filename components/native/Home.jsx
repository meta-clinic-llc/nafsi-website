import Image from 'next/image';
import Shell from './Shell.jsx';
import Hero, { HeroCounters } from './Hero.jsx';
import HowItWorks from './HowItWorks.jsx';
import HomeCarousel from './HomeCarousel.jsx';
import ArticleCard from './ArticleCard.jsx';
import NewsCard from './NewsCard.jsx';
import Faq from './Faq.jsx';
import Icon from './Icon.jsx';
import BusinessArtwork from './BusinessArtwork.jsx';
import BenefitIcon from './BenefitIcon.jsx';
import CareVisual from './CareVisual.jsx';
import { nativeCard, nativePageSchema } from '../../lib/native-content.mjs';
import { getNativeDirectory } from '../../lib/native-therapist-data.mjs';
import { therapistHref } from '../../lib/therapist-urls.mjs';
import { appDownloadUrl } from '../../lib/app-download.mjs';
import { profileRating } from '../../lib/native-profile.mjs';
import care from '../../content/site/home-care-copy.json';
import therapists from '../../content/site/home-therapists.json';
import business from '../../content/site/home-business.json';
import sections from '../../content/site/home-section-copy.json';
import news from '../../content/site/home-news-cards.json';
import articlesEn from '../../content/home-article-live-en.json';
import articlesAr from '../../content/home-article-live-ar.json';

import { text } from './home/HomeShared.jsx';
import HomeCare from './home/HomeCare.jsx';
import HomeTherapists from './home/HomeTherapists.jsx';
import HomeDownload from './home/HomeDownload.jsx';
import HomeBusiness from './home/HomeBusiness.jsx';
import HomeNews from './home/HomeNews.jsx';
import HomeArticles from './home/HomeArticles.jsx';

export default async function Home({ page }) {
  const locale = page.locale;
  const ar = locale === 'ar';
  const copy = { ...care[locale], heading: text(care[locale].heading) };
  const section = sections[locale];
  const businessCopy = business[locale].widgets;
  const { catalog } = await getNativeDirectory(locale);
  // When the therapist API is slow or down the live catalog is empty. Fall back to the archived
  // home snapshot (name, title, experience, languages, portrait) so the carousel never disappears;
  // ratings are live-only and are simply omitted in that case.
  const snapshotRow = saved => {
    const portrait = saved.portrait?.attrs?.src || saved.portrait?.src || null;
    const name = text(saved.name), title = text(saved.title);
    return { id: saved.id, name, name_ar: name, title, title_ar: title, yearsOfExperience: parseInt(text(saved.experience), 10) || text(saved.experience), languages: text(saved.languages).split(/[,،]\s*/).filter(Boolean), nativeImage: portrait, profileHref: therapistHref(saved.id, locale) };
  };
  const featured = therapists[locale].map(saved => catalog.data.find(row => row.id === saved.id) || snapshotRow(saved)).filter(Boolean);
  const articles = ar ? articlesAr : articlesEn;
  const articleHref = ar ? '/ar/المدونات/' : '/articles/';
  const directoryHref = ar ? '/ar/المعالجون/' : '/therapists/';
  const directoryLabel = ar ? 'عرض جميع المعالجين' : 'View All Therapists';
  const shared = { locale, ar, copy, section, businessCopy, featured, articles, articleHref, directoryHref, directoryLabel };
  return <div className="nf-home"><Shell locale={locale} alternate={ar ? '/' : '/ar/'} hero><main id="main"><Hero locale={locale} />
    <div className="nf-home-flow"><div className="nf-mobile-counters"><HeroCounters locale={locale} animate /></div>
    <HomeCare {...shared} />
    <HomeTherapists {...shared} />
    <HowItWorks locale={locale} />
    <HomeDownload {...shared} />
    <HomeBusiness {...shared} />
    <HomeNews {...shared} />
    <HomeArticles {...shared} />
    <div id="faq"><Faq locale={locale} /></div></div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': nativePageSchema(page) }).replaceAll('<', '\\u003c') }} />
  </main></Shell></div>;
}
