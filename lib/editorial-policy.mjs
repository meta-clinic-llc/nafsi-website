const withheldSentences = [
  'A recent UAE study shows 68% of young adults experience persistent anxiety from feeling they’re missing important experiences.',
  'وفقًا لدراسة حديثة في الإمارات، يعاني 68% من الشباب من قلق مستمر بسبب شعورهم بأنهم يفوّتون تجارب مهمة.',
  '62% considering therapy a “luxury”',
  '45% fearing social judgment',
  '62% من الشباب يعتبرون العلاج “رفاهية”',
  '45% يخشون الأحكام الاجتماعية',
];

export function reviewedText(value) {
  let result = value;
  for (const sentence of withheldSentences) result = result.replaceAll(sentence, '');
  result = result.replace(/A recent UAE study shows 68%[^.]*?(?:…|$)/g, '').replace(/وفقًا لدراسة حديثة في الإمارات، يعاني 68%[^.]*?(?:…|$)/g, '');
  return result.replaceAll('the UAE’s first fully licensed online therapy and mental health platform', 'the online therapy and mental health platform');
}

export function reviewedBlocks(blocks) {
  return blocks.flatMap(node => {
    if (Object.hasOwn(node, 'text')) return [{ ...node, text: reviewedText(node.text) }];
    const children = reviewedBlocks(node.children || []);
    const hasContent = children.some(child => Object.hasOwn(child, 'text') ? child.text.trim() : true);
    return !hasContent && ['li', 'p', 'ul', 'ol'].includes(node.tag) ? [] : [{ ...node, children }];
  });
}
