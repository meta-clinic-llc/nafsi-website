// The two homepage layouts show the same four steps with different Elementor IDs.
export const worksIds = [
  ['d5977de', 'eeb7cb4', 'e9ca70a', '64aba3e'],
  ['de8eba8', '0b26ae1', 'd34bc3d', '8014497'],
];
export function validateWorksCopy(copy) {
  if (!Array.isArray(copy) || copy.length !== 4) throw Error('Invalid homepage steps');
  for (const item of copy) {
    if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).sort().join(',') !== 'description,title' || typeof item.title !== 'string' || typeof item.description !== 'string') throw Error('Invalid homepage step');
  }
}
