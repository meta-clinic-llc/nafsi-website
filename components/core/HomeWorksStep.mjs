import {createElement as h} from 'react';
import {worksIds, validateWorksCopy} from '../../lib/home-works.mjs';

export default function HomeWorksStep({copy, variant, step}) {
  if (![0, 1].includes(variant) || !Number.isInteger(step) || step < 0 || step > 3) throw Error('Invalid homepage step selection');
  validateWorksCopy(copy);
  const id = worksIds[variant][step];
  const {title, description} = copy[step];
  return h('div', {className: `elementor-element elementor-element-${id} elementor-widget__width-inherit elementor-widget elementor-widget-icon-box`, 'data-id': id, 'data-element_type': 'widget', 'data-e-type': 'widget', 'data-widget_type': 'icon-box.default'}, ' ',
    h('div', {className: 'elementor-icon-box-wrapper'}, ' ',
      h('div', {className: 'elementor-icon-box-content'}, ' ',
        h('h3', {className: 'elementor-icon-box-title'}, ' ', h('span', null, title), ' '), ' ',
        h('p', {className: 'elementor-icon-box-description'}, description), ' '), ' '), ' ');
}
