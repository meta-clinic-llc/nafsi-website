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

export default function Shell({ locale, alternate, children, hero = false }) {
  const ar = locale === 'ar';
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
        <div className="nf-social">{social.map(([label, href]) => <a key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer"><SocialIcon name={label} /></a>)}</div>
      </div>{resources.approvalStatus === 'approved' && <aside className="nf-crisis"><h2>{resources.heading}</h2><h3>{resources.supportTitle}</h3><p>{resources.supportText}</p><h3>{resources.crisisTitle}</h3><p>{resources.crisisText}</p><a className="nf-button" href={resources.buttonHref}>{resources.buttonText}</a></aside>}</div>
      <div className="nf-footer-bottom">
        <a href="/privacy-policy/">{footer[locale].privacy}</a>
        <a href="/terms-conditions/">{footer[locale].terms}</a>
        <span>{footer[locale].copyright}</span>
        <p data-nafsi-footer-contact="">{phone.lead.trim()} <a href={phone.emailHref}>{phone.email}</a>{phone.separator}<a href={phone.phoneHref} dir="ltr">{phone.phone}</a></p>
      </div>
    </div></footer>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()).replace(/</g, '\\u003c') }} />
  </div>;
}
