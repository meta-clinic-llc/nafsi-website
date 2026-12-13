'use client';

import { useEffect, useRef } from 'react';
import { careScrollScale } from '../../lib/home-motion.mjs';

export default function CareVisual({ locale, children }) {
  const visual = useRef(null);

  useEffect(() => {
    const element = visual.current;
    const panel = element.closest('.nf-care-panel');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 768px)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = panel.getBoundingClientRect();
      const scale = motion.matches || !desktop.matches ? 1 : careScrollScale(bounds.top, bounds.height, window.innerHeight, locale);
      element.style.setProperty('--care-scale', scale);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(panel);
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    desktop.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      desktop.removeEventListener('change', schedule);
    };
  }, [locale]);

  return <div className="nf-care-visual" ref={visual}><div className="nf-care-motion">{children}</div></div>;
}
