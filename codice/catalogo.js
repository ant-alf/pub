export const ingredientBase = new URL('../assets/ingredienti/', import.meta.url);

const fail = message => { throw new Error(`Catalogo: ${message}`); };
const positive = value => Number.isFinite(value) && value > 0;
const text = value => typeof value === 'string' && value.trim().length > 0;

function indexById(items, label) {
  if (!Array.isArray(items)) fail(`${label} deve essere una lista`);
  const index = new Map();
  for (const item of items) {
    if (!item || !text(item.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) fail(`ID non valido in ${label}`);
    if (index.has(item.id)) fail(`ID duplicato ${item.id} in ${label}`);
    index.set(item.id, item);
  }
  return index;
}

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export function createCatalog(input) {
  // Own the data: callers and viewers cannot accidentally share mutable compositions.
  const data = structuredClone(input);
  const categories = indexById(data.categories, 'categorie');
  const ingredients = indexById(data.ingredients, 'ingredienti');
  const products = indexById(data.products, 'panini');
  for (const category of categories.values()) {
    if (!text(category.name) || !text(category.description)) fail(`testi mancanti per ${category.id}`);
  }
  for (const ingredient of ingredients.values()) {
    if (!text(ingredient.name) || !text(ingredient.description)) fail(`testi mancanti per ${ingredient.id}`);
    if (!text(ingredient.filename) || !/^[a-zA-Z0-9_-]+\.(png|webp|avif|jpe?g)$/.test(ingredient.filename)) fail(`immagine non valida per ${ingredient.id}`);
    if (![ingredient.width, ingredient.height, ingredient.displayWidth, ingredient.stackAdvance].every(positive)) fail(`dimensioni non valide per ${ingredient.id}`);
    if (ingredient.displayWidth > 400) fail(`larghezza oltre la scena per ${ingredient.id}`);
    const b = ingredient.bounds;
    if (!Array.isArray(b) || b.length !== 4 || !b.every(Number.isInteger) ||
        b[0] < 0 || b[1] < 0 || b[2] < b[0] || b[3] < b[1] ||
        b[2] >= ingredient.width || b[3] >= ingredient.height) fail(`ritaglio non valido per ${ingredient.id}`);
  }
  for (const product of products.values()) {
    if (!categories.has(product.categoryId)) fail(`categoria sconosciuta in ${product.id}`);
    if (!text(product.name) || !text(product.description)) fail(`testi mancanti per ${product.id}`);
    if (!Array.isArray(product.ingredients) || !product.ingredients.length) fail(`composizione vuota in ${product.id}`);
    indexById(product.ingredients, `strati di ${product.id}`);
    for (const layer of product.ingredients) {
      if (!ingredients.has(layer.ingredientId)) fail(`ingrediente sconosciuto ${layer.ingredientId} in ${product.id}`);
      for (const field of ['displayWidth', 'stackAdvance']) {
        if (layer[field] !== undefined && !positive(layer[field])) fail(`${field} non valido in ${product.id}`);
      }
      if (layer.displayWidth > 400) fail(`larghezza oltre la scena in ${product.id}`);
    }
  }
  freeze(data);
  return Object.freeze({
    categories: data.categories,
    category: id => categories.get(id),
    product: id => products.get(id),
    productsIn: categoryId => data.products.filter(product => product.categoryId === categoryId),
    resolveProduct(id) {
      const product = products.get(id);
      if (!product) return null;
      return {
        ...structuredClone(product),
        layers: product.ingredients.map(layer => {
          const ingredient = structuredClone(ingredients.get(layer.ingredientId));
          return {...ingredient, ...structuredClone(layer),
            imageUrl: new URL(ingredient.filename, ingredientBase).href};
        })
      };
    }
  });
}

export async function loadCatalog() {
  const files = ['categorie', 'ingredienti', 'panini'];
  const [categories, ingredients, products] = await Promise.all(files.map(async file => {
    const response = await fetch(new URL(`../dati/${file}.json`, import.meta.url));
    if (!response.ok) throw new Error(`Impossibile caricare ${file} (${response.status})`);
    return response.json();
  }));
  return createCatalog({categories, ingredients, products});
}
