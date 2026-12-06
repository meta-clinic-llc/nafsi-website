// The empty sticky backdrop overflows the visible mobile header and otherwise
// intercepts taps on the article's Back to Articles link. It has no controls.
export function articleBackHitTargetCss(template) {
  const header = template === 'SinglePost1802' ? '1790' : template === 'SinglePost2384' ? '2397' : null;
  return header ? `@media(max-width:767px){.elementor-${header} .elementor-element-c259de5{pointer-events:none!important}}` : '';
}
