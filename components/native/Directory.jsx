'use client';

import Image from 'next/image';
import { mediaSrc } from '../../lib/native-media.mjs';
import { useEffect, useRef, useState } from 'react';
import labels from '../therapists/filter-labels.mjs';
import { directoryQuery, filterTherapists, FILTERS } from '../../lib/therapist-directory.mjs';
import { profileRating } from '../../lib/native-profile.mjs';

const languages = { AR: 'العربية', EN: 'الإنكليزية', FR: 'الفرنسية', IT: 'الإيطالية', UR: 'الأردية', HI: 'الهندية', TR: 'التركية', TL: 'التاغالوغية', RU: 'الروسية' };

const uploads = '/media/uploads/2026/08/';
const filterIcons = { type: 'Icon-Stroke-16.svg', specialistType: 'Vector-33.svg', focus: 'Icon-Stroke-18.svg', language: 'Icon-Stroke-19.svg' };
const PAGE_SIZE = 20;

function FilterIcon() {
  return <svg width="16" height="13.2" viewBox="0 0 23 19" fill="currentColor" aria-hidden="true"><path d="M4.68519 9.35356C6.82911 9.35356 8.63222 10.8379 9.18902 12.8614H21.7222C22.4277 12.8614 22.9997 13.4506 23 14.1768C23 14.9033 22.4279 15.4922 21.7222 15.4922H9.18902C8.63256 17.5162 6.82948 19 4.68519 19C2.09763 19 0 16.8406 0 14.1768C0.000299406 11.5132 2.09781 9.35356 4.68519 9.35356ZM20.4444 4.82322C20.4444 3.61241 19.491 2.63085 18.3148 2.63085C17.1387 2.63085 16.1852 3.61241 16.1852 4.82322C16.1852 6.03404 17.1387 7.0156 18.3148 7.0156C19.491 7.0156 20.4444 6.03404 20.4444 4.82322ZM2.55556 14.1768C2.55556 15.3876 3.50902 16.3692 4.68519 16.3692C5.86135 16.3692 6.81482 15.3876 6.81482 14.1768C6.81452 12.9662 5.86116 11.9844 4.68519 11.9844C3.50921 11.9844 2.55586 12.9662 2.55556 14.1768ZM23 4.82322C23 7.48701 20.9024 9.64644 18.3148 9.64644C16.1707 9.64644 14.3676 8.1624 13.811 6.13865H1.27778C0.572081 6.13865 8.21335e-09 5.54971 0 4.82322C1.01549e-07 4.09673 0.572081 3.5078 1.27778 3.5078H13.811C14.3676 1.48405 16.1707 0 18.3148 0C20.9024 0 23 2.15943 23 4.82322Z" /></svg>;
}

function Card({ row, locale }) {
  const ar = locale === 'ar';
  const name = (ar ? row.name_ar : row.name)?.trim() || row.name;
  const role = ((ar ? row.title_ar : row.title)?.trim() || row.title || '').replace(/Psycologist/g, 'Psychologist');
  const score = profileRating(row);
  const year = row.yearsOfExperience;
  const language = Array.isArray(row.languages) ? row.languages.map(value => ar ? languages[value] || value : value).join(ar ? '، ' : ', ') : '';
  const Tag = row.profileHref ? 'a' : 'div';
  return <Tag className="nf-therapist-card" href={row.profileHref || undefined} data-therapist-id={row.id} aria-label={row.profileHref ? name : undefined}>
    {score.average !== null && <span className="nf-dc-rating"><img src={uploads + 'Vector-18.svg'} alt="" width={14} height={14} /><span>{`${ar ? Number(score.average.toFixed(1)) : score.average.toFixed(1)}/5`}</span></span>}
    <div className="nf-dc-body">
      <div className="nf-dc-info"><h2>{ar ? name : name.split(/\s+/).slice(0, 2).join(' ')}</h2><p>{role}</p>
        <div className="nf-dc-meta">{typeof year === 'number' && year >= 0 && <span><img src={uploads + 'Icon-Stroke-12.svg'} alt="" width={12} height={12} /><span>{`${year} ${ar ? 'سنة' : 'yrs'}`}</span></span>}{language && <span><img src={uploads + 'Icon-Stroke-13.svg'} alt="" width={12} height={12} /><span>{language}</span></span>}</div>
      </div>
      <div className="nf-dc-photo">{row.nativeImage && <Image src={mediaSrc(row.nativeImage)} alt={name} width={500} height={500} sizes="(max-width: 575px) 230px, 284px" />}<span className="nf-dc-fade" /></div>
    </div>
    {row.profileHref && <span className="nf-dc-button">{ar ? 'قراءة المزيد' : 'Learn More'}</span>}
  </Tag>;
}

