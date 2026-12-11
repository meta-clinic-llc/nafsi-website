'use client';

import { useEffect, useRef, useState } from 'react';

export default function Carousel({ children, locale, label, count }) {
  const track = useRef(null);
  const [paused, setPaused] = useState(false);
  function move(direction) {
    const element = track.current;
    const step = element.firstElementChild?.getBoundingClientRect().width + 32 || element.clientWidth;
    const position = Math.abs(element.scrollLeft);
    const end = position >= element.scrollWidth - element.clientWidth - 2;
    const target = direction > 0 && end ? 0 : direction < 0 && position < 2 ? element.scrollWidth : position + direction * step;
    element.scrollTo({ left: (locale === 'ar' ? -1 : 1) * target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => { if (!document.hidden) move(1); }, 5000);
    return () => clearInterval(timer);
  }, [paused, locale]);
  return <div className="nf-carousel" role="region" aria-roledescription="carousel" aria-label={label} onMouseEnter={() => setPaused(true)} onFocusCapture={() => setPaused(true)}>
    <div ref={track} className="nf-carousel-track" tabIndex={0} onKeyDown={event => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); setPaused(true); move((event.key === 'ArrowRight' ? 1 : -1) * (locale === 'ar' ? -1 : 1)); } }}>{children}</div>
    {count > 1 && <div className="nf-carousel-controls"><button type="button" aria-label={locale === 'ar' ? 'السابق' : 'Previous'} onClick={() => { setPaused(true); move(-1); }}>←</button><button type="button" onClick={() => setPaused(!paused)}>{locale === 'ar' ? paused ? 'تشغيل' : 'إيقاف' : paused ? 'Play' : 'Pause'}</button><button type="button" aria-label={locale === 'ar' ? 'التالي' : 'Next'} onClick={() => { setPaused(true); move(1); }}>→</button></div>}
  </div>;
}
