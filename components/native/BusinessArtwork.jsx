import Image from 'next/image';

export default function BusinessArtwork({ locale, heading }) {
  const alt = locale === 'ar' ? 'مثال توضيحي للوحة متابعة رفاهية الموظفين' : 'Illustrative employee wellbeing dashboard';
  return <div className="nf-business-art"><Image className="nf-business-photo" src="/wp-content/uploads/2026/08/6856-1-736x1024.png" alt={heading} width={736} height={1024} sizes="(max-width:767px) 100vw, 480px" /><Image className="nf-business-mood" src={'/native/business-mood-' + locale + '.svg'} alt={alt} width={220} height={275} sizes="240px" /><Image className="nf-business-engagement" src={'/native/business-engagement-' + locale + '.svg'} alt={alt} width={462} height={300} sizes="480px" /></div>;
}
