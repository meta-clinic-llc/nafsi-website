import { createElement as h, Fragment } from 'react';

// Render editable name and role fields with the original Elementor markup.
export default function ArabicProfileHeading({ value, type }) {
  const inner = type === 'role'
    ? h('p', null, '\u00a0', h('code', { 'data-start': value.start, 'data-end': value.end }, value.text))
    : h(type, { className: 'elementor-heading-title elementor-size-default' }, value.text);
  return h(Fragment, null, value.before, inner, value.after);
}
