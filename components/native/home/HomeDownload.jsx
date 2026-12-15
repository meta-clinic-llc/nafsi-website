import Image from 'next/image';
import { mediaSrc } from '../../../lib/native-media.mjs';
import reviewCards from '../../../content/site/home-review-cards.json';

const uploads = '/media/uploads/2026/';
const avatars = ['07/Ellipse-2161-1.png', '07/Ellipse-2163-1.png', '07/Ellipse-2162-1.png', '07/Rectangle-3.png', '07/Rectangle-4.png'];
const copy = {
  en: { title: 'Real People, Real Results', scan: 'Scan and join thousands of happy Nafsi Health users!', reviews: '+1k Reviews', reviewsMobile: '+1k Reviews', qr: 'Download Nafsi app QR code', stars: 'Five stars' },
  ar: { title: 'أشخاص حقيقيون، نتائج حقيقية', scan: 'امسح الرمز وانضم إلى آلاف المستخدمين الذين اختاروا نفسي هيلث.', reviews: '+1k تقييم', reviewsMobile: '+1k Reviews', qr: 'رمز تحميل تطبيق نفسي', stars: 'خمس نجوم' },
};

const text = value => value.kind === 'plain' ? value.text.trim() : value.parts.map((part, index) => part === null ? <br key={index} /> : part);

function ReviewCard({ review, hidden }) {
  return (
    <article className="nf-review-card" aria-hidden={hidden || undefined}>
      <h3>{review.title.trim()}</h3>
      <p className="nf-review-meta">{text(review.date)}</p>
      <div className="nf-review-stars"><Image src={mediaSrc(review.stars.src)} alt="" width={152} height={24} unoptimized /></div>
      <p className="nf-review-body">{text(review.body)}</p>
      <p className="nf-review-meta nf-review-author">{text(review.author)}</p>
    </article>
  );
}

// The cards are rendered twice so the 25s linear loop can travel half the track's height, as the original does.
function ReviewColumn({ reviews, direction, className }) {
  return (
    <div className={'nf-reviews-col ' + className}>
      <div className="nf-reviews-track" data-direction={direction}>
        {reviews.map(review => <ReviewCard review={review} key={review.id} />)}
        {reviews.map(review => <ReviewCard review={review} hidden key={review.id + '-repeat'} />)}
      </div>
    </div>
  );
}

function Proof({ label, variant }) {
  const mobile = variant === 'mobile';
  return (
    <div className={'nf-download-proof nf-download-proof-' + variant}>
      <div className="nf-download-avatars">
        {avatars.map(avatar => <Image src={uploads + avatar} alt="" width={48} height={48} key={avatar} />)}
      </div>
      <div className="nf-download-rating">
        <Image src={uploads + (mobile ? '07/Frame-9-2.svg' : '08/Frame-9-3.svg')} alt="" width={mobile ? 80 : 114} height={mobile ? 12 : 20} unoptimized />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function HomeDownload({ ar }) {
  const locale = ar ? 'ar' : 'en';
  const t = copy[locale];
  const reviews = reviewCards[locale];
  return (
    <section id="download" className="nf-home-reviews nf-container">
      <div className="nf-download-layout">
        <div className="nf-download-qr">
          <div className="nf-download-card">
            <Image src="/media/uploads/2026/08/QR-Code-3-1024x1024.png" width={1024} height={1024} sizes="(max-width:767px) 302px, 457px" alt={t.qr} />
            <p className="nf-download-scan">{t.scan}</p>
            <Proof label={t.reviews} variant="desktop" />
            <Proof label={t.reviewsMobile} variant="mobile" />
          </div>
        </div>
        <div className="nf-download-copy">
          <h2>{t.title}</h2>
          {/* The original Arabic page shows this heading a second time above the reviews on mobile. */}
          {ar && <p className="nf-reviews-title-repeat" aria-hidden="true">{t.title}</p>}
          <div className="nf-reviews-wall">
            <ReviewColumn reviews={reviews.slice(0, 3)} direction="down" className="nf-reviews-col-desktop" />
            <ReviewColumn reviews={reviews.slice(3, 6)} direction="up" className="nf-reviews-col-desktop" />
            <ReviewColumn reviews={reviews.slice(6, 11)} direction="up" className="nf-reviews-col-mobile" />
          </div>
        </div>
      </div>
    </section>
  );
}
