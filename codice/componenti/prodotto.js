import {element, button, heading} from './dom.js';
import {createStack, ingredientImage} from './strati.js';
import {routes} from '../navigazione.js';

export function createProductView(product) {
  const node = element('section', 'product-view');
  node.dataset.product = product.id;
  const back = element('a', 'back-link', '← Tutti i panini');
  back.href = routes.category(product.categoryId);
  node.append(back, heading(product.name, product.description));
  const layout = element('div', 'layout');
  const visual = element('section', 'visual');
  visual.setAttribute('aria-label', 'Panino interattivo');
  const controls = element('div', 'view-controls');
  const status = element('p', 'view-label', 'Caricamento ingredienti…');
  status.setAttribute('role', 'status');
  const toggle = button('Scomponi il panino', 'toggle', () => {
    open = !open;
    if (!open) selected = null;
    render();
  });
  toggle.disabled = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', `strati-${product.id}`);
  const aside = element('aside', 'ingredients');
  aside.setAttribute('aria-label', 'Esplora gli ingredienti');
  aside.append(element('p', 'eyebrow', `${product.layers.length} STRATI DA SCOPRIRE`));
  const list = element('div', 'ingredient-list');
  const detail = element('div', 'detail');
  detail.setAttribute('aria-live', 'polite');
  detail.setAttribute('aria-atomic', 'true');
  const detailTitle = element('h2', '', product.name);
  const detailCopy = element('p', '', 'Tocca un ingrediente per metterlo in evidenza e scoprirne i dettagli.');
  detail.append(element('p', 'detail-kicker', 'IL PANINO'), detailTitle, detailCopy);
  let open = false;
  let selected = null;
  let destroyed = false;
  const stack = createStack(product, {interactive: true, onSelect: select});
  stack.node.id = `strati-${product.id}`;
  const choices = product.layers.map((layer, index) => {
    const choice = button('', 'ingredient-choice', () => select(layer.id));
    choice.disabled = true;
    choice.setAttribute('aria-pressed', 'false');
    choice.dataset.layer = layer.id;
    const thumb = element('span', 'thumb');
    thumb.append(ingredientImage(layer));
    choice.append(thumb, element('span', 'choice-name', layer.name),
      element('span', 'choice-number', String(index + 1).padStart(2, '0')));
    list.append(choice);
    return choice;
  });
  const error = element('p', 'load-error');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  controls.append(toggle, status);
  visual.append(controls, stack.node, error);
  aside.append(list, detail);
  layout.append(visual, aside);
  node.append(layout);

  function select(id) {selected = id; open = true; render();}
  function render() {
    if (destroyed) return;
    node.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Ricomponi il panino' : 'Scomponi il panino';
    status.textContent = open ? 'Vista scomposta' : 'Vista intera';
    choices.forEach((choice, index) => choice.setAttribute('aria-pressed', String(product.layers[index].id === selected)));
    const layer = product.layers.find(item => item.id === selected);
    detailTitle.textContent = layer ? layer.name : product.name;
    detailCopy.textContent = layer ? layer.description : 'Tocca un ingrediente per metterlo in evidenza e scoprirne i dettagli.';
    stack.update({open, selected});
  }
  stack.ready.then(() => {
    if (destroyed) return;
    toggle.disabled = false;
    choices.forEach(choice => {choice.disabled = false;});
    render();
  }).catch(failure => {
    if (destroyed) return;
    console.error(failure);
    error.hidden = false;
    error.textContent = 'Impossibile caricare le immagini di questo panino. Riprova ad aprire il prodotto.';
    status.textContent = 'Immagini non disponibili';
  });
  return {node, destroy() {destroyed = true; stack.destroy();}};
}
