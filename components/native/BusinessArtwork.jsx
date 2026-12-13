'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const copy = {
  en: {
    mood: 'Users Mood', total: 'Total', great: '40 Great', okay: '10 Okay', unwell: '20 Unwell',
    engagement: 'Engagement', summary: 'Sessions booked vs. Active users', sessions: 'Sessions', active: 'Active Users',
    moodAlt: 'Illustrative users mood chart: 300 in total, 40 great, 10 okay, 20 unwell',
    engagementAlt: 'Illustrative engagement chart: 654 sessions booked and 70 active users',
  },
  ar: {
    mood: 'حالة مزاج المستخدمين', total: 'الإجمالي', great: '40 بحالة جيدة جداً', okay: '10 بخير', unwell: '20 ليسوا بحالة جيدة',
    engagement: 'التفاعل', summary: 'عدد الجلسات المحجوزة مقارنةً بعدد المستخدمين النشطين.', sessions: 'الجلسات', active: 'المستخدمون النشطون',
    moodAlt: 'رسم توضيحي لحالة مزاج المستخدمين: الإجمالي 300، منهم 40 بحالة جيدة جداً و10 بخير و20 ليسوا بحالة جيدة',
    engagementAlt: 'رسم توضيحي للتفاعل: 654 جلسة محجوزة و70 مستخدماً نشطاً',
  },
};

// Ring radius and fill percentage, as on the live site's counter widget.
const rings = [['outer', 120, 88], ['middle', 90, 72], ['inner', 60, 64]];
const TOTAL = 300;
const DURATION = 2200;
const months = [[35, 'Jan'], [85, 'Feb'], [135, 'Mar'], [185, 'Apr'], [235, 'May'], [285, 'Jun'], [335, 'Jul'], [385, 'Aug'], [412, 'Sep']];
const scale = [[5, 14, '1000', 11], [5, 44, '800', 41], [5, 74, '600', 71], [5, 104, '400', 101], [5, 134, '200', 131]];
const green = 'M 35 133 C 70 128, 100 105, 135 85 C 170 65, 200 55, 235 55 C 270 55, 300 41, 335 41 C 370 41, 395 60, 420 75';
const purple = 'M 35 101 C 65 80, 85 71, 115 71 C 150 71, 185 100, 220 100 C 260 100, 290 110, 320 125 C 360 140, 390 142, 420 135';

function MoodCounter({ label }) {
  const wrap = useRef(null);
  const number = useRef(null);
  const circles = useRef([]);

  useEffect(() => {
    const element = wrap.current;
    if (!element) return undefined;
    let frame = 0;
    const paint = progress => {
      if (number.current) number.current.textContent = String(Math.floor(progress * TOTAL));
      rings.forEach(([, radius, value], index) => {
        const length = 2 * Math.PI * radius;
        if (circles.current[index]) circles.current[index].style.strokeDashoffset = String(length - (value / 100) * progress * length);
      });
    };
    const run = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(1); return; }
      let start = null;
      const step = time => {
        if (start === null) start = time;
        const progress = Math.min((time - start) / DURATION, 1);
        paint(progress);
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); run(); }
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return <div className="nf-biz-counter" ref={wrap}>
    <svg viewBox="0 0 300 300" aria-hidden="true">
      {rings.map(([name, radius], index) => {
        const length = 2 * Math.PI * radius;
        return <g key={name}>
          <circle className="nf-biz-ring-track" cx="150" cy="150" r={radius} />
          <circle className={'nf-biz-ring nf-biz-ring-' + name} cx="150" cy="150" r={radius} ref={node => { circles.current[index] = node; }} style={{ strokeDasharray: length, strokeDashoffset: length }} />
        </g>;
      })}
    </svg>
    <div className="nf-biz-counter-center"><div className="nf-biz-counter-title">{label}</div><div className="nf-biz-counter-number" ref={number}>0</div></div>
  </div>;
}

function EngagementChart() {
  const wrap = useRef(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const element = wrap.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); setAnimated(true); }
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div className="nf-biz-chart" ref={wrap} data-animated={animated}>
    <svg viewBox="0 0 437.83 170" aria-hidden="true">
      <defs>
        <linearGradient id="nf-biz-green" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22c55e" /><stop offset="100%" stopColor="#22c55e" stopOpacity="0" /></linearGradient>
        <linearGradient id="nf-biz-purple" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8E33FF" /><stop offset="100%" stopColor="#8E33FF" stopOpacity="0" /></linearGradient>
      </defs>
      <g>
        {scale.map(([x, y, value, line]) => <g key={value}><text x={x} y={y}>{value}</text><line className="nf-biz-grid" x1="30" y1={line} x2="420" y2={line} /></g>)}
        <text x="12" y="160">0</text>
      </g>
      <path className="nf-biz-area" fill="url(#nf-biz-green)" d={green + ' L 420 155 L 35 155 Z'} />
      <path className="nf-biz-area" fill="url(#nf-biz-purple)" d={purple + ' L 420 155 L 35 155 Z'} />
      <path className="nf-biz-line nf-biz-line-green" d={green} />
      <path className="nf-biz-line nf-biz-line-purple" d={purple} />
      <g>{months.map(([x, month]) => <text key={month} x={x} y="166">{month}</text>)}</g>
    </svg>
  </div>;
}

const Dot = ({ tone }) => <span className={'nf-biz-dot nf-biz-dot-' + tone} />;

export default function BusinessArtwork({ locale, heading }) {
  const labels = copy[locale === 'ar' ? 'ar' : 'en'];
  return <div className="nf-business-art">
    <div className="nf-business-photo-wrap"><Image className="nf-business-photo" src="/wp-content/uploads/2026/08/6856-1-736x1024.png" alt={heading} width={736} height={1024} sizes="(max-width:767px) 1px, 374px" /></div>
    <div className="nf-biz-card nf-biz-mood" role="img" aria-label={labels.moodAlt}>
      <p className="nf-biz-card-title">{labels.mood}</p>
      <MoodCounter label={labels.total} />
      <div className="nf-biz-legend nf-biz-mood-legend">
        <span><Dot tone="green" /><span>{labels.great}</span></span>
        <span><Dot tone="amber" /><span>{labels.okay}</span></span>
        <span><Dot tone="red" /><span>{labels.unwell}</span></span>
      </div>
    </div>
    <div className="nf-biz-card nf-biz-engagement" role="img" aria-label={labels.engagementAlt}>
      <p className="nf-biz-card-title">{labels.engagement}</p>
      <p className="nf-biz-card-summary">{labels.summary}</p>
      <div className="nf-biz-legend nf-biz-engagement-legend">
        <span><Dot tone="green" /><span>{labels.sessions}</span></span>
        <span><Dot tone="purple" /><span>{labels.active}</span></span>
      </div>
      <div className="nf-biz-figures"><span>654</span><span>70</span></div>
      <EngagementChart />
    </div>
  </div>;
}
