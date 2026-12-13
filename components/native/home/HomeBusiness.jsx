import Image from 'next/image';
import BusinessArtwork from '../BusinessArtwork.jsx';
import { Logos } from './HomeShared.jsx';
import { Benefits } from './HomeShared.jsx';
import { text } from './HomeShared.jsx';

// The live button uses its own 14px arrow artwork (a different drawing per language), not the shared icon set.
const arrow = {
  en: <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z" fill="#222222" /></svg>,
  ar: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><g transform="translate(0,14) scale(0.1,-0.1)" fill="#000000" stroke="none"><path d="M30 105 l-34 -35 34 -35 c18 -19 36 -33 39 -30 2 3 -6 16 -19 30 l-23 25 56 0 c31 0 57 5 57 10 0 6 -26 10 -57 10 l-56 0 23 25 c13 14 21 27 19 30 -3 3 -21 -11 -39 -30z" /></g></svg>,
};

export default function HomeBusiness({ locale, ar, copy, section, businessCopy, featured, articles, articleHref, directoryHref, directoryLabel }) {
  const heading = text(businessCopy['93beeba']);
  return <section className="nf-home-business nf-container">
    <BusinessArtwork locale={locale} heading={heading} />
    <div className="nf-business-copy">
      <h2>{heading}</h2>
      <Benefits locale={locale} business />
      <div className="nf-business-body">
        <div className="nf-business-detail">
          <Image className="nf-business-logo" src="/wp-content/uploads/2026/08/Vector-19.svg" alt="Nafsi for Business" width={171} height={48} />
          <p className="nf-business-lead">{text(businessCopy['c75313b'])}</p>
          <div className="nf-business-trust">
            <div className="nf-business-trusted"><p>{text(businessCopy['4a2ff2e'])}</p><Logos /></div>
            <div className="nf-business-cta"><a className="nf-button" href="https://business.nafsihealth.com/"><span>{text(businessCopy['d3eae72'])}</span><span className="nf-business-cta-icon">{arrow[ar ? 'ar' : 'en']}</span></a></div>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
