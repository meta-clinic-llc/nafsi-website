const paths = {
  person: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  education: 'm2 9 10-5 10 5-10 5-10-5Zm4 2v6l6 3 6-3v-6M22 9v7',
  target: 'M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4m0 4 9-9m-5 0h5v5',
  work: 'M9 7V4h6v3M3 8h18v13H3V8Zm5 0v13M16 8v13',
  language: 'M2 4h12M8 2v2M4 4c0 7 8 11 8 11M12 4c0 7-8 11-8 11m10 6 4-11 4 11m-7-3h6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  close: 'M4 4l16 16M20 4 4 20',
  filter: 'M3 6h18M3 12h18M3 18h18M8 3v6M16 9v6M8 15v6',
  search: 'M21 21l-6-6M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z',
  clock: 'M12 8v4l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
  calendar: 'M4 5h16v16H4V5Zm0 5h16M8 2v6m8-6v6',
  whatsapp: 'M21 11.5a9 9 0 0 1-13.5 8L3 21l1.5-4.5A9 9 0 1 1 21 11.5ZM8 7c-2 3 4 9 7 7l1-2-3-1-1 1-2-2 1-1-1-2Z',
};

export default function Icon({ name, className = '' }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.person} /></svg>;
}

export function Logo() {
  return <svg width="56" height="23" viewBox="0 0 56 23" fill="currentColor" aria-hidden="true"><path d="M0.690918 6.82074C-0.607389 4.79299 -0.0210567 2.08222 1.98923 0.758851C3.99951 -0.543174 6.67988 0.0544739 7.97819 2.08222C12.8783 9.78765 20.1446 14.2273 27.9554 14.2273C35.7871 14.2273 43.0953 9.7663 48.0163 2.01819C49.3146 -0.0309024 51.995 -0.60721 54.0053 0.694815C56.0155 1.99684 56.6019 4.70762 55.3245 6.7567C48.7911 17.0662 38.8234 23 27.9763 23C17.1501 23 7.20339 17.1089 0.690918 6.82074Z" /></svg>;
}

// Arrow inside the hero "Download App" button: the English page uses a custom 14px glyph, the Arabic page Font Awesome's arrow-left.
export function HeroArrow({ ar = false }) {
  if (ar) return <svg width="14" height="14" viewBox="0 0 448 512" fill="currentColor" aria-hidden="true"><path d="M257.5 445.1l-22.2 22.2c-9.4 9.4-24.6 9.4-33.9 0L7 273c-9.4-9.4-9.4-24.6 0-33.9L201.4 44.7c9.4-9.4 24.6-9.4 33.9 0l22.2 22.2c9.5 9.5 9.3 25-.4 34.3L136.6 216H424c13.3 0 24 10.7 24 24v32c0 13.3-10.7 24-24 24H136.6l120.5 114.8c9.8 9.3 10 24.8.4 34.3z" /></svg>;
  return <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z" /></svg>;
}
