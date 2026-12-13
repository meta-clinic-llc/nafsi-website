import {createElement as h} from 'react';
import {counterIds, validateCounterCopy} from '../../lib/home-counters.mjs';

export default function HomeCounter({copy, variant, index}) {
  if (![0, 1].includes(variant) || !Number.isInteger(index) || index < 0 || index > 2) throw Error('Invalid homepage counter selection');
  validateCounterCopy(copy);
  const id = counterIds[variant][index];
  const {title, value, suffix} = copy[index];
  return h('div', {className: `elementor-element elementor-element-${id} elementor-widget elementor-widget-counter`, 'data-id': id, 'data-element_type': 'widget', 'data-e-type': 'widget', 'data-widget_type': 'counter.default'}, ' ',
    h('div', {className: 'elementor-counter'}, ' ',
      h('div', {className: 'elementor-counter-title'}, title), ' ',
      h('div', {className: 'elementor-counter-number-wrapper'}, ' ',
        h('span', {className: 'elementor-counter-number-prefix'}), ' ',
        h('span', {className: 'elementor-counter-number', 'data-duration': '2000', 'data-to-value': value, 'data-from-value': value, 'data-delimiter': ','}, Number(value).toLocaleString('en-US')), ' ',
        h('span', {className: 'elementor-counter-number-suffix'}, suffix), ' '), ' '), ' ');
}
