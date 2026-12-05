import { createElement as h, Fragment } from 'react';
import { heroCopy } from '../../content/home-hero.mjs';

// The existing responsive CSS and animation selectors are retained so this
// small, data-backed section does not change the site's presentation.
export default function HomeHeroIntro({ locale, mobile = false }) {
  const copy = heroCopy[locale];
  if (!copy) throw new Error(`Unsupported home locale: ${locale}`);
  const iconId = mobile ? '0d6833b' : 'e87462a';
  const textId = mobile ? '3b8e82d' : 'b0c3a7a';
  const position = mobile
    ? 'elementor-position-inline-start elementor-mobile-position-inline-start elementor-view-default'
    : 'elementor-position-inline-start elementor-view-default elementor-mobile-position-block-start';
  const availability = `\n\t\t\t\t\t\t\t${copy.availability}${locale === 'ar' && mobile ? ' ' : ''}\t\t\t\t\t\t`;
  return h(Fragment, null,
    h('div', {
      className: `elementor-element elementor-element-${iconId} ${position} elementor-invisible elementor-widget elementor-widget-icon-box`,
      'data-id': iconId, 'data-element_type': 'widget', 'data-e-type': 'widget',
      'data-settings': '{"_animation":"fadeIn"}', 'data-widget_type': 'icon-box.default',
    }, ' ', h('div', { className: 'elementor-icon-box-wrapper' }, ' ',
      h('div', { className: 'elementor-icon-box-icon' }, ' ',
        h('span', { className: 'elementor-icon' }, ' ',
          h('svg', { 'aria-hidden': 'true', className: 'e-font-icon-svg e-fas-circle', viewBox: '0 0 512 512', xmlns: 'http://www.w3.org/2000/svg' },
            h('path', { d: 'M256 8C119 8 8 119 8 256s111 248 248 248 248-111 248-248S393 8 256 8z' })), ' '), ' '), ' ',
      h('div', { className: 'elementor-icon-box-content' }, ' ',
        h('h3', { className: 'elementor-icon-box-title' }, ' ', h('span', null, availability), ' '), ' '), ' '), ' '),
    ' ',
    h('div', {
      className: `elementor-element elementor-element-${textId} elementor-widget elementor-widget-text-editor`,
      'data-id': textId, 'data-element_type': 'widget', 'data-e-type': 'widget', 'data-widget_type': 'text-editor.default',
    }, ' ', h('p', null, copy.description), ' '));
}
