import {element, button, heading} from './dom.js';
import {createStack} from './strati.js';
import {routes} from '../navigazione.js';

function preview(product) {
  const holder = element('div', 'card-preview');
  if (!product) return {node: holder, destroy() {}};
  const stack = createStack(product);
  let destroyed = false;
  holder.append(stack.node);
  stack.ready.catch(() => {
    if (!destroyed) holder.replaceChildren(element('p', 'preview-error', 'Anteprima non disponibile'));
  });
  return {node: holder, destroy() {destroyed = true; stack.destroy();}};
}

function createCard({name, description, eyebrow, action, onClick, product}) {
  const card = element('article', 'menu-card');
  const image = preview(product);
  const body = element('div', 'menu-card-body');
  const title = element('h2', '', name);
  const actionButton = button(action, 'toggle', onClick);
  actionButton.setAttribute('aria-label', `${action}: ${name}`);
  body.append(element('p', 'eyebrow', eyebrow), title,
    element('p', 'card-description', description), actionButton);
  card.append(image.node, body);
  return {node: card, destroy: image.destroy};
}

export function createCategoryView(catalog, navigate) {
  const node = element('section', 'category-view');
  node.append(heading('Esempio per POMPEI-CENTRALE', "Clicca nella sezione panini del menù (l'unica disponibile), e scegli il tuo panino"));
  node.append(element('p', 'section-label', 'Scegli una categoria'));
  const grid = element('div', 'menu-grid category-grid');
  const cards = catalog.categories.map(category => {
    const products = catalog.productsIn(category.id);
    const card = createCard({name: category.name, description: category.description,
      eyebrow: `${products.length} ${products.length === 1 ? 'PRODOTTO' : 'PRODOTTI'}`,
      action: 'Esplora', onClick: () => navigate(routes.category(category.id)),
      product: products.length ? catalog.resolveProduct(products[0].id) : null});
    grid.append(card.node);
    return card;
  });
  node.append(grid);
  if (!cards.length) node.append(element('p', 'subtitle', 'Il menù sarà disponibile a breve.'));
  return {node, destroy() {cards.forEach(card => card.destroy());}};
}

export function createProductList(catalog, category, navigate) {
  const node = element('section', 'product-list-view');
  const back = element('a', 'back-link', '← Tutte le categorie');
  back.href = routes.home();
  node.append(back, heading(category.name, category.description));
  const grid = element('div', 'menu-grid');
  const cards = catalog.productsIn(category.id).map((product, index) => {
    const card = createCard({name: product.name, description: product.description,
      eyebrow: `PANINO ${String(index + 1).padStart(2, '0')}`,
      action: 'Scopri il panino', onClick: () => navigate(routes.product(product.id)),
      product: catalog.resolveProduct(product.id)});
    card.node.dataset.product = product.id;
    grid.append(card.node);
    return card;
  });
  node.append(grid);
  if (!cards.length) node.append(element('p', 'subtitle', 'I prodotti di questa categoria saranno disponibili a breve.'));
  return {node, destroy() {cards.forEach(card => card.destroy());}};
}

export function renderBreadcrumb(container, items) {
  const list = element('ol');
  for (const item of items) {
    const li = element('li');
    if (item.href) {
      const link = element('a', '', item.name);
      link.href = item.href;
      li.append(link);
    } else {
      const current = element('span', '', item.name);
      current.setAttribute('aria-current', 'page');
      li.append(current);
    }
    list.append(li);
  }
  container.replaceChildren(list);
}
