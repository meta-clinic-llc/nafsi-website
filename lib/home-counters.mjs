// The two responsive homepage layouts show the same statistics with separate widget IDs.
export const counterIds = [
  ['eedf641', 'e32b70c', '9f7daf9'],
  ['b28841e', 'aa3a850', '8af8472'],
];
export function validateCounterCopy(copy) {
  if (!Array.isArray(copy) || copy.length !== 3) throw Error('Invalid homepage counters');
  for (const item of copy) {
    if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).sort().join(',') !== 'suffix,title,value' || typeof item.title !== 'string' || typeof item.suffix !== 'string' || !/^[0-9]+$/.test(item.value)) throw Error('Invalid homepage counter');
  }
}
