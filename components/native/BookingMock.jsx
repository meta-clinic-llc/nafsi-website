'use client';

import { useEffect, useRef } from 'react';

// The month and times are artwork, never live availability or page copy.
function BookingPanel({ type, locale }) {
  const symbol = '/native/profile-booking.svg#' + type + '-' + locale;
  return <svg className={'nf-bm-' + type} focusable="false" aria-hidden="true">
    <use className="nf-bm-wide" href={symbol} />
    <use className="nf-bm-small" href={symbol + '-mobile'} />
  </svg>;
}

// The original builds this illustration from a phone screenshot and two glass panels that overhang the green card.
// Each layer slides up once, the first time it scrolls into view.
export default function BookingMock({ alt, locale = 'en' }) {
  const stage = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const layers = [...stage.current.children];
    stage.current.dataset.motion = 'true';
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.dataset.visible = 'true'; observer.unobserve(entry.target); }
    });
    layers.forEach(layer => observer.observe(layer));
    return () => observer.disconnect();
  }, []);
  return <div className="nf-booking-mock" role="img" aria-label={alt}>
    <div className="nf-bm-stage" aria-hidden="true" ref={stage}>
      <img className="nf-bm-phone" src="/media/uploads/2026/08/image-5-768x1641.png.webp" alt="" width={768} height={1641} />
      <BookingPanel type="times" locale={locale} />
      <BookingPanel type="calendar" locale={locale} />
    </div>
  </div>;
}
