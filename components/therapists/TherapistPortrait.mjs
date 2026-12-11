import { createElement as h, Fragment } from 'react';

// Keep the original Elementor wrapper and whitespace while rendering the
// picture as React elements backed by editable, structured data.
export default function TherapistPortrait({ value }) {
  return h(Fragment, null, value.before, h('div', { className: 'elementor-shortcode' }, value.children.map((child, index) =>
    child.type === 'text'
      ? h(Fragment, { key: index }, child.value)
      : h('img', { key: index, loading: 'lazy', decoding: 'async', src: child.src, alt: child.alt, className: 'therapist-profile-img' })
  )), value.after);
}
