'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { heroCopy } from '../../content/home-hero.mjs';
import seo from '../../content/shared/page-seo.json';
import counters from '../../content/site/home-counters.json';
import Icon from './Icon.jsx';

import { appDownloadUrl } from '../../lib/app-download.mjs';
import { heroIsCovered } from '../../lib/home-motion.mjs';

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
        const elapsed = Math.min(1, (now - start) / 2000);
        setProgress(1 - (1 - elapsed) ** 3);
        if (elapsed < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });
    observer.observe(area.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate]);

  return <dl ref={area} className="nf-home-counters">
    {counters[locale].filter(counter => !['Testimonials', 'شهادة من المستخدمين'].includes(counter.title)).map(counter => (
      <div key={counter.title}>
        <dt>{counter.title}</dt>
        <dd>
          <span className="nf-sr-only">{Number(counter.value).toLocaleString('en-US')}{' '}{counter.suffix}</span>
          <span aria-hidden="true" dir="ltr">{Math.round(Number(counter.value) * progress).toLocaleString('en-US')}{counter.suffix}</span>
        </dd>
      </div>
    ))}
  </dl>;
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
          <Heading className="nf-hero-headline">{heading.split(' ').map((word, index) => <Fragment key={index}>{index !== 0 && ' '}<span style={{ animationDelay: `${index * 150}ms` }}>{word}</span></Fragment>)}</Heading>
        </div>
        <div className="nf-hero-summary">
          <HeroCounters locale={locale} />
          <p>{ar ? 'أخصائيون نفسيون وأطباء نفسيون مرخّصون يفهمون احتياجاتك.' : 'Licensed psychologists & psychiatrists who understand you.'}</p>
          <a className="nf-button nf-desktop-download" href="#download">{downloadLabel}<Icon name="arrow" /></a>
          <a className="nf-button nf-mobile-download" href={appDownloadUrl}>{downloadLabel}<Icon name="arrow" /></a>
        </div>
      </div>
      {canPlay && <button className="nf-video-toggle" type="button" aria-pressed={paused} onClick={() => {
        if (!paused) video.current?.pause();
        setPaused(!paused);
      }}>{ar ? paused ? 'تشغيل الفيديو' : 'إيقاف الفيديو' : paused ? 'Play video' : 'Pause video'}</button>}
    </section></div>
  );
}
