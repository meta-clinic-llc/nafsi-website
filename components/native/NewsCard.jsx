import Image from 'next/image';
import { mediaSrc } from '../../lib/native-media.mjs';

export default function NewsCard({ card, locale }) {
  return <article className="nf-news-card"><div><h3>{card.title}</h3><p>{card.excerpt}</p><a className="nf-read" href={card.href} aria-label={`${locale === 'ar' ? 'قراءة' : 'Read'}: ${card.title}`}>{card.button || (locale === 'ar' ? 'اقرأ المزيد' : 'Read More')}</a></div><div><Image src={mediaSrc(card.image.src)} alt={card.image.alt || card.title} width={card.image.width} height={card.image.height} sizes="(max-width:767px) 100vw, 360px" /><div className="nf-news-credit">{card.logo && <Image src={mediaSrc(card.logo.src)} alt={card.logo.alt} width={card.logo.width} height={card.logo.height} sizes="100px" />}<p className="nf-news-date">{card.date}</p></div></div></article>;
}
