'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import labels from '../therapists/filter-labels.mjs';
import { directoryQuery, filterTherapists, FILTERS } from '../../lib/therapist-directory.mjs';
import { profileRating } from '../../lib/native-profile.mjs';

const languages = { AR: 'العربية', EN: 'الإنكليزية', FR: 'الفرنسية', IT: 'الإيطالية', UR: 'الأردية', HI: 'الهندية', TR: 'التركية', TL: 'التاغالوغية', RU: 'الروسية' };

function Card({ row, locale }) {
  const ar = locale === 'ar';
  const name = (ar ? row.name_ar : row.name)?.trim() || row.name;
  const role = ((ar ? row.title_ar : row.title)?.trim() || row.title || '').replace(/Psycologist/g, 'Psychologist');
  const score = profileRating(row);
  const year = row.yearsOfExperience;
  const language = Array.isArray(row.languages) ? row.languages.map(value => ar ? languages[value] || value : value).join(ar ? '، ' : ', ') : '';
  const Tag = row.profileHref ? 'a' : 'div';
  return <Tag className="nf-therapist-card" href={row.profileHref || undefined} data-therapist-id={row.id} aria-label={row.profileHref ? name : undefined}>
    {score.average !== null && <span className="nf-card-rating"><span aria-hidden="true">★</span>{ar ? Number(score.average.toFixed(1)) : score.average.toFixed(1)}/5</span>}
    <div className="nf-card-copy"><h2>{ar ? name : name.split(/\s+/).slice(0, 2).join(' ')}</h2><p>{role}</p>
      <div className="nf-card-meta">{typeof year === 'number' && year >= 0 && <span><Icon name="work" />{year} {ar ? 'سنة' : 'yrs'}</span>}<span><Icon name="language" />{language}</span></div>
    </div>
    {row.nativeImage && <Image className="nf-card-image" src={row.nativeImage} alt={name} width={500} height={500} sizes="(max-width: 767px) 190px, 250px" />}
    {row.profileHref && <span className="nf-card-button">{ar ? 'قراءة المزيد' : 'Learn More'}</span>}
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
  const dialog = useRef(null);
  const opener = useRef(null);
  const closeButton = useRef(null);
  const timer = useRef(null);
  const matches = filterTherapists(catalog.data, query);
  const groups = ar ? { type: 'نوع العلاج', specialistType: 'نوع المعالج', focus: 'التخصصات', language: 'اللغة' } : { type: 'Therapy Type', specialistType: 'Practitioner Type', focus: 'Specializations', language: 'Language' };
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
    const params = new URLSearchParams();
    if (next.q.trim()) params.set('q', next.q.trim());
    for (const key of FILTERS) for (const value of next.filters[key] || []) params.append(key, value);
    window.history.pushState(null, '', base + (params.size ? '?' + params : ''));
    setQuery({ ...next, page: 1 });
  }
  function toggleFilter(key, value) {
    setDraft(previous => ({ ...previous, [key]: (previous[key] || []).includes(value) ? previous[key].filter(item => item !== value) : [...(previous[key] || []), value] }));
  }
  return <div className="nf-directory nf-container">
    <div className="nf-directory-heading"><h1>{heading}</h1><button className="nf-filter-open" type="button" ref={opener} onClick={() => { clearTimeout(timer.current); setDraft(query.filters); setOpen(true); }} aria-haspopup="dialog"><Icon name="filter" />{ar ? 'الفلاتر' : 'Filters'}</button></div>
    <div className="nf-directory-search"><p>{description}</p><form method="get" action={base} role="search" onSubmit={event => { event.preventDefault(); apply({ ...query, q: search }); }}>
      <label className="nf-sr-only" htmlFor="nf-therapist-search">{ar ? 'ابحث عن معالج' : 'Search therapists'}</label>
      <input id="nf-therapist-search" name="q" value={search} placeholder={ar ? 'ابحث عن معالج' : 'Search therapists'} onChange={event => { const value = event.target.value; setSearch(value); clearTimeout(timer.current); timer.current = setTimeout(() => apply({ ...query, q: value }), 300); }} />
      {FILTERS.flatMap(key => (query.filters[key] || []).map(value => <input key={key + value} type="hidden" name={key} value={value} />))}
      <button type="submit" aria-label={ar ? 'بحث' : 'Search'}><Icon name="search" /></button>
    </form></div>
    <div className="nf-filter-chips">{FILTERS.flatMap(key => (query.filters[key] || []).map(value => <button key={key + value} type="button" onClick={() => apply({ ...query, filters: { ...query.filters, [key]: query.filters[key].filter(item => item !== value) } })}>{labels[locale][key][value] || value}<span aria-hidden="true"> ×</span><span className="nf-sr-only"> {ar ? 'إزالة الفلتر' : 'Remove filter'}</span></button>))}</div>
    <p role="status" className="nf-sr-only">{ar ? `${matches.length} من المعالجين` : `${matches.length} therapists`}</p>
    {!catalog.ok ? <p role="alert">{ar ? 'تعذّر تحميل قائمة المعالجين. يرجى المحاولة لاحقاً.' : 'Unable to load therapists. Please try again later.'}</p> : <>
      {catalog.stale && <p role="status">{ar ? 'تعذّر تحديث القائمة؛ تُعرض آخر بيانات متاحة مؤقتاً.' : 'Unable to refresh the directory; showing the last available results temporarily.'}</p>}
      <div className="nf-therapist-grid">{matches.map(row => <Card key={row.id} row={row} locale={locale} />)}</div>
      {!matches.length && <p>{ar ? 'لا يوجد معالجون يطابقون البحث.' : 'No therapists match your search.'}</p>}
    </>}
    <dialog className="nf-filter-dialog" ref={dialog} aria-labelledby="nf-filter-heading" onCancel={event => { event.preventDefault(); setOpen(false); }} onClick={event => { if (event.target === dialog.current) { const rect = dialog.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setOpen(false); } }}>
      <form method="dialog" onSubmit={event => { event.preventDefault(); apply({ ...query, q: search, filters: draft }); setOpen(false); }}>
        <div className="nf-dialog-heading"><h2 id="nf-filter-heading">{ar ? 'الفلاتر' : 'Filters'}</h2><button ref={closeButton} type="button" className="nf-dialog-close" onClick={() => setOpen(false)} aria-label={ar ? 'إغلاق' : 'Close'}>×</button></div>
        <div className="nf-filter-groups">{Object.keys(groups).map(key => <fieldset key={key} className={'nf-filter-group nf-filter-' + key}><legend><Icon name={key === 'focus' ? 'target' : key === 'language' ? 'language' : 'person'} />{groups[key]}</legend><div>{Object.entries(labels[locale][key]).filter(([,], index) => key !== 'focus' || expanded || index < 15).map(([value, label]) => <label key={value}><input type="checkbox" name={key} value={value} checked={(draft[key] || []).includes(value)} onChange={() => toggleFilter(key, value)} /><span>{label}</span></label>)}</div>{key === 'focus' && <button className="nf-expand-filters" type="button" onClick={() => setExpanded(!expanded)}>{ar ? (expanded ? 'عرض أقل' : 'عرض المزيد من التخصصات') : expanded ? 'Show fewer Specializations' : 'Show more Specializations'}</button>}</fieldset>)}</div>
        <div className="nf-filter-actions"><button type="button" onClick={() => setDraft({})}>{ar ? 'إعادة تعيين جميع الفلاتر' : 'Reset all filters'}</button><button className="nf-button" type="submit">{ar ? 'عرض النتائج' : 'Show Results'}</button></div>
      </form>
    </dialog>
  </div>;
}
