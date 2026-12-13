'use client';

import { useRef } from 'react';
import copy from '../../content/site/home-faq.json';
import ArrowSwapLink from './ArrowSwapLink.jsx';

const DURATION = 400;

function Icons() {
  return <span className="nf-faq-icon" aria-hidden="true">
    <svg className="nf-faq-icon-open" width="42" height="42" viewBox="0 0 42 42" fill="none"><rect x="0.5" y="0.5" width="41" height="41" rx="19.5" stroke="#4D5154" /><path d="M26 26L16 16M26 16L16 26" stroke="#4D5154" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <svg className="nf-faq-icon-closed" width="42" height="42" viewBox="0 0 42 42" fill="none"><rect x="0.5" y="0.5" width="41" height="41" rx="19.5" stroke="#CACBCC" /><path d="M28.0711 20.9998H13.9289M21 13.9287V28.0708" stroke="#CACBCC" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>;
}

export default function Faq({ locale, directory = false }) {
  const ar = locale === 'ar';
  const list = useRef(null);
  const running = useRef(new WeakMap());

  // One item open at a time. Each <details> animates its own height linearly: an opening item switches to its open state at once,
  // a closing item keeps it until the animation ends (measured on the live site).
  function animate(item, from, to, open) {
    running.current.get(item)?.cancel();
    item.style.overflow = 'hidden';
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURATION;
    const animation = item.animate({ height: [from + 'px', to + 'px'] }, { duration });
    running.current.set(item, animation);
    animation.onfinish = () => {
      item.open = open;
      running.current.delete(item);
      item.style.height = item.style.overflow = '';
    };
  }

  function close(item) {
    animate(item, item.offsetHeight, item.querySelector('summary').offsetHeight, false);
  }

  function open(item) {
    item.style.overflow = 'hidden';
    item.style.height = item.offsetHeight + 'px';
    item.open = true;
    requestAnimationFrame(() => animate(item, item.offsetHeight, item.querySelector('summary').offsetHeight + item.querySelector('.nf-faq-answer').offsetHeight, true));
  }

  function toggle(event) {
    event.preventDefault();
    const item = event.currentTarget.parentElement;
    if (item.open) { close(item); return; }
    for (const other of list.current.children) if (other !== item && other.open) close(other);
    open(item);
  }

  return <section className="nf-faq nf-container" aria-labelledby="nf-faq-heading">
    <div className="nf-faq-intro"><div className="nf-faq-sticky"><h2 id="nf-faq-heading">{ar ? 'كل ما تحتاج إلى معرفته' : 'Everything you need to know'}</h2>
      <div className="nf-faq-contact"><h3>{ar ? 'هل لديك أي أسئلة أخرى؟' : 'Still Have Questions ?'}</h3><p>{ar ? 'لا تتردد في التواصل مع فريقنا في أي وقت، فنحن هنا لمساعدتك.' : 'Feel free to chat with our friendly team anytime —we’re here to help!'}</p><ArrowSwapLink href={ar ? '/ar/#download' : '/#download'} rtl={ar}>{ar ? (directory ? 'احجز الآن' : 'تواصل معنا') : directory ? 'Book Now' : 'Get in Touch'}</ArrowSwapLink></div>
    </div></div>
    <div className="nf-faq-questions" ref={list}>{copy[locale].map((item, index) => <details key={item.question} open={index === 0}>
      <summary onClick={toggle}><span className="nf-faq-question">{item.question.trim()}</span><Icons /></summary>
      <div className="nf-faq-answer"><p>{item.answer.trim()}</p></div>
    </details>)}</div>
  </section>;
}
