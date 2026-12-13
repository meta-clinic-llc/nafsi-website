import { createElement as h } from 'react';

// The wrappers retain the existing theme selectors while this section is
// migrated. Content itself is plain, language-specific data.
const widget = (id, type, extra = '') => ({
  className: `elementor-element elementor-element-${id}${extra} elementor-widget elementor-widget-${type === 'heading.default' ? 'heading' : 'text-editor'}`,
  'data-id': id,
  'data-element_type': 'widget',
  'data-e-type': 'widget',
  'data-widget_type': type,
});
const fieldDefinitions = {
  heading: { id: { en: '97591cf', ar: '9a04cc0' }, type: 'heading.default' },
  tagline: { id: '9e489c7', type: 'text-editor.default' },
  desktop: { id: 'a3003ee', type: 'text-editor.default', extra: ' elementor-hidden-mobile' },
  mobile: { id: '57f625e', type: 'text-editor.default', extra: ' elementor-hidden-desktop elementor-hidden-tablet' },
  trusted: { id: 'a476aeb', type: 'heading.default' },
};
export const careFields = fieldDefinitions;

export default function HomeCareCopy({ locale, field, copy }) {
  const definition = fieldDefinitions[field];
  if (!definition || !['en', 'ar'].includes(locale)) throw Error('Unknown homepage care field');
  const id = typeof definition.id === 'string' ? definition.id : definition.id[locale];
  const attrs = widget(id, definition.type, definition.extra);
  const paragraphs = copy[field];
  if (!Array.isArray(paragraphs) || !paragraphs.length || paragraphs.some(p => !Array.isArray(p) || !p.length || p.some(part => typeof part !== 'string' && part !== null))) {
    throw Error('Invalid homepage care copy');
  }
  const tag = definition.type === 'heading.default' ? 'h2' : 'p';
  return h('div', attrs, ' ', ...paragraphs.map((parts, index) => h(tag,
    tag === 'h2' ? { key: index, className: 'elementor-heading-title elementor-size-default' } : { key: index },
    ...parts.map((part, partIndex) => part === null ? h('br', { key: partIndex }) : part),
  )), ' ');
}
