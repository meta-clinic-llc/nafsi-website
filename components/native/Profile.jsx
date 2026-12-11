import Image from 'next/image';
import Shell from './Shell.jsx';
import Faq from './Faq.jsx';
import Icon from './Icon.jsx';
import appCopy from '../../content/shared/app-booking.json';
import { profileSchema } from '../../lib/native-profile.mjs';

function Reviews({ rating, locale }) {
  const ar = locale === 'ar';
  if (!rating.available) return <p>{ar ? 'التقييمات غير متاحة مؤقتاً' : 'Reviews are temporarily unavailable'}</p>;
  if (!rating.count) return <p>{ar ? 'لا توجد تقييمات بعد' : 'No reviews yet'}</p>;
  return <div className="nf-reviews"><strong>{rating.count}</strong><div>{rating.average !== null && <span className="nf-rating-stars" role="img" aria-label={ar ? `التقييم ${rating.average.toFixed(1)} من 5` : `Rating ${rating.average.toFixed(1)} out of 5`}><span aria-hidden="true">★★★★★</span><span aria-hidden="true" style={{ clipPath: `inset(0 ${(5 - rating.average) * 20}% 0 0)` }}>★★★★★</span></span>}<p>{ar ? `بناءً على ${rating.count} تقييم` : `Based on ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`}</p></div></div>;
}

function Section({ title, icon, children }) {
  return <section className="nf-profile-section"><h2>{icon && <Icon name={icon} />}{title}</h2>{children}</section>;
}

export default function Profile({ profile }) {
  const { locale, headings, rating } = profile;
  const copy = appCopy[locale];
  return <Shell locale={locale} alternate={profile.alternate}>
    <main id="main">
      <article className="nf-profile nf-container">
        <div className="nf-profile-biography">
          <Section title={headings.about} icon="person"><p className="nf-profile-about">{profile.about}</p></Section>
          <Section title={headings.education} icon="education">{profile.education.map((entry, index) => <div className="nf-qualification" key={index}>{entry.title && <h3>{entry.title}</h3>}<p>{entry.description}</p></div>)}</Section>
          <Section title={headings.specialties} icon="target">{profile.specialtiesInline ? <p>{profile.specialties.join(locale === 'ar' ? '، ' : ', ')}</p> : <ul className="nf-specialties">{profile.specialties.map(item => <li key={item}>{item}</li>)}</ul>}</Section>
          <Section title={headings.experience} icon="work">{profile.experience.map((entry, index) => <div className="nf-qualification" key={index}>{entry.title && <h3>{entry.title}</h3>}<p>{entry.description}</p></div>)}</Section>
          <Section title={headings.reviews}><Reviews rating={rating} locale={locale} /></Section>
        </div>
        <aside className="nf-profile-card">
          {rating.average !== null && <span className="nf-profile-badge"><span aria-hidden="true">★</span>{rating.average.toFixed(1)}</span>}
          {profile.image && <Image className="nf-profile-portrait" src={profile.image} alt={profile.name} width={500} height={500} sizes="(max-width: 767px) 180px, (max-width: 1024px) 30vw, 350px" priority />}
          <div className="nf-profile-card-copy"><h1>{profile.name}</h1><p className="nf-profile-role">{profile.role}</p><div className="nf-profile-meta"><span><Icon name="work" />{profile.experienceLabel}</span><span><Icon name="language" />{profile.languagesLabel}</span></div></div>
          <div className="nf-booking-bar"><a className="nf-whatsapp" href={profile.bookingHref} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />{profile.bookingLabel}</a></div>
        </aside>
      </article>
      <section className="nf-booking nf-container" aria-labelledby="nf-booking-title">
        <Image className="nf-booking-image" src={`/native/app-booking-${locale}.png`} width={1066} height={1180} alt={copy.imageAlt} sizes="(max-width: 767px) calc(100vw - 32px), 40vw" />
        <div className="nf-booking-copy"><h2 id="nf-booking-title">{copy.title}</h2><p>{copy.description}</p><ul>{copy.features.map((feature, index) => <li key={feature}><Icon name={index === 1 ? 'calendar' : 'clock'} /><span>{feature}</span></li>)}</ul><a className="nf-button" href={locale === 'ar' ? '/ar/#download' : '/#download'}>{copy.button}<Icon name="arrow" /></a></div>
      </section>
      <Faq locale={locale} />
    </main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema(profile)).replace(/</g, '\\u003c') }} />
  </Shell>;
}
