import { createElement as h } from 'react';

const labels = {
  en: { path: '/therapists/', search: 'Search therapists', submit: 'Search' },
  ar: { path: '/ar/المعالجون/', search: 'ابحث عن أخصائي', submit: 'بحث', direction: 'rtl' },
};

// A regular GET form works without JavaScript and keeps the chosen filters when
// a visitor searches. Its classes and assets preserve the existing site style.
export default function DirectorySearch({ locale, query }) {
  const copy = labels[locale];
  if (!copy) throw new Error(`Unsupported directory language: ${locale}`);
  const hiddenFilters = Object.entries(query?.filters || {}).flatMap(([name, values]) =>
    values.map((value, index) => h('input', { key: `${name}:${index}`, type: 'hidden', name, value }))
  );
  return h('form', { className: 'search-container', action: copy.path, method: 'get', dir: copy.direction },
    h('input', { type: 'search', name: 'q', 'aria-label': copy.search, placeholder: copy.search, defaultValue: query?.q || '' }),
    ...hiddenFilters,
    h('button', { type: 'submit', 'aria-label': copy.submit, style: { background: 'transparent', border: 0, padding: 0, cursor: 'pointer' } },
      h('img', { alt: '', src: '/wp-content/uploads/2026/08/Frame-1984077401-1.svg' })
    )
  );
}
