// The empty sticky backdrop overflows the visible mobile header and otherwise
// intercepts taps on the article's Back to Articles link. It has no controls.
export function articleBackHitTargetCss(template) {
  return template === 'SinglePost1802'
    ? '@media(max-width:767px){.elementor-1790 .elementor-element-c259de5{pointer-events:none!important}}'
    : '';
}
