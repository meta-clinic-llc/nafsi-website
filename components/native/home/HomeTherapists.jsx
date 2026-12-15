import Image from 'next/image';
import { mediaSrc } from '../../../lib/native-media.mjs';
import HomeCarousel from '../HomeCarousel.jsx';
import { profileRating } from '../../../lib/native-profile.mjs';

const uploads = '/media/uploads/2026/08/';

function TherapistCard({ row, ar }) {
  const name = ar ? row.name_ar || row.name : row.name;
  const shortName = row.homeDisplayName;
  const displayName = shortName && name.startsWith(shortName + ' ') ? shortName : name;
  const title = ((ar && row.title_ar) || row.title || '').replace(/Psycologist/g, 'Psychologist');
  const score = profileRating(row);
  const languages = (row.languages || []).map(language => String(language).toUpperCase()).join(ar ? '، ' : ', ');
  return <a className="nf-therapist-card" href={row.profileHref} aria-label={name}>
    {score.average !== null && <div className="nf-tc-rating"><img src={uploads + 'Vector-18.svg'} alt="" width={14} height={14} loading="lazy" /><span>{score.average.toFixed(1)}/5</span></div>}
    <div className="nf-tc-body">
      <div className="nf-tc-info">
        <h3 className="nf-tc-name" title={name}>{displayName}</h3>
        <p className="nf-tc-title">{title}</p>
        <div className="nf-tc-meta">
          <div><img src={uploads + 'Icon-Stroke-12.svg'} alt="" width={12} height={12} loading="lazy" /><span>{row.yearsOfExperience} {ar ? 'سنة' : 'yrs'}</span></div>
          {languages && <div><img src={uploads + 'Icon-Stroke-13.svg'} alt="" width={12} height={12} loading="lazy" /><span>{languages}</span></div>}
        </div>
      </div>
      <div className="nf-tc-photo">
        {row.nativeImage && <Image src={mediaSrc(row.nativeImage)} alt="" width={500} height={500} sizes="(max-width:575px) 184px, 223px" />}
        <div className="nf-tc-fade" />
      </div>
    </div>
    <div className="nf-tc-button"><span>{ar ? 'قراءة المزيد' : 'Learn More'}</span></div>
  </a>;
}

export default function HomeTherapists({ locale, ar, featured, directoryHref }) {
  const viewAll = ar ? 'استعرض جميع الأخصائيين النفسيين' : 'View All Therapists';
  return <section className="nf-home-therapists nf-container" id="Therapists">
    <div className="nf-section-intro">
      <h2>{ar ? <>أخصائيون نفسيون <br />يمكنك الاعتماد عليهم</> : <>Professionals you <br />can count on</>}</h2>
      <div>
        <p>{ar ? 'تعرّف على فريقنا من الأخصائيين النفسيين الخبراء، الذين يضعون خطط علاج مخصّصة تناسب احتياجاتك الفريدة.' : 'Meet our expert mental health team, creating personalized treatment plans for your unique needs.'}</p>
        <a className="nf-read nf-therapists-link nf-therapists-desktop-link" href={directoryHref}>{viewAll}</a>
      </div>
    </div>
    <HomeCarousel kind="therapists" locale={locale} label={ar ? 'المعالجون' : 'Therapists'}>{featured.map(row => <TherapistCard key={row.id} row={row} ar={ar} />)}</HomeCarousel>
    <a className="nf-read nf-therapists-link nf-therapists-mobile-link" href={directoryHref}>{viewAll}</a>
  </section>;
}
