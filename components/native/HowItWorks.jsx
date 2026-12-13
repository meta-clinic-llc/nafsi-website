'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import steps from '../../content/site/home-works.json';

const uploads = '/wp-content/uploads/2026/08/';
const images = [
  'Group-1410106081-1-1-502x1024.png',
  'Group-1410106083-1-1-502x1024.png',
  'Group-141010dsadad6085-1-502x1024.png',
  'Group-1410106086-1-1-502x1024.png',
];
const numbers = ['01', '02', '03', '04'];
// The app mockup overlays are English in both locales on the original site.
const filters = ['Anxiety', 'PTSD', 'Depression', 'ADHD', 'Stress Management', 'Burnout', 'Trauma/PTSD', 'Trauma'];
const moods = [
  'dbc7585f08e23e6a0c87de5951e575dc6edb80fd-1.gif',
  '3663ddb2c832d30c34ec28e934b29511d73f67b4-1.gif',
  '09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3-1.gif',
  '09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3-1-1.gif',
  '09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3-1-2.gif',
];

function Illustration({ index, locale }) {
  const ar = locale === 'ar';
  return (
    <div className="nf-works-illustration" data-step={index + 1} aria-hidden="true">
      <Image className="nf-works-phone" src={uploads + images[index]} alt="" width={502} height={1024} sizes="(max-width:767px) 195px, 271px" />
      {index === 0 && <div className="nf-works-specialties">
        <div className="nf-works-specialties-title">
          <svg width="17" height="17" viewBox="0 0 17 17" fill="none"><path d="M10.9899 5.49475V3.43414L13.0505 1.37354L13.7374 2.74727L15.1111 3.43414L13.0505 5.49475H10.9899ZM10.9899 5.49475L8.24244 8.24218M15.1112 8.24222C15.1112 12.0357 12.0359 15.1109 8.24246 15.1109C4.44899 15.1109 1.37378 12.0357 1.37378 8.24222C1.37378 4.44875 4.44899 1.37354 8.24246 1.37354M11.6768 8.24222C11.6768 10.139 10.1392 11.6766 8.24246 11.6766C6.34573 11.6766 4.80812 10.139 4.80812 8.24222C4.80812 6.34549 6.34573 4.80788 8.24246 4.80788" stroke="#222222" strokeWidth="1.54545" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <strong>Specializations</strong>
        </div>
        <ul>{filters.map(filter => <li key={filter}><span>{filter}</span></li>)}</ul>
      </div>}
      {index === 1 && <>
        <picture className="nf-works-times">
          <source media="(max-width:767px)" srcSet={ar ? '/native/works-times-ar-mobile.svg' : '/native/works-times-mobile.svg'} width={142} height={68} />
          {ar && <source srcSet="/native/works-times-ar.svg" />}
          <Image src="/native/works-times.svg" alt="" width={177} height={138} />
        </picture>
        <picture className="nf-works-calendar">
          <source media="(max-width:767px)" srcSet={ar ? '/native/works-calendar-ar-mobile.svg' : '/native/works-calendar-mobile.svg'} width={160} height={126} />
          {ar && <source srcSet="/native/works-calendar-ar.svg" />}
          <Image src="/native/works-calendar.svg" alt="" width={183} height={171} />
        </picture>
      </>}
      {index === 2 && <div className="nf-works-call">
        <strong>Martin Kramar</strong>
        <span>Clinical Psychologist</span>
        <span className="nf-works-call-time">00:21:45</span>
        <Image src={uploads + 'Frame-1410106085.png'} alt="" width={287} height={138} sizes="147px" />
      </div>}
      {index === 3 && <div className="nf-works-mood">
        <div className="nf-works-mood-head">
          <strong>What is your mood?</strong>
          <span className="nf-works-mood-streak"><Image src="/native/works-streak.png" alt="" width={48} height={48} unoptimized /><span>14</span></span>
        </div>
        <p>Streak your mood for 30 days and earn 200 AED</p>
        <div className="nf-works-mood-faces">
          {moods.map(mood => <span key={mood}><Image src={uploads + mood} alt="" width={256} height={256} loading="lazy" unoptimized /></span>)}
        </div>
      </div>}
    </div>
  );
}

// Each phone and overlay card slides up once, the first time it scrolls into view
// (the original's 0.75s "slideInUp" entrance), on both the desktop and the mobile layout.
function useEntrance(ref) {
  useEffect(() => {
    const root = ref.current;
    const targets = [...root.querySelectorAll('.nf-works-phone,.nf-works-specialties,.nf-works-times,.nf-works-calendar'), ...root.querySelectorAll('.nf-works-call,.nf-works-mood')];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => { root.dataset.motion = String(!motion.matches); };
    updateMotion();
    motion.addEventListener('change', updateMotion);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.dataset.visible = 'true';
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0 });
    targets.forEach(target => observer.observe(target));
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', updateMotion);
    };
  }, [ref]);
}

export default function HowItWorks({ locale }) {
  const [selected, setSelected] = useState(0);
  const section = useRef(null);
  const ar = locale === 'ar';
  const copy = steps[locale];
  useEntrance(section);

  return (
    <section id="how-nafsi-works" className="nf-home-works nf-container" ref={section}>
      <h2>{ar ? 'كيف تعمل منصة نفسي' : 'How Nafsi Works'}</h2>
      <div className="nf-works-layout">
        <div className="nf-works-steps">
          <div className="nf-works-step-list">
          {copy.map((step, index) => (
            <div className="nf-works-step" data-selected={selected === index} key={step.title} onMouseEnter={() => setSelected(index)}>
              <span className="nf-works-step-number" aria-hidden="true">{numbers[index]}</span>
              <div className="nf-works-step-copy">
              <h3><button type="button" aria-pressed={selected === index} aria-controls={'nf-works-visual-' + index} onClick={() => setSelected(index)} onFocus={() => setSelected(index)}>
                {step.title.trim()}
              </button></h3>
              <p>{step.description.trim()}</p>
              </div>
            </div>
          ))}
          </div>
        </div>
        <div className="nf-works-sidebar"><div className="nf-works-graphic">
          {copy.map((step, index) => <div className="nf-works-frame" id={'nf-works-visual-' + index} data-active={selected === index} key={step.title}><Illustration index={index} locale={locale} /></div>)}
        </div></div>
      </div>
      <div className="nf-works-mobile">
        {copy.map((step, index) => (
          <article className="nf-works-panel" key={step.title}>
            <div className="nf-works-panel-media">
              <span className="nf-works-number" aria-hidden="true">{numbers[index]}</span>
              <Illustration index={index} locale={locale} />
            </div>
            <div className="nf-works-panel-copy">
              <h3>{step.title.trim()}</h3>
              <p>{step.description.trim()}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
