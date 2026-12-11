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
import { appDownloadUrl } from '../../lib/app-download.mjs';
import { profileRating } from '../../lib/native-profile.mjs';
import care from '../../content/site/home-care-copy.json';
import therapists from '../../content/site/home-therapists.json';
import business from '../../content/site/home-business.json';
import sections from '../../content/site/home-section-copy.json';
import news from '../../content/site/home-news-cards.json';
import articlesEn from '../../content/home-article-live-en.json';
import articlesAr from '../../content/home-article-live-ar.json';

const logos = ['Vector-31.png', 'Vector-32.png', 'Vector-33.png', '1200px-Lockton_Companies_logo.svg-600x284-1.png', 'da68cd70f3cc02959afaddfcd679f1acfb42cab3.png'];
const text = value => typeof value === 'string' ? value.trim() : Array.isArray(value) ? value.map(text).join(' ') : value?.text?.trim() || text(value?.parts || []);
function Logos() {
  return <div className="nf-partner-logos" aria-hidden="true">
    <div className="nf-partner-track">
      {[0, 1].map(group => <div key={group}>{logos.map(src => (
        <Image key={src} src={'/wp-content/uploads/2026/08/' + src} width={240} height={60} alt="" sizes="160px" />
      ))}</div>)}
    </div>
  </div>;
}
function Benefits({ locale, business = false }) { const labels = locale === 'ar' ? ['السرية', 'تتبع الحالة المزاجية', 'الحجز الفوري', 'تقييم مجاني'] : business ? ['Confidential', 'Mood Tracking', 'Instant Booking', 'Free Assessment'] : ['Confidential', 'Mood tracking', 'Instant booking', 'Free assessment']; return <ul className="nf-benefits">{labels.map((label, index) => <li key={label}><BenefitIcon index={index} /><span>{label}</span></li>)}</ul>; }

