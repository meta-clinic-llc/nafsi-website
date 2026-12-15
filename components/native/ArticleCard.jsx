import Image from 'next/image';
import { mediaSrc } from '../../lib/native-media.mjs';

// `links` (archive pages only) maps category and author names to their own archive pages.
export default function ArticleCard({ card, locale, archive = false, news = false, links, plainTitle = false }) {
  const categories = archive && card.category ? card.category.split(',').map(name => name.trim()).filter(Boolean) : [];
  const authorHref = archive ? links?.authors?.[card.author] : undefined;
  return <article className={'nf-article-card' + (archive ? ' nf-archive-card' : '')}>
    <a className="nf-article-card-image" href={card.href} aria-label={card.title}>{card.image?.src && <Image src={mediaSrc(card.image.src)} alt={card.image.alt || card.title} width={card.image.width || 1024} height={card.image.height || 768} sizes="(max-width:767px) 100vw, (max-width:1024px) 50vw, 33vw" />}{!archive && !news && card.readingTime && <span>{card.readingTime}</span>}</a>
    {categories.length > 0 && <p className="nf-card-category">{categories.map((name, index) => {
      const href = links?.categories?.[name];
      return <span key={name}>{index > 0 && ', '}{href ? <a href={href}>{name}</a> : name}</span>;
    })}</p>}
    <h3>{plainTitle ? card.title : <a href={card.href}>{card.title}</a>}</h3>
    {archive && <><p className="nf-archive-date">{authorHref ? <a href={authorHref}>{card.author}</a> : card.author}{card.date ? ' / ' + card.date : ''}</p><p>{card.excerpt}</p></>}
    {!archive && <a className="nf-read" href={card.href} aria-label={`${locale === 'ar' ? 'قراءة' : 'Read'}: ${card.title}`}>{card.button || (locale === 'ar' ? 'قراءة' : 'Read')}</a>}
  </article>;
}
