import {Fragment} from 'react';
import orders from '../../content/uncategorized-en-orders.json';

// These are dated WordPress observations; this does not fetch at runtime.
export default function UncategorizedResponsive({cards, mobileVariants, mobile}) {
  return (mobile ? orders.mobile : orders.desktop).map(id =>
    <Fragment key={id}>{mobile ? mobileVariants[id] ?? cards[id] : cards[id]}{' '}</Fragment>);
}
