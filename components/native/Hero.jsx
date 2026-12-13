'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { heroCopy } from '../../content/home-hero.mjs';
import seo from '../../content/shared/page-seo.json';
import counters from '../../content/site/home-counters.json';
import { HeroArrow } from './Icon.jsx';

import { appDownloadUrl } from '../../lib/app-download.mjs';
import { counterProgress, flipTransforms, heroIsCovered } from '../../lib/home-motion.mjs';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function HeroCounters({ locale, animate = false }) {
  const area = useRef(null);
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = now => {
        const elapsed = now - start;
        setProgress(counterProgress(elapsed));
        if (elapsed < 2000) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(area.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate]);

  return <dl ref={area} className="nf-home-counters">
    {counters[locale].map(counter => (
      <div key={counter.title}>
        <dt>{counter.title}</dt>
        <dd>
          <span className="nf-sr-only">{Number(counter.value).toLocaleString('en-US')}{' '}{counter.suffix}</span>
          <span className="nf-counter-value" aria-hidden="true"><span>{Math.round(Number(counter.value) * progress).toLocaleString('en-US')}</span><span>{counter.suffix.trim()}</span></span>
        </dd>
      </div>
    ))}
  </dl>;
}

// The label and the arrow box trade places on hover; each glides from its previous position (FLIP), as on the original.
function DownloadButton({ className, href, label, ar }) {
  const button = useRef(null);
  const rects = useRef(null);
  const [hovered, setHovered] = useState(false);
  const hover = next => {
    if (next === hovered || !button.current) return;
    rects.current = [...button.current.children].map(child => child.getBoundingClientRect());
    setHovered(next);
  };
  useIsomorphicLayoutEffect(() => {
    const first = rects.current;
    rects.current = null;
    if (!first || !button.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [...button.current.children].forEach((child, position) => {
      const keyframes = flipTransforms(first[position], child.getBoundingClientRect());
      if (keyframes) child.animate(keyframes, { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }, [hovered]);
  return <a ref={button} className={'nf-button nf-hero-download ' + className} href={href} data-hovered={hovered} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}>
    <span className="nf-hero-download-label">{label}</span>
    <span className="nf-hero-download-icon"><HeroArrow ar={ar} /></span>
  </a>;
}

const avatars = ['Ellipse-2161-1', 'Ellipse-2163-1', 'Ellipse-2162-1', 'Rectangle-3', 'Rectangle-4', 'Rectangle-5'];
const reviewCopy = {
  en: { more: '+1k', text: 'Customer reviews and feedback from real users.', rating: '+1k Reviews', stars: 'stars group' },
  ar: { more: '+1k', text: 'آراء وتجارب العملاء من مستخدمين حقيقيين.', rating: '+1k التقييمات', ratingMobile: '+1k تقييم', stars: 'stars group' },
};

function HeroReviews({ locale }) {
  const copy = reviewCopy[locale];
  return <div className="nf-hero-reviews">
    <div className="nf-hero-avatars">
      {avatars.map((name, index) => {
        const src = '/wp-content/uploads/2026/07/' + name + '.png';
        return <picture key={name}>
          <source type="image/avif" srcSet={src + '.avif'} />
          <source type="image/webp" srcSet={src + '.webp'} />
          <img src={src} width={72} height={72} alt={'clients ' + (avatars.length - index)} />
        </picture>;
      })}
      <span className="nf-hero-avatars-more">{copy.more}</span>
    </div>
    <div className="nf-hero-reviews-copy">
      <p>{copy.text}</p>
      <div className="nf-hero-rating">
        <img src="/wp-content/uploads/2026/07/Frame-9-2.svg" width={130} height={20} alt={copy.stars} />
        {copy.ratingMobile
          ? <p><span className="nf-hero-rating-desktop">{copy.rating}</span><span className="nf-hero-rating-mobile">{copy.ratingMobile}</span></p>
          : <p>{copy.rating}</p>}
      </div>
    </div>
  </div>;
}

export default function Hero({ locale }) {
  const ar = locale === 'ar';
  const video = useRef(null);
  const panel = useRef(null);
  const [canPlay, setCanPlay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mobile, setMobile] = useState(false);
  const copy = heroCopy[locale];
  const heading = ar ? 'أَشعر أفضل مع نفسي' : seo['/'].h1;
  const Heading = ar ? 'h2' : 'h1';
  const downloadLabel = ar ? 'حمّل التطبيق' : 'Download App';

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const smallScreen = window.matchMedia('(max-width: 767px)');
    const updateMotion = () => setCanPlay(!motion.matches);
    const updateScreen = () => setMobile(smallScreen.matches);
    updateMotion();
    updateScreen();
    motion.addEventListener('change', updateMotion);
    smallScreen.addEventListener('change', updateScreen);
    return () => {
      motion.removeEventListener('change', updateMotion);
      smallScreen.removeEventListener('change', updateScreen);
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    const update = () => {
      const covered = heroIsCovered(window.scrollY, window.innerHeight);
      panel.current.dataset.covered = String(covered);
      if (!element) return;
      if (!covered && !document.hidden && canPlay && !paused) {
        if (element.paused) element.play().catch(() => {});
      } else if (!element.paused) element.pause();
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('scroll', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [canPlay, mobile, paused]);

  return (
    <div className="nf-hero-stage"><section ref={panel} className="nf-home-hero">
      <picture className="nf-hero-poster" aria-hidden="true">
        <source media="(max-width:767px)" srcSet="/media/home-hero-mobile.webp" />
        <img src="/media/home-hero-desktop.webp" width="1920" height="1000" alt="" fetchPriority="high" />
      </picture>
      {canPlay && <video className="nf-hero-video" ref={video} src={'/wp-content/uploads/2026/09/Woman_Sea_' + (mobile ? 'Mobile' : 'Desktop') + '.mp4'} muted loop playsInline preload="metadata" aria-hidden="true" />}
      <div className="nf-hero-shade" />
      <div className="nf-hero-content nf-container">
        <div className="nf-hero-title">
          <p className="nf-availability">{copy.availability}</p>
          <p className="nf-hero-tagline">{copy.description}</p>
          {ar && <h1 className="nf-sr-only">{seo['/ar/'].h1}</h1>}
          <Heading className="nf-hero-headline">{heading.split(' ').map((word, index) => <Fragment key={index}>{index !== 0 && <span className="nf-hero-space">{' '}</span>}<span className="nf-hero-word" style={{ animationDelay: `${index * 150}ms` }}>{word}</span></Fragment>)}</Heading>
          <HeroReviews locale={locale} />
        </div>
        <div className="nf-hero-summary">
          <HeroCounters locale={locale} animate />
          <p>{ar ? <>أخصائيون نفسيون وأطباء نفسيون مرخّصون يفهمون احتياجاتك.{' '}<br />خدماتنا مشمولة بالتأمين الصحي (الإمارات العربية المتحدة).</> : <>Licensed psychologists &amp; psychiatrists who{' '}<br />understand you. Covered by insurance (UAE).</>}</p>
          <DownloadButton className="nf-desktop-download" href="#download" label={downloadLabel} ar={ar} />
          <DownloadButton className="nf-mobile-download" href={appDownloadUrl} label={downloadLabel} ar={ar} />
        </div>
      </div>
      {canPlay && <button className="nf-video-toggle" type="button" aria-pressed={paused} onClick={() => {
        if (!paused) video.current?.pause();
        setPaused(!paused);
      }}>{ar ? paused ? 'تشغيل الفيديو' : 'إيقاف الفيديو' : paused ? 'Play video' : 'Pause video'}</button>}
    </section></div>
  );
}
