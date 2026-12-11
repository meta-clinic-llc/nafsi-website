'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import steps from '../../content/site/home-works.json';

const images = [
  'Group-1410106081-1-1-502x1024.png',
  'Group-1410106083-1-1-502x1024.png',
  'Group-141010dsadad6085-1-502x1024.png',
  'Group-1410106086-1-1-502x1024.png',
];
const numbers = ['01', '02', '03', '04'];
const filters = {
  en: ['Anxiety', 'PTSD', 'Depression', 'ADHD', 'Stress Management', 'Burnout', 'Trauma/PTSD', 'Trauma'],
  ar: ['القلق', 'اضطراب ما بعد الصدمة', 'الاكتئاب', 'اضطراب فرط الحركة', 'إدارة التوتر', 'الاحتراق النفسي', 'الصدمات النفسية'],
};

function Illustration({ index, locale }) {
  const ar = locale === 'ar';
  return (
    <div className="nf-works-illustration" data-step={index + 1} aria-hidden="true">
      <Image className="nf-works-phone" src={'/wp-content/uploads/2026/08/' + images[index]} alt="" width={502} height={1024} sizes="(max-width:767px) 184px, 244px" />
      {index === 0 && <div className="nf-works-specialties"><strong>{ar ? 'التخصصات' : 'Specializations'}</strong><ul>{filters[locale].map(filter => <li key={filter}>{filter}</li>)}</ul></div>}
      {index === 1 && <>
        <picture className="nf-works-times">
          <source media="(max-width:767px)" srcSet="/native/works-times-mobile.svg" width={142} height={68} />
          <Image src="/native/works-times.svg" alt="" width={177} height={138} />
        </picture>
        <picture className="nf-works-calendar">
          <source media="(max-width:767px)" srcSet="/native/works-calendar-mobile.svg" width={160} height={126} />
          <Image src="/native/works-calendar.svg" alt="" width={183} height={171} />
        </picture>
      </>}
    </div>
  );
}

export default function HowItWorks({ locale }) {
  const [selected, setSelected] = useState(0);
  const mobile = useRef(null);
  const ar = locale === 'ar';
  const copy = steps[locale];

  useEffect(() => {
    const root = mobile.current;
    const targets = [...root.querySelectorAll('.nf-works-phone,.nf-works-specialties,.nf-works-times,.nf-works-calendar')];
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
  }, []);

  return (
    <section id="how-nafsi-works" className="nf-home-works nf-container">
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
      <div className="nf-works-mobile" ref={mobile}>
        {copy.map((step, index) => (
          <article className="nf-works-panel" key={step.title}>
            <div className="nf-works-panel-media">
              <span className="nf-works-number" aria-hidden="true">{numbers[index]}</span>
              <Illustration index={index} locale={locale} />
            </div>
            <h3>{step.title.trim()}</h3>
            <p>{step.description.trim()}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
