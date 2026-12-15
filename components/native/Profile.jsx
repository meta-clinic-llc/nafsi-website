import Image from 'next/image';
import { mediaSrc } from '../../lib/native-media.mjs';
import Shell from './Shell.jsx';
import Faq from './Faq.jsx';
import BookingMock from './BookingMock.jsx';
import ProfileBookingBar from './ProfileBookingBar.jsx';
import ArrowSwapLink from './ArrowSwapLink.jsx';
import appCopy from '../../content/shared/app-booking.json';
import { profileSchema } from '../../lib/native-profile.mjs';

const icons = '/native/profile-icons/';
const PIcon = ({ name, size }) => <img className="nf-picon" src={icons + name + '.svg'} alt="" width={size} height={size} />;

function Reviews({ rating, locale }) {
  const ar = locale === 'ar';
  if (!rating.available) return <p className="nf-reviews-empty">{ar ? 'التقييمات غير متاحة مؤقتاً' : 'Reviews are temporarily unavailable'}</p>;
  if (!rating.count) return <p className="nf-reviews-empty">{ar ? 'لا توجد تقييمات بعد' : 'No reviews yet'}</p>;
  return <div className="nf-reviews"><strong>{rating.count}</strong><div>{rating.average !== null && <span className="nf-rating-stars" role="img" aria-label={ar ? `التقييم ${rating.average.toFixed(1)} من 5` : `Rating ${rating.average.toFixed(1)} out of 5`}><span aria-hidden="true">★★★★★</span><span aria-hidden="true" style={{ clipPath: `inset(0 ${(5 - rating.average) * 20}% 0 0)` }}>★★★★★</span></span>}<p>{ar ? `بناءً على ${rating.count} تقييم` : `Based on ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`}</p></div></div>;
}

function Section({ title, icon, children }) {
  const sectionClass = icon === 'experience' ? 'nf-profile-section nf-work-history' : 'nf-profile-section';
  return <section className={sectionClass}><h2>{icon && <PIcon name={icon} size={15} />}{title}</h2>{children}</section>;
}

export default function Profile({ profile }) {
  const { locale, headings, rating } = profile;
  const copy = appCopy[locale];
  return <Shell locale={locale} alternate={profile.alternate}>
    <main id="main">
      <article className="nf-profile nf-container">
        <div className="nf-profile-biography">
          <Section title={headings.about} icon="about"><p className="nf-profile-about">{profile.about}</p></Section>
          <Section title={headings.education} icon="education">{profile.education.map((entry, index) => <div className="nf-qualification" key={index}>{entry.title && <h3>{entry.title}</h3>}<p>{entry.description}</p></div>)}</Section>
          <Section title={headings.specialties} icon="specialties">{profile.specialtiesInline ? <p>{profile.specialties.join(locale === 'ar' ? '، ' : ', ')}</p> : <ul className="nf-specialties">{profile.specialties.map(item => <li key={item}>{item}</li>)}</ul>}</Section>
          <Section title={headings.experience} icon="experience">{profile.experience.map((entry, index) => <div className="nf-qualification" key={index}>{entry.title && <h3>{entry.title}</h3>}<p>{entry.description}</p></div>)}</Section>
          <Section title={headings.reviews}><Reviews rating={rating} locale={locale} /></Section>
        </div>
        <aside className="nf-profile-card">
          {rating.average !== null && <span className="nf-profile-badge"><img src="/media/uploads/2026/08/Vector-18.svg" alt="" width={17} height={17} /><span>{rating.average.toFixed(1)}</span></span>}
          {profile.image && <Image className="nf-profile-portrait" src={mediaSrc(profile.image)} alt={profile.name} width={500} height={500} sizes="(max-width: 767px) 180px, (max-width: 1024px) 30vw, 350px" priority />}
          <div className="nf-profile-card-copy"><h1>{profile.name}</h1><p className="nf-profile-role">{profile.role}</p><div className="nf-profile-meta"><span><PIcon name="years" size={15} />{profile.experienceLabel}</span><span><PIcon name="languages" size={15} />{profile.languagesLabel}</span></div></div>
          <ProfileBookingBar><a className="nf-whatsapp" href={profile.bookingHref} target="_blank" rel="noopener noreferrer"><PIcon name="whatsapp" size={16} />{locale === 'ar' ? <><span className="nf-wa-desktop">{profile.bookingLabel}</span><span className="nf-wa-mobile">احجز عبر الواتساب</span></> : profile.bookingLabel}</a></ProfileBookingBar>
        </aside>
      </article>
      <section className="nf-booking nf-container" aria-labelledby="nf-booking-title">
        <BookingMock alt={copy.imageAlt} locale={locale} />
        <div className="nf-booking-copy"><h2 id="nf-booking-title">{copy.title}</h2><p>{copy.description}</p><ul>{copy.features.map((feature, index) => <li key={feature}><PIcon name={['slots', 'faster', 'prices'][index] || 'slots'} size={21} /><span>{feature}</span></li>)}</ul><ArrowSwapLink className="nf-booking-cta" href={locale === 'ar' ? '/ar/#download' : '/#download'} rtl={locale === 'ar'}>{copy.button}</ArrowSwapLink></div>
      </section>
      <Faq locale={locale} />
    </main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema(profile)).replace(/</g, '\\u003c') }} />
  </Shell>;
}
