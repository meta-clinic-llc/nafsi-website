import Image from 'next/image';

export default function ArticleCard({ card, locale, archive = false, news = false }) {
  return <article className={'nf-article-card' + (archive ? ' nf-archive-card' : '')}>
    <a className="nf-article-card-image" href={card.href} aria-label={card.title}>{card.image?.src && <Image src={card.image.src} alt={card.image.alt || card.title} width={card.image.width || 1024} height={card.image.height || 768} sizes="(max-width:767px) 100vw, (max-width:1024px) 50vw, 33vw" />}{!archive && !news && card.readingTime && <span>{card.readingTime}</span>}</a>
    {archive && card.category && <p className="nf-card-category">{card.category}</p>}
    <h3><a href={card.href}>{card.title}</a></h3>
    {archive && <><p className="nf-archive-date">{card.author}{card.date ? ' / ' + card.date : ''}</p><p>{card.excerpt}</p></>}
    {!archive && <a className="nf-read" href={card.href} aria-label={`${locale === 'ar' ? 'قراءة' : 'Read'}: ${card.title}`}>{card.button || (locale === 'ar' ? 'قراءة' : 'Read')}</a>}
  </article>;
}
