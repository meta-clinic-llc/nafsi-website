'use client';

import { useEffect, useRef, useState } from 'react';

export default function ProfileBookingBar({ children }) {
  const bar = useRef(null);
  const [atFooter, setAtFooter] = useState(null);

  useEffect(() => {
    const footer = bar.current.closest('.nf-site')?.querySelector('.nf-footer');
    if (!footer || !window.IntersectionObserver) return;
    // Keep the fixed action clear of the newsletter, resources and contact links.
    const observer = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return <div ref={bar} className="nf-booking-bar" data-at-footer={atFooter}>{children}</div>;
}
