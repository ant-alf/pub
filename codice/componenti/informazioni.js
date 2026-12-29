import {element, button} from './dom.js';
import {ingredientImage} from './strati.js';
import {animatedText} from './testo.js';

export function createProductInfo(product, {onSelect, state}) {
  const node = element('div', 'product-info-content');
  node.dataset.product = product.id;
  const header = element('header', 'intro product-intro');
  const title = animatedText('h1', 'product-name', product.name, 'title');
  title.tabIndex = -1;
  const description = animatedText('p', 'subtitle product-description', product.description, 'description');
  header.append(title, description);
  const ingredients = element('section', 'ingredients');
  ingredients.setAttribute('aria-label', 'Esplora gli ingredienti');
  const count = element('p', 'eyebrow', `${product.layers.length} STRATI DA SCOPRIRE`);
  count.dataset.cascade = 'ingredients';
  const list = element('div', 'ingredient-list');
  const detail = element('div', 'detail');
  detail.dataset.cascade = 'detail';
  detail.setAttribute('aria-live', 'polite');
  detail.setAttribute('aria-atomic', 'true');
  const detailTitle = element('h2', '', product.name);
  const detailCopy = element('p', '', 'Tocca un ingrediente per metterlo in evidenza e scoprirne i dettagli.');
  detail.append(element('p', 'detail-kicker', 'INGREDIENTI'), detailTitle, detailCopy);
  const choices = product.layers.map((layer, index) => {
    const choice = button('', 'ingredient-choice', () => onSelect(layer.id));
    choice.dataset.cascade = 'ingredients';
    choice.dataset.layer = layer.id;
    choice.setAttribute('aria-pressed', 'false');
    const thumb = element('span', 'thumb');
    thumb.append(ingredientImage(layer));
    choice.append(thumb, element('span', 'choice-name', layer.name),
      element('span', 'choice-number', String(index + 1).padStart(2, '0')));
    list.append(choice);
    return choice;
  });
  ingredients.append(count, list, detail);
  node.append(header, ingredients);
  function update(next) {
    choices.forEach((choice, index) => {
      choice.disabled = !next.ready;
      choice.setAttribute('aria-pressed', String(product.layers[index].id === next.selected));
    });
    const selected = product.layers.find(layer => layer.id === next.selected);
    detailTitle.textContent = selected ? selected.name : product.name;
    detailCopy.textContent = selected ? selected.description : 'Tocca un ingrediente per metterlo in evidenza e scoprirne i dettagli.';
  }
  update(state);
  return {node, update, focus() {title.focus({preventScroll: true});}, destroy() {}};
}
