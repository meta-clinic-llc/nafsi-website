import { headers } from 'next/headers';
import Header from './Header.jsx';
import Newsletter from './Newsletter.jsx';
import menus from '../../content/site/menus.json';
import intro from '../../content/shared/footer-intro.json';
import contact from '../../content/shared/footer-contact.json';
import footer from '../../content/shared/footer-copy.json';
import crisis from '../../content/shared/emergency-resources.json';
import { canonicalSiteHref } from '../../lib/therapist-urls.mjs';
import { organizationSchema } from '../../lib/native-profile.mjs';
import SocialIcon from './SocialIcon.jsx';

const social = [
  ['Instagram', 'https://www.instagram.com/nafsihealth/'],
  ['Facebook', 'http://facebook.com/profile.php?id=61552145489075'],
  ['Linkedin', 'https://www.linkedin.com/company/nafsi-health/'],
  ['Youtube', 'https://www.youtube.com/@NafsiHealth'],
];

function FooterCard({ locale, contact, resources }) {
  const ar = locale === 'ar';
  const approved = resources.approvalStatus === 'approved' && resources.crisisTitle.trim() && resources.crisisText.trim();
  const emergencyPortal = 'https://u.ae/' + locale + '/Media/Emergencies';
  const href = approved && resources.buttonHref && resources.buttonHref !== '#' ? resources.buttonHref : emergencyPortal;
  return (
    <aside className="nf-footer-card" aria-labelledby="nf-footer-card-title">
      <h2 id="nf-footer-card-title">{resources.heading}</h2>
      {approved ? <>
        <div><h3>{resources.supportTitle}</h3><p>{resources.supportText}</p></div>
        <div><h3>{resources.crisisTitle}</h3><p>{resources.crisisText}</p></div>
      </> : <>
        <div>
          <h3>{ar ? 'التواصل مع فريق الحجز في نفسي' : 'Nafsi Health'}</h3>
          <p>{ar ? 'للاستفسار عن حجز جلسة علاجية، اتصل على ' : 'For appointments call '}<a href={contact.phoneHref} dir="ltr">{contact.phone}</a></p>
        </div>
        <div>
          <h3>{ar ? 'جهات الاتصال في الطوارئ' : 'Emergency contacts'}</h3>
          <p>{ar ? 'تجد أرقام الطوارئ وطرق طلب المساعدة على البوابة الرسمية لحكومة الإمارات.' : 'Find UAE emergency contacts on the official portal.'}</p>
        </div>
      </>}
      <a className="nf-footer-action" href={href}>{resources.buttonText}</a>
    </aside>
  );
}

export default async function Shell({ locale, alternate, children, hero = false }) {
  const ar = locale === 'ar';
  // The original enables extra spacing for Apple WebKit, including iOS device
  // emulation. Resolve it once on the server so the row stays put on hydration.
  const agent = (await headers()).get('user-agent') || '';
  const appleWebKit = agent.includes('AppleWebKit') && !agent.includes('Chrome');
  const links = menus[(ar ? '2397' : '1790') + '/menu-1-d05ce35'].items.map(item => ({ label: item.label, href: canonicalSiteHref(item.a.href) }));
  const copy = intro[locale];
  const phone = contact[locale];
  const resources = crisis[locale];
  return <div className="nf-site" data-nafsi-renderer="next-app-router-native">
    <Header locale={locale} links={links} alternate={alternate} hero={hero} />
    {children}
    <footer className="nf-footer"><div className="nf-container">
      <div className="nf-footer-main"><div className="nf-footer-intro">
        <h2>{copy.desktopFirst.trim()}{' '}<br className="nf-desktop-break" />{copy.desktopLast.trim()}</h2>
        <p className="nf-footer-label">{copy.newsletter}</p>
        <Newsletter locale={locale} />
        <p className="nf-footer-label nf-footer-follow">{ar ?'تابعنا على وسائل التواصل الاجتماعي' : 'Follow us on social media'}</p>
        <div className="nf-social" data-apple-webkit={appleWebKit ? '' : undefined}>
          {social.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer">
              <span className="nf-sr-only">{label}</span>
              <SocialIcon name={label} />
            </a>
          ))}
        </div>
      </div>
        <FooterCard locale={locale} contact={phone} resources={resources} />
      </div>
      <div className="nf-footer-bottom">
        <a href="/privacy-policy/">{footer[locale].privacy}</a>
        <a href="/terms-conditions/">{footer[locale].terms}</a>
        <span>{footer[locale].copyright}</span>
        <p data-nafsi-footer-contact="">{phone.lead.trim()} <a href={phone.emailHref}>{phone.email}</a>
          {' | '}<span className="nf-contact-phone-label">{phone.separator.replace(/^\s*\|\s*/, '')}</span><a href={phone.phoneHref} dir="ltr">{phone.phone}</a>
        </p>
      </div>
    </div></footer>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()).replace(/</g, '\\u003c') }} />
  </div>;
}
