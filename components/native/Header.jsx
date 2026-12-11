'use client';

import { useEffect, useRef, useState } from 'react';
import { appDownloadUrl } from '../../lib/app-download.mjs';
import Icon, { Logo } from './Icon.jsx';

export default function Header({ locale, links, alternate, hero = false }) {
  const [open, setOpen] = useState(false);
  const [onHero, setOnHero] = useState(hero);
  const toggle = useRef(null);
  const menu = useRef(null);
  const ar = locale === 'ar';
  const index = ar ? '/ar/' : '/';
  const homeLabel = ar ? 'نفسي، الرئيسية' : 'Nafsi Health, home';
  const menuLabel = ar ? 'القائمة الرئيسية' : 'Main navigation';
  const getApp = ar ? 'احصل على التطبيق' : 'Get App';
  const language = ar ? 'en' : 'ar';
  const alternateLink = alternate && <a className="nf-language" href={alternate} lang={language} hrefLang={language}>{ar ? 'En' : 'Ar'}</a>;

  useEffect(() => {
    if (!hero) return;
    const update = () => setOnHero(window.innerWidth < 768 ? window.scrollY <= window.innerHeight : window.scrollY < window.innerHeight);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [hero]);

  useEffect(() => {
    const desktop = window.matchMedia(ar ? '(min-width: 920px)' : '(min-width: 768px)');
    const closeOnDesktop = () => { if (desktop.matches) menu.current?.close(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [ar]);

  async function closeMenu() {
    const dialog = menu.current;
    if (!dialog?.open || dialog.dataset.closing) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.dataset.closing = 'true';
      const animation = dialog.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }],
        { duration: 300, easing: 'ease-in', fill: 'forwards' },
      );
      await animation.finished.catch(() => {});
      dialog.close();
      animation.cancel();
      delete dialog.dataset.closing;
      return;
    }
    dialog.close();
  }

  return (
    <header className="nf-header" data-on-hero={onHero}>
      <a className="nf-skip" href="#main">{ar ? 'تخطي إلى المحتوى' : 'Skip to content'}</a>
      <div className="nf-header-inner nf-container">
        <a className="nf-logo" href={index} aria-label={homeLabel}><Logo /></a>
        <button ref={toggle} className="nf-menu-toggle" type="button" aria-expanded={open} aria-controls="nf-mobile-navigation" aria-label={ar ? 'القائمة' : 'Open menu'} onClick={() => {
          menu.current?.showModal();
          setOpen(true);
        }}><span /><span /></button>
        <nav className="nf-navigation" aria-label={menuLabel}>
          {links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
          {alternateLink}
          <a className="nf-get-app" href={index + '#download'}>{getApp}</a>
        </nav>
      </div>
      <dialog ref={menu} id="nf-mobile-navigation" className="nf-mobile-dialog" aria-label={menuLabel} data-on-hero={onHero} onCancel={event => {
        event.preventDefault();
        void closeMenu();
      }} onClose={() => {
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }} onClick={event => {
        if (event.target === event.currentTarget) void closeMenu();
      }}>
        <div className="nf-mobile-menu">
          <div className="nf-mobile-menu-head">
            {alternateLink}
            <a className="nf-mobile-menu-home" href={index} aria-label={homeLabel}><img src={'/wp-content/uploads/2026/08/Vector-' + (onHero ? '25' : '24') + '.svg'} width={102} height={27} alt="" /></a>
            <button type="button" className="nf-mobile-menu-close" aria-label={ar ? 'إغلاق القائمة' : 'Close menu'} autoFocus onClick={() => void closeMenu()}><Icon name="close" /></button>
          </div>
          <nav aria-label={menuLabel}>
            {links.map(link => <a key={link.href} href={link.href} onClick={() => menu.current?.close()}>{link.label}</a>)}
          </nav>
          <a className="nf-get-app" href={appDownloadUrl}>{getApp}</a>
        </div>
      </dialog>
    </header>
  );
}
