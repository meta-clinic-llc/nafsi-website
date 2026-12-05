// WordPress currently returns 404 for these four Arabic filter icons. Use the
// corresponding icons from the English filter, retaining the original layout.
// This transformation applies only to the Arabic filter popup (Elementor 2188).
export const ARABIC_FILTER_ICONS = [
  ['Icon-Stroke-7.png', 'Icon-Stroke-16.svg', ' نوع الجلسة'],
  ['Vector-22.png', 'Vector-33.svg', ' نوع الأخصائي'],
  ['Icon-Stroke-8.png', 'Icon-Stroke-18.svg', ' التخصصات'],
  ['Icon-Stroke-9.png', 'Icon-Stroke-19.svg', ' اللغة'],
].map(([oldName, newName, label]) => ({
  old: `/wp-content/uploads/2025/04/${oldName}`,
  replacement: `/wp-content/uploads/2026/09/${newName}`,
  label,
}));

export function fixArabicFilterIcons(source) {
  if (!source.includes('data-elementor-id={"2188"}')) return source;
  const counts = ARABIC_FILTER_ICONS.map(({ old, replacement }) => [
    source.split(old).length - 1,
    source.split(replacement).length - 1,
  ]);
  const original = counts.every(([old, replacement]) => old === 1 && replacement === 0);
  const fixed = counts.every(([old, replacement]) => old === 0 && replacement === 1);
  if (!original && !fixed) throw new Error('Unexpected Arabic filter icons; refusing partial replacement');
  for (const icon of ARABIC_FILTER_ICONS) {
    const path = original ? icon.old : icon.replacement;
    const start = source.indexOf(path);
    const labelPosition = source.indexOf(JSON.stringify(icon.label), start);
    // Verify the icon belongs to the expected heading, not a later section.
    if (labelPosition < 0 || labelPosition - start > 150 || source.slice(start, labelPosition).includes('</h4>')) {
      throw new Error(`Unexpected Arabic filter heading for ${icon.label}`);
    }
  }
  return original ? ARABIC_FILTER_ICONS.reduce((s, icon) => s.replace(icon.old, icon.replacement), source) : source;
}
