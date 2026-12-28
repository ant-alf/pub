export const routes = {
  home: () => '#/categorie',
  category: id => `#/categorie/${encodeURIComponent(id)}`,
  product: id => `#/panini/${encodeURIComponent(id)}`
};

export function parseRoute(hash) {
  if (!hash || hash === '#' || hash === '#/' || hash === routes.home()) return {view: 'categories'};
  const match = /^#\/(categorie|panini)\/([^/]+)$/.exec(hash);
  if (!match) return {view: 'missing'};
  try {
    return {view: match[1] === 'categorie' ? 'products' : 'product', id: decodeURIComponent(match[2])};
  } catch {
    return {view: 'missing'};
  }
}
