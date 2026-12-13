// Repair two legacy theme/plugin bugs without changing the rendered markup.
// These files are mirrored from WordPress, so the fixes must also be applied
// when the mirror is refreshed.
const patches = {
  '/wp-content/themes/astra/assets/js/minified/frontend.min.js': [
    ['a[href*="#"]:not([href="#"])', 'a[href*="#"]:not([href^="#elementor-action"]):not([href="#"])'],
  ],
  '/wp-content/plugins/elementor-pro/assets/js/elements-handlers.min.js': [
    ['i=n.entrance_animation_duration.size', 'i=n.entrance_animation_duration?.size??1'],
    ['o=i?n.entrance_animation_duration.size:0', 'o=i?(n.entrance_animation_duration?.size??1):0'],
    ['setTimeout(()=>{e==null||e.focus()},t)', 'setTimeout(()=>{e==null||e.focus({preventScroll:this.config.modalType==="popup"})},t)'],
  ],
};

export function patchLegacyAsset(path, source) {
  for (const [before, after] of patches[path] ?? []) {
    const oldCount = source.split(before).length - 1;
    const newCount = source.split(after).length - 1;
    if (newCount === 1 && oldCount === 0) continue;
    if (oldCount !== 1 || newCount !== 0) throw new Error(`Cannot safely patch legacy asset ${path}; upstream code changed`);
    source = source.replace(before, after);
  }
  return source;
}
