export function element(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function heading(title, description) {
  const header = element('header', 'intro');
  const h1 = element('h1', '', title);
  h1.tabIndex = -1;
  h1.append(element('span', '', '.'));
  header.append(h1, element('p', 'subtitle', description));
  return header;
}

export function button(text, className, onClick) {
  const node = element('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}
