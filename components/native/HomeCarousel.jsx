'use client';

import { Children, useEffect, useRef } from 'react';
import { A11y, Autoplay } from 'swiper';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

// Fixed loopedSlides keeps the server and client slide markup aligned at each viewport.
const configurations = {
  therapists: {
    centeredSlides: true,
    spaceBetween: 20,
    loopedSlides: 4,
    speed: 800,
    autoplay: { delay: 3000, disableOnInteraction: false },
    breakpoints: {
      576: { slidesPerView: 2.15, spaceBetween: 20 },
      992: { slidesPerView: 3.15, spaceBetween: 24 },
      1200: { slidesPerView: 3.2, spaceBetween: 30 },
    },
  },
  news: {
    spaceBetween: 32,
    loopedSlides: 2,
    speed: 500,
    // Hover pause/resume for news is wired in the effect below (Swiper's own pauseOnMouseEnter would stop it for good here).
    autoplay: { delay: 5000, disableOnInteraction: true },
    breakpoints: { 768: { slidesPerView: 2 } },
  },
  articles: {
    spaceBetween: 32,
    loopedSlides: 4,
    speed: 500,
    autoplay: { delay: 5000, disableOnInteraction: true, pauseOnMouseEnter: true },
    // Swiper breakpoints are inclusive minimums; the original switches to four cards at exactly 1024px.
    breakpoints: { 768: { slidesPerView: 2 }, 1024: { slidesPerView: 4 } },
  },
  // Article page "Recommended": 3 / 2 / 1 per view; hover pause/resume is wired in the effect below, as for news.
  recommended: {
    spaceBetween: 32,
    loopedSlides: 3,
    speed: 500,
    autoplay: { delay: 5000, disableOnInteraction: true },
    breakpoints: { 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
  },
};

export default function HomeCarousel({ children, kind, label, locale, dir = locale === 'ar' ? 'rtl' : 'ltr' }) {
  const slider = useRef(null);
  const motion = useRef(null);
  const config = configurations[kind];
  const slides = Children.toArray(children);
  const loop = slides.length > (kind === 'news' ? 2 : kind === 'recommended' ? 3 : 4);
  // Therapists only: cards alternate high/low relative to the active slide, as in the original stagger.
  const markPhase = kind === 'therapists' ? instance => { instance.el.dataset.phase = String(instance.activeIndex % 2); } : undefined;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.current = preference;
    let stoppedByUser = false;
    const updateMotion = () => {
      const instance = slider.current;
      if (!instance || instance.destroyed) return;
      instance.params.speed = preference.matches ? 0 : config.speed;
      if (preference.matches || stoppedByUser) instance.autoplay.stop();
      else if (loop && !instance.autoplay.running) instance.autoplay.start();
    };
    const pauseOnFocus = () => {
      stoppedByUser = true;
      slider.current?.autoplay.stop();
    };
    const element = slider.current?.el;
    element?.addEventListener('focusin', pauseOnFocus);
    // News only: as on the live site, hovering stops autoplay and leaving restarts it (also after a drag).
    const hoverStop = () => slider.current?.autoplay.stop();
    const hoverStart = () => {
      const instance = slider.current;
      if (instance && !instance.destroyed && loop && !stoppedByUser && !preference.matches) instance.autoplay.start();
    };
    if (kind === 'news' || kind === 'recommended') {
      element?.addEventListener('mouseenter', hoverStop);
      element?.addEventListener('mouseleave', hoverStart);
    }
    preference.addEventListener('change', updateMotion);
    updateMotion();
    return () => {
      element?.removeEventListener('focusin', pauseOnFocus);
      element?.removeEventListener('mouseenter', hoverStop);
      element?.removeEventListener('mouseleave', hoverStart);
      preference.removeEventListener('change', updateMotion);
    };
  }, [config, kind, loop]);

  function navigate(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const instance = slider.current;
    if (!instance || instance.isLocked) return;
    event.preventDefault();
    const forward = (event.key === 'ArrowRight') === (dir === 'ltr');
    const speed = motion.current?.matches ? 0 : config.speed;
    if (forward) instance.slideNext(speed);
    else instance.slidePrev(speed);
  }

  if (!slides.length) return null;
  return (
    <div className={`nf-home-carousel nf-home-carousel-${kind}`} role="region" aria-roledescription="carousel" aria-label={label} onKeyDown={navigate}>
      <Swiper
        {...config}
        dir={dir}
        modules={[A11y, Autoplay]}
        autoplay={loop ? config.autoplay : false}
        loop={loop}
        slidesPerView={1}
        onSwiper={instance => { slider.current = instance; markPhase?.(instance); }}
        onActiveIndexChange={markPhase}
        tabIndex={0}
      >
        {slides.map(slide => <SwiperSlide key={slide.key}>{slide}</SwiperSlide>)}
      </Swiper>
    </div>
  );
}
