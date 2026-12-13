import Image from 'next/image';
import BenefitIcon from '../BenefitIcon.jsx';

// Intrinsic sizes keep each logo's aspect ratio before the lazy image has loaded.
const logos = [['Vector-31.png', 166, 91], ['Vector-32.png', 240, 91], ['Vector-33.png', 683, 69], ['1200px-Lockton_Companies_logo.svg-600x284-1.png', 205, 97], ['da68cd70f3cc02959afaddfcd679f1acfb42cab3.png', 2484, 1050]];
export const text = value => typeof value === 'string' ? value.trim() : Array.isArray(value) ? value.map(text).join(' ') : value?.text?.trim() || text(value?.parts || []);
export function Logos() {
  return <div className="nf-partner-logos" aria-hidden="true">
    <div className="nf-partner-track">
      {[0, 1].map(group => <div key={group}>{logos.map(([src, width, height]) => (
        <Image key={src} src={'/wp-content/uploads/2026/08/' + src} width={width} height={height} alt="" sizes="271px" />
      ))}</div>)}
    </div>
  </div>;
}
export function Benefits({ locale, business = false }) { const labels = locale === 'ar' ? ['سرية تامة', 'تتبع الحالة المزاجية', 'حجز فوري', 'تقييم مجاني', 'دعم على مدار الساعة (24/7)'] : business ? ['Confidential', 'Mood Tracking', 'Instant Booking', 'Free Assessment', '24/7 Support'] : ['Confidential', 'Mood tracking', 'Instant booking', 'Free assessment', '24/7 Support']; return <ul className="nf-benefits">{labels.map((label, index) => <li key={label}><BenefitIcon index={index} /><span>{label}</span></li>)}</ul>; }
