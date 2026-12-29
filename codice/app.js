import {loadCatalog} from './catalogo.js';
import {parseRoute, routes} from './navigazione.js';
import {element, button, heading} from './componenti/dom.js';
import {createCategoryView, createProductList, renderBreadcrumb} from './componenti/menu.js';
import {createProductGallery} from './componenti/galleria.js';

const app = document.getElementById('app');
const breadcrumb = document.getElementById('breadcrumb');
let catalog;
let currentView;
const navigate = hash => {window.location.hash = hash;};

function showRoute(moveFocus = false) {
  if (!catalog) return;
  currentView?.destroy();
  const route = parseRoute(window.location.hash);
  let crumbs;
  let title = 'Menù';
  if (route.view === 'categories') {
    currentView = createCategoryView(catalog, navigate);
    crumbs = [{name: 'Categorie'}];
  } else if (route.view === 'products' && catalog.category(route.id)) {
    const category = catalog.category(route.id);
    currentView = createProductList(catalog, category, navigate);
    title = category.name;
    crumbs = [{name: 'Categorie', href: routes.home()}, {name: category.name}];
  } else if (route.view === 'product' && catalog.product(route.id)) {
    const product = catalog.resolveProduct(route.id);
    const category = catalog.category(product.categoryId);
    const products = catalog.productsIn(product.categoryId).map(item => catalog.resolveProduct(item.id));
    currentView = createProductGallery(products, product.id, selected => {
      // Keep the gallery mounted while swiping; direct links still reflect the active product.
      history.replaceState(history.state, '', routes.product(selected.id));
      document.title = `${selected.name} — Ingredienti da scoprire`;
      renderBreadcrumb(breadcrumb, [{name: 'Categorie', href: routes.home()},
        {name: category.name, href: routes.category(category.id)}, {name: selected.name}]);
    });
    title = product.name;
    crumbs = [{name: 'Categorie', href: routes.home()},
      {name: category.name, href: routes.category(category.id)}, {name: product.name}];
  } else {
    const node = element('section');
    node.append(heading('Pagina non trovata', 'Questo elemento non è presente nel menù.'),
      button('Vai alle categorie', 'toggle', () => navigate(routes.home())));
    currentView = {node, destroy() {}};
    title = 'Pagina non trovata';
    crumbs = [{name: 'Categorie', href: routes.home()}, {name: title}];
  }
  renderBreadcrumb(breadcrumb, crumbs);
  app.replaceChildren(currentView.node);
  app.setAttribute('aria-busy', 'false');
  document.title = `${title} — Ingredienti da scoprire`;
  if (moveFocus) {
    window.scrollTo({top: 0, behavior: 'instant'});
    if (currentView.focus) currentView.focus();
    else currentView.node.querySelector('h1')?.focus({preventScroll: true});
  }
}

async function start() {
  app.setAttribute('aria-busy', 'true');
  app.replaceChildren(element('p', 'subtitle', 'Caricamento del menù…'));
  try {
    catalog = await loadCatalog();
    showRoute();
  } catch (failure) {
    console.error(failure);
    app.setAttribute('aria-busy', 'false');
    const message = element('p', 'load-error', 'Il menù non è disponibile. Controlla la connessione e riprova.');
    message.setAttribute('role', 'alert');
    app.replaceChildren(heading('Ci riproviamo?', 'Non siamo riusciti a caricare il menù.'),
      message, button('Riprova', 'toggle', start));
  }
}

window.addEventListener('hashchange', () => showRoute(true));
start();
