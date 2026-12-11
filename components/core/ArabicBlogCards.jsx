import ArabicBlogCard from './ArabicBlogCard.jsx';
import catalogue from '../../content/site/recommendations.json';
import order from '../../content/arabic-blog-listing.json';

export default function ArabicBlogCards() {
  return <>
    <style>{`.elementor-loop-container > .nafsi-blog-mobile-only{display:none}@media(max-width:767px){.elementor-loop-container > .nafsi-blog-mobile-only{display:block}.elementor-loop-container > .nafsi-blog-desktop-only{display:none}}`}</style>
    {order.cards.map(({id, visibility}) => {
      const {card, ...p} = catalogue[`Card2362:${id}`];
      const postClass = `${p.postClass}${visibility ? ` nafsi-blog-${visibility}-only` : ''}`;
      return <ArabicBlogCard key={id} p={{...p, postClass}} />;
    })}
  </>;
}
