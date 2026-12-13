import Image from 'next/image';
import CareVisual from '../CareVisual.jsx';
import { appDownloadUrl } from '../../../lib/app-download.mjs';
import { Logos } from './HomeShared.jsx';
import { Benefits } from './HomeShared.jsx';
import { text } from './HomeShared.jsx';
import care from '../../../content/site/home-care-copy.json';

const uploads = '/wp-content/uploads/2026/08/';
// A null entry inside a paragraph is a line break in the source copy.
const lines = paragraph => (Array.isArray(paragraph) ? paragraph : [paragraph]).map((part, index) => part === null ? <br key={index} /> : text(part));

function BookIcon({ ar }) {
  return <span className="nf-care-book-icon" aria-hidden="true">{ar
    ? <svg width="14" height="14" viewBox="0 0 14 14" fill="#000"><g transform="translate(0,14) scale(0.1,-0.1)"><path d="M30 105 l-34 -35 34 -35 c18 -19 36 -33 39 -30 2 3 -6 16 -19 30 l-23 25 56 0 c31 0 57 5 57 10 0 6 -26 10 -57 10 l-56 0 23 25 c13 14 21 27 19 30 -3 3 -21 -11 -39 -30z" /></g></svg>
    : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z" fill="#222222" /></svg>}</span>;
}

export default function HomeCare({ locale, ar, copy }) {
  // The heading is read from the source copy so it always carries the original wording.
  const heading = text(care[locale].heading);
  const book = ar ? 'احجز الآن' : 'Book Now';
  return <section id="about" className="nf-home-care nf-container"><div className="nf-care-panel">
    <CareVisual locale={locale}>
      <Image className="nf-care-image nf-care-image-desktop" src={uploads + 'freepik__background__16264-1-4-838x1024.png'} alt={heading} width={838} height={1024} sizes="(max-width:767px) 1px, 500px" />
      <Image className="nf-care-image nf-care-image-mobile" src={uploads + 'freepik__background__16264-1-5-696x1024.png'} alt="" width={696} height={1024} sizes="(max-width:767px) calc(100vw - 56px), 1px" />
    </CareVisual>
    <div className="nf-care-copy">
      <h2>{heading}</h2>
      <p className="nf-care-tagline">{text(copy.tagline)}</p>
      <Benefits locale={locale} />
      <div className="nf-care-description nf-care-description-desktop">{copy.desktop.map((paragraph, index) => <p key={index}>{lines(paragraph)}</p>)}</div>
      <div className="nf-care-description nf-care-description-mobile">{copy.mobile.map((paragraph, index) => <p key={index}>{lines(paragraph)}</p>)}</div>
      <div className="nf-care-trusted"><p className="nf-care-trusted-title">{text(copy.trusted)}</p><Logos /></div>
      <div className="nf-care-actions">
        <a className="nf-button nf-care-book nf-desktop-download" href="#download"><span className="nf-care-book-label">{book}</span><BookIcon ar={ar} /></a>
        <a className="nf-button nf-care-book nf-mobile-download" href={appDownloadUrl}><span className="nf-care-book-label">{book}</span><BookIcon ar={ar} /></a>
      </div>
    </div>
  </div></section>;
}
