import React from 'react';
import labels from './filter-labels.mjs';
const h = React.createElement;
export default function DirectoryFilterChips({ filters = {}, locale = 'en' }) {
  return Object.entries(filters).flatMap(([key, values]) => values.map(value =>
    h('span', { className:'active-filter-chip filter-chip', key:key + ':' + value, style:locale === 'ar'
      ? {display:'inline-flex',alignItems:'center',gap:6,padding:'6px 10px',borderRadius:20,background:'#f3f3f3',fontSize:12,color:'#333'}
      : {display:'inline-flex',alignItems:'center',padding:'6px 12px',borderRadius:20,background:'#e0f7f7',border:'1px solid #afeeee',fontSize:12,color:'#008080',margin:4} },
      labels[locale]?.[key]?.[value] ?? value,
      h('button', { type:'button', className:'remove-chip', 'data-filter-key':key, 'data-filter-value':value,
        'aria-label': (locale === 'ar' ? 'إزالة فلتر ' : 'Remove filter ') + (labels[locale]?.[key]?.[value] ?? value),
        style:{background:'none',border:0,padding:0,margin:0,cursor:'pointer',fontSize:16,lineHeight:1,color:'#a6a8a9'} }, '×'))));
}