export default async function Home({ page }) {
  const locale = page.locale;
  const ar = locale === 'ar';
  const copy = { ...care[locale], heading: text(care[locale].heading).replace('24/7 ', '').replace(' على مدار الساعة', '') };
  const section = sections[locale];
  const businessCopy = business[locale].widgets;
  const { catalog } = await getNativeDirectory(locale);
  const featured = therapists[locale].map(saved => catalog.data.find(row => row.id === saved.id)).filter(Boolean);
  const articles = ar ? articlesAr : articlesEn;
  const articleHref = ar ? '/ar/المدونات/' : '/articles/';
  const directoryHref = ar ? '/ar/المعالجون/' : '/therapists/';
  const directoryLabel = ar ? 'عرض جميع المعالجين' : 'View All Therapists';
  return <div className="nf-home"><Shell locale={locale} alternate={ar ? '/' : '/ar/'} hero><main id="main"><Hero locale={locale} />
    <div className="nf-home-flow"><div className="nf-mobile-counters"><HeroCounters locale={locale} animate /></div>
    <section id="about" className="nf-home-care nf-container"><div className="nf-care-panel"><CareVisual locale={locale}><Image className="nf-care-image" src="/wp-content/uploads/2026/08/freepik__background__16264-1-4-838x1024.png" alt={text(copy.heading)} width={838} height={1024} sizes="(max-width:767px) calc(100vw - 56px), 460px" /></CareVisual><div className="nf-care-copy"><h2>{text(copy.heading)}</h2><p className="nf-care-tagline">{text(copy.tagline)}</p><Benefits locale={locale} /><div className="nf-care-description">{copy.desktop.map((paragraph, index) => <p key={index}>{text(paragraph)}</p>)}</div><p>{text(copy.trusted)}</p><Logos /><a className="nf-button nf-desktop-download" href="#download">{ar ? 'احجز الآن' : 'Book Now'} <Icon name="arrow" /></a><a className="nf-button nf-mobile-download" href={appDownloadUrl}>{ar ? 'احجز الآن' : 'Book Now'} <Icon name="arrow" /></a></div></div></section>
    <section className="nf-home-therapists nf-container" id="Therapists"><div className="nf-section-intro"><h2>{ar ? 'أخصائيون نفسيون يمكنك الاعتماد عليهم' : 'Professionals you can count on'}</h2><div><p>{ar ? 'تعرّف على فريقنا من الأخصائيين النفسيين الخبراء، الذين يضعون خطط علاج مخصّصة تناسب احتياجاتك الفريدة.' : 'Meet our expert mental health team, creating personalized treatment plans for your unique needs.'}</p><a className="nf-read nf-therapists-desktop-link" href={directoryHref}>{directoryLabel}</a></div></div><HomeCarousel kind="therapists" locale={locale} label={ar ? 'المعالجون' : 'Therapists'}>{featured.map(row => { const name = ar ? row.name_ar || row.name : row.name; const score = profileRating(row); return <a className="nf-therapist-card" key={row.id} href={row.profileHref}>{score.average !== null && <span className="nf-card-rating">★ {score.average.toFixed(1)}/5</span>}<div className="nf-card-copy"><h3>{name}</h3><p>{(ar ? row.title_ar || row.title : row.title).replace(/Psycologist/g, 'Psychologist')}</p><div className="nf-card-meta"><span><Icon name="work" />{row.yearsOfExperience} {ar ? 'سنة' : 'yrs'}</span><span><Icon name="language" />{row.languages?.join(', ')}</span></div></div>{row.nativeImage && <Image className="nf-card-image" src={row.nativeImage} alt={name} width={500} height={500} sizes="(max-width:575px) 196px, 245px" />}<span className="nf-card-button">{ar ? 'قراءة المزيد' : 'Learn More'}</span></a>; })}</HomeCarousel><a className="nf-read nf-therapists-mobile-link" href={directoryHref}>{directoryLabel}</a></section>
    <HowItWorks locale={locale} />
    <section id="download" className="nf-home-reviews nf-container"><div className="nf-download-card"><h2>{ar ? 'حمّل تطبيق نفسي' : 'Download Nafsi Health'}</h2><Image src="/wp-content/uploads/2026/08/QR-Code-3-1024x1024.png" width={1024} height={1024} sizes="280px" alt={ar ? 'رمز تحميل تطبيق نفسي' : 'Download Nafsi app QR code'} /></div></section>
    <section className="nf-home-business nf-container"><BusinessArtwork locale={locale} heading={text(businessCopy['93beeba'])} /><div><h2>{text(businessCopy['93beeba'])}</h2><Benefits locale={locale} business /><Image src="/wp-content/uploads/2026/08/Vector-19.svg" alt="Nafsi for Business" width={240} height={60} /><p>{text(businessCopy['c75313b'])}</p><p>{text(businessCopy['4a2ff2e'])}</p><Logos /><a className="nf-button" href="https://business.nafsihealth.com/">{text(businessCopy['d3eae72'])} <Icon name="arrow" /></a></div></section>
    <section className="nf-home-news"><div className="nf-container"><h2>{text(section['d3c9751'])}</h2><p>{text(section['8773041'])}</p><HomeCarousel kind="news" locale={locale} label={text(section['d3c9751'])}>{news[locale].map((card, index) => <NewsCard key={card.href + ':' + index} card={nativeCard(card)} locale={locale} />)}</HomeCarousel></div></section>
    <section className="nf-home-articles nf-container"><div className="nf-section-intro"><div><h2>{text(section['1c67dbd'])}</h2><p>{text(section['4013c0e'])}</p></div><a className="nf-button" href={articleHref}>{text(section['e1023cd'])} <Icon name="arrow" /></a></div>{['desktop', 'mobile'].map(device => <div className={'nf-content-' + device} key={device}><HomeCarousel kind="articles" locale={locale} label={text(section['1c67dbd'])}>{articles[device].map((card, index) => <ArticleCard key={card.href + ':' + index} card={nativeCard(card)} locale={locale} />)}</HomeCarousel></div>)}</section>
    <div id="faq"><Faq locale={locale} /></div></div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': nativePageSchema(page) }).replaceAll('<', '\\u003c') }} />
  </main></Shell></div>;
}
