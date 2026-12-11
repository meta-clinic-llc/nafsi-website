import {Fragment} from 'react';
import orders from '../../content/arabic-archive-orders.json';

// WordPress emitted different cached orders for mobile and desktop agents.
// Match the device-aware SSR already used by this project, so DOM order and
// keyboard order agree with the visible order, without relying on hydration.
export default function ArabicArchiveResponsive({cards, mobile}) {
  const ids = mobile ? orders.uncategorizedMobile : orders.uncategorizedDesktop;
  return ids.map(id => <Fragment key={id}>{cards[id]}{' '}</Fragment>);
}