export default function Directory({ catalog, locale, initialQuery, heading, description }) {
  const ar = locale === 'ar';
  const base = ar ? '/ar/المعالجون/' : '/therapists/';
  const [query, setQuery] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery.q);
  const [draft, setDraft] = useState(initialQuery.filters);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // The result count is announced to assistive technology only after the visitor changes the search or filters.
  const [announce, setAnnounce] = useState(false);
  const dialog = useRef(null);
  const opener = useRef(null);
  const closeButton = useRef(null);
  const timer = useRef(null);
  const matches = filterTherapists(catalog.data, query);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page || 1), pages);
  const visible = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const results = useRef(null);
  const selected = FILTERS.some(key => (draft[key] || []).length);
  function href(target, source = query) {
    const params = new URLSearchParams();
    if (source.q.trim()) params.set('q', source.q.trim());
    for (const key of FILTERS) for (const value of source.filters[key] || []) params.append(key, value);
    if (target > 1) params.set('therapists_page', String(target));
    return base + (params.size ? '?' + params : '');
  }
  // Pagination swaps the cards in place and, like the original, brings the top of the results into view.
  function go(event, target) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, '', href(target));
    setQuery({ ...query, page: target });
    results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const groups = ar ? { type: 'نوع الجلسة', specialistType: 'نوع الأخصائي', focus: 'التخصصات', language: 'اللغة' } : { type: 'Therapy Type', specialistType: 'Practitioner Type', focus: 'Specializations', language: 'Language' };
  useEffect(() => {
    function restore() {
      const restored = directoryQuery(new URLSearchParams(window.location.search));
      setQuery(restored); setSearch(restored.q); setDraft(restored.filters);
    }
    window.addEventListener('popstate', restore);
    return () => { window.removeEventListener('popstate', restore); clearTimeout(timer.current); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current.showModal();
    closeButton.current?.focus({ preventScroll: true });
    return () => { dialog.current?.close(); document.body.style.overflow = previous; opener.current?.focus({ preventScroll: true }); };
  }, [open]);
  function apply(next) {
    clearTimeout(timer.current);
    window.history.pushState(null, '', href(1, next));
    setQuery({ ...next, page: 1 });
    setAnnounce(true);
  }
  function toggleFilter(key, value) {
    setDraft(previous => ({ ...previous, [key]: (previous[key] || []).includes(value) ? previous[key].filter(item => item !== value) : [...(previous[key] || []), value] }));
  }
  return <div className="nf-directory">
    <div className="nf-directory-top nf-container">
      <h1 className="nf-sr-only">{heading}</h1>
      <h2 className="nf-directory-title">{ar ? 'محترفون يمكنك الاعتماد عليهم' : 'Professionals you can count on'}</h2>
      <div className="nf-directory-tools">
        <form className="nf-directory-search" method="get" action={base} role="search" onSubmit={event => { event.preventDefault(); apply({ ...query, q: search }); }}>
          <input id="nf-therapist-search" name="q" value={search} aria-label={ar ? 'ابحث عن أخصائي' : 'Search therapists'} placeholder={ar ? 'ابحث عن أخصائي' : 'Search therapists'} onChange={event => { const value = event.target.value; setSearch(value); clearTimeout(timer.current); timer.current = setTimeout(() => apply({ ...query, q: value }), 300); }} />
          {FILTERS.flatMap(key => (query.filters[key] || []).map(value => <input key={key + value} type="hidden" name={key} value={value} />))}
          <button type="submit" aria-label={ar ? 'بحث' : 'Search'}><img src={uploads + 'Frame-1984077401-1.svg'} alt="" width={35} height={35} /></button>
        </form>
        <button className="nf-filter-open" type="button" ref={opener} onClick={() => { clearTimeout(timer.current); setDraft(query.filters); setOpen(true); }} aria-haspopup="dialog"><FilterIcon /><span>Filters</span></button>
      </div>
      <p className="nf-directory-intro">{description}</p>
      <div className="nf-filter-chips">{FILTERS.some(key => (query.filters[key] || []).length) && <>
        <div className="nf-chip-list">{FILTERS.flatMap(key => (query.filters[key] || []).map(value => <span key={key + value}>{labels[locale][key][value] || value}<button type="button" aria-label={(ar ? 'إزالة الفلتر ' : 'Remove filter ') + (labels[locale][key][value] || value)} onClick={() => apply({ ...query, filters: { ...query.filters, [key]: query.filters[key].filter(item => item !== value) } })}>×</button></span>))}</div>
        <button className="nf-chips-clear" type="button" onClick={() => apply({ ...query, filters: {} })}>Reset all filters <span aria-hidden="true">×</span></button>
      </>}</div>
    </div>
    <div className="nf-directory-results nf-container" ref={results}>
      <p role="status" className="nf-sr-only">{announce ? (ar ? `${matches.length} من المعالجين` : `${matches.length} therapists`) : ''}</p>
      {!catalog.ok ? <p className="nf-directory-note" role="alert">{ar ? 'تعذّر تحميل قائمة المعالجين. يرجى المحاولة لاحقاً.' : 'Unable to load therapists. Please try again later.'}</p> : <>
        {catalog.stale && <p className="nf-directory-note" role="status">{catalog.asOf
          ? (ar ? 'آخر تحديث للدليل ' : 'Directory last updated ') + catalog.asOf
          : (ar ? 'تعذّر تحديث القائمة، تُعرض آخر بيانات متاحة مؤقتاً.' : 'Showing the last available results while the directory refreshes.')}</p>}
        <div className="nf-therapist-grid">{visible.map(row => <Card key={row.id} row={row} locale={locale} />)}{!matches.length && <p className="nf-directory-empty">{ar ? 'لا يوجد معالجون يطابقون البحث.' : 'No therapists match your search.'}</p>}</div>
        {pages > 1 && <nav className="nf-directory-pagination" aria-label={ar ? 'صفحات المعالجين' : 'Therapist pages'}>
          {page > 1 && <a className="nf-page-step" href={href(page - 1)} onClick={event => go(event, page - 1)}>{ar ? 'السابق' : 'Previous'}</a>}
          {Array.from({ length: pages }, (_, index) => index + 1).map(number => number === page ? <span key={number} aria-current="page">{number}</span> : <a key={number} href={href(number)} onClick={event => go(event, number)}>{number}</a>)}
          {page < pages && <a className="nf-page-step" href={href(page + 1)} onClick={event => go(event, page + 1)}>{ar ? 'التالي' : 'Next'}</a>}
        </nav>}
      </>}
    </div>
    <dialog className="nf-filter-dialog" ref={dialog} aria-labelledby="nf-filter-heading" onCancel={event => { event.preventDefault(); setOpen(false); }} onClick={event => { if (event.target === dialog.current) { const rect = dialog.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setOpen(false); } }}>
      <form method="dialog" onSubmit={event => { event.preventDefault(); apply({ ...query, q: search, filters: draft }); setOpen(false); }}>
        <button ref={closeButton} type="button" className="nf-dialog-close" onClick={() => setOpen(false)} aria-label={ar ? 'إغلاق' : 'Close'}><svg viewBox="0 0 1000 1000" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M742 167L500 408 258 167C246 154 233 150 217 150 196 150 179 158 167 167 154 179 150 196 150 212 150 229 154 242 171 254L408 500 167 742C138 771 138 800 167 829 196 858 225 858 254 829L496 587 738 829C750 842 767 846 783 846 800 846 817 842 829 829 842 817 846 804 846 783 846 767 842 750 829 737L588 500 833 258C863 229 863 200 833 171 804 137 775 137 742 167Z" /></svg></button>
        <div className="nf-dialog-heading"><h2 id="nf-filter-heading">{ar ? 'فلتر' : 'Filters'}</h2></div>
        <div className="nf-filter-groups">{Object.keys(groups).map(key => <fieldset key={key} className={'nf-filter-group nf-filter-' + key}><legend><img src={'/media/uploads/2026/09/' + filterIcons[key]} alt="" width={24} height={24} />{groups[key]}</legend><div className={key === 'focus' && expanded ? 'nf-expanded' : undefined}>{Object.entries(labels[locale][key]).map(([value, label]) => <label key={value}><input type="checkbox" name={key} value={value} checked={(draft[key] || []).includes(value)} onChange={() => toggleFilter(key, value)} /><span>{label}</span></label>)}</div>{key === 'focus' && <button className="nf-expand-filters" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{ar ? (expanded ? 'عرض أقل' : 'عرض المزيد من التخصصات') : expanded ? 'Show fewer Specializations' : 'Show more Specializations'}</button>}</fieldset>)}</div>
        <div className="nf-filter-actions"><button type="button" onClick={() => setDraft({})}>{ar ? 'إعادة تعيين جميع الفلاتر' : 'Reset all filters'}</button><button className={'nf-filter-apply' + (selected ? ' nf-active' : '')} type="submit">{ar ? 'عرض النتائج' : 'Show Results'}</button></div>
      </form>
    </dialog>
  </div>;
}
