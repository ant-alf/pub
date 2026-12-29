import {element} from './dom.js';

function graphemes(text) {
  return typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter('it', {granularity: 'grapheme'}).segment(text)].map(part => part.segment)
    : Array.from(text);
}

export function animatedText(tag, className, text, group) {
  const node = element(tag, className);
  node.dataset.text = text;
  // Assistive technology reads the full sentence, never individual animated letters.
  const accessible = element('span', 'visually-hidden', text);
  const visual = element('span', 'cascade-text');
  visual.setAttribute('aria-hidden', 'true');
  for (const token of text.split(/(\s+)/u)) {
    if (!token) continue;
    if (/^\s+$/u.test(token)) {visual.append(document.createTextNode(token)); continue;}
    const word = element('span', 'cascade-word');
    for (const char of graphemes(token)) {
      const letter = element('span', 'cascade-letter', char);
      letter.dataset.cascade = group;
      word.append(letter);
    }
    visual.append(word);
  }
  node.append(accessible, visual);
  return node;
}
