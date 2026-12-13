'use client';

import { useEffect, useRef } from 'react';

const slots = ['08:00 AM', '09:00 AM', '11:00 AM', '12:00 AM', '01:00 PM', '02:00 PM', '03:00 PM', '06:00 PM'];
const days = [[28, 1], [29, 1], [30, 1], ...Array.from({ length: 31 }, (_, index) => [index + 1, 0]), [1, 1]];
const copy = {
  en: { title: 'Select a time', count: '8 Slots', month: 'October 2026', week: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] },
  ar: { title: 'Select a time', count: '8 Slots', month: 'October 2026', week: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] },
};

// The original builds this illustration from a phone screenshot and two glass panels that overhang the green card.
// Each layer slides up once, the first time it scrolls into view.
export default function BookingMock({ alt, locale = 'en' }) {
  const stage = useRef(null);
  const text = copy[locale] || copy.en;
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
      <img className="nf-bm-phone" src="/wp-content/uploads/2026/08/image-5-768x1641.png.webp" alt="" width={768} height={1641} />
      <div className="nf-bm-times"><div><span>{text.title}</span><em>{text.count}</em></div><ul>{slots.map(slot => <li key={slot}>{slot}</li>)}</ul></div>
      <div className="nf-bm-calendar">
        <div className="nf-bm-month"><strong>{text.month}</strong><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg></span></div>
        <div className="nf-bm-days">{text.week.map(day => <b key={day}>{day}</b>)}{days.map(([day, other], index) => <span key={index} className={other ? 'nf-bm-other' : day === 16 ? 'nf-bm-selected' : undefined}>{day}</span>)}</div>
      </div>
    </div>
  </div>;
}
