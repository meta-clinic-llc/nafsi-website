'use client';

import { useLayoutEffect, useRef, useState } from 'react';

const motion = { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' };

function Arrow({ rtl }) {
  if (rtl) return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><g transform="translate(0,14) scale(0.1,-0.1)" fill="#000"><path d="M30 105 l-34 -35 34 -35 c18 -19 36 -33 39 -30 2 3 -6 16 -19 30 l-23 25 56 0 c31 0 57 5 57 10 0 6 -26 10 -57 10 l-56 0 23 25 c13 14 21 27 19 30 -3 3 -21 -11 -39 -30z" /></g></svg>;
  return <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z" fill="#222222" /></svg>;
}

// Dark pill link whose label and arrow tile trade places on hover (FLIP), as on the live site.
export default function ArrowSwapLink({ href, children, className = '', rtl = false, ...rest }) {
  const [hovered, setHovered] = useState(false);
  const text = useRef(null);
  const icon = useRef(null);
  const first = useRef(null);

  function swap(next) {
    if (next === hovered) return;
    first.current = [text.current.getBoundingClientRect(), icon.current.getBoundingClientRect()];
    setHovered(next);
  }

  useLayoutEffect(() => {
    const before = first.current;
    first.current = null;
    if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [text.current, icon.current].forEach((element, index) => {
      const after = element.getBoundingClientRect();
      element.animate([
        { transform: `translate(${before[index].left - after.left}px, ${before[index].top - after.top}px)` },
        { transform: 'translate(0,0)' },
      ], motion);
    });
  }, [hovered]);

  return <a {...rest} className={`nf-arrow-link${hovered ? ' is-hovered' : ''}${className ? ' ' + className : ''}`} href={href} onMouseEnter={() => swap(true)} onMouseLeave={() => swap(false)}>
    <span className="nf-arrow-link-text" ref={text}>{children}</span>
    <span className="nf-arrow-link-icon" ref={icon}><Arrow rtl={rtl} /></span>
  </a>;
}
