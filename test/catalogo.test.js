import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {createCatalog} from '../codice/catalogo.js';
import {measureStack} from '../codice/componenti/geometria.js';
import {parseRoute, routes} from '../codice/navigazione.js';

async function fixture() {
  const [categories, ingredients, products] = await Promise.all(['categorie', 'ingredienti', 'panini']
    .map(name => readFile(new URL(`../dati/${name}.json`, import.meta.url), 'utf8').then(JSON.parse)));
  return {categories, ingredients, products};
}

test('il menù reale contiene due prodotti distinti con la stessa composizione iniziale', async () => {
  const catalog = createCatalog(await fixture());
  const products = catalog.productsIn('panini');
  assert.equal(products.length, 2);
  assert.notEqual(products[0].id, products[1].id);
  assert.deepEqual(products[0].ingredients, products[1].ingredients);
  assert.notEqual(products[0].ingredients, products[1].ingredients);
  for (const product of products) {
    for (const layer of catalog.resolveProduct(product.id).layers) await access(new URL(layer.imageUrl));
  }
});

test('rimuovere, riordinare o personalizzare uno strato del primo non modifica il secondo', async () => {
  const data = await fixture();
  const originalSecond = structuredClone(data.products[1]);
  data.products[0].ingredients.splice(2, 1);
  data.products[0].ingredients.reverse();
  data.products[0].ingredients[0].displayWidth = 300;
  const catalog = createCatalog(data);
  const first = catalog.resolveProduct(data.products[0].id);
  const second = catalog.resolveProduct(data.products[1].id);
  assert.equal(first.layers.length, 5);
  assert.equal(second.layers.length, 6);
  assert.deepEqual(catalog.product(originalSecond.id), originalSecond);
  assert.equal(first.layers[0].ingredientId, 'pane-inferiore');
  assert.equal(first.layers[0].displayWidth, 300);
  assert.equal(second.layers.at(-1).displayWidth, 340);
  // Even a view mutating its own resolved copy cannot contaminate another view.
  first.layers[0].bounds[0] = 0;
  first.ingredients.length = 0;
  assert.notEqual(catalog.resolveProduct(data.products[0].id).layers[0].bounds[0], 0);
  assert.equal(catalog.resolveProduct(data.products[1].id).ingredients.length, 6);
  assert.throws(() => catalog.product(originalSecond.id).ingredients.pop(), TypeError);
});

test('nuovo prodotto e ingrediente ripetuto funzionano aggiornando solo i dati', async () => {
  const data = await fixture();
  data.products.push({...structuredClone(data.products[0]), id: 'doppio-cheddar', name: 'Doppio cheddar'});
  data.products[2].ingredients.splice(4, 0, {id: 'formaggio-extra', ingredientId: 'cheddar', stackAdvance: 22});
  const catalog = createCatalog(data);
  const product = catalog.resolveProduct('doppio-cheddar');
  assert.equal(catalog.productsIn('panini').length, 3);
  assert.equal(product.layers.length, 7);
  assert.equal(new Set(product.layers.map(layer => layer.id)).size, 7);
  assert.notEqual(product.layers[3], product.layers[4]);
  for (const open of [false, true]) {
    const layout = measureStack(product.layers, open);
    assert.equal(layout.positions.length, 7);
    for (const item of layout.positions) {
      assert.ok(item.top >= 0 && item.left >= 0);
      assert.ok(item.top + item.height < layout.height);
    }
    if (open) layout.positions.slice(1).forEach((item, index) => {
      const previous = layout.positions[index];
      assert.ok(item.top > previous.top + previous.height);
    });
  }
});

test('composizioni corte e ingredienti nuovi non richiedono indici fissi', async () => {
  const data = await fixture();
  data.ingredients.push({...structuredClone(data.ingredients[3]), id: 'cheddar-dolce', name: 'Cheddar dolce'});
  data.products[1].ingredients = [{id: 'unico', ingredientId: 'cheddar-dolce'}];
  const product = createCatalog(data).resolveProduct(data.products[1].id);
  assert.equal(product.layers[0].name, 'Cheddar dolce');
  const layout = measureStack(product.layers);
  assert.equal(layout.positions.length, 1);
  assert.ok(Number.isFinite(layout.height));
});

test('dati incoerenti producono un errore esplicito prima del rendering', async () => {
  const cases = [
    [data => {data.products[1].id = data.products[0].id;}, /duplicato/],
    [data => {data.products[0].categoryId = 'assente';}, /categoria sconosciuta/],
    [data => {data.products[0].ingredients[0].ingredientId = 'assente';}, /ingrediente sconosciuto/],
    [data => {data.products[0].ingredients[1].id = data.products[0].ingredients[0].id;}, /duplicato/],
    [data => {data.products[0].ingredients = [];}, /composizione vuota/],
    [data => {data.ingredients[0].bounds[2] = 9999;}, /ritaglio non valido/]
  ];
  for (const [change, expected] of cases) {
    const data = await fixture(); change(data);
    assert.throws(() => createCatalog(data), expected);
  }
});

test('route dirette, categorie, prodotti e indirizzi non validi', () => {
  assert.deepEqual(parseRoute(''), {view: 'categories'});
  assert.deepEqual(parseRoute(routes.home()), {view: 'categories'});
  assert.deepEqual(parseRoute(routes.category('panini')), {view: 'products', id: 'panini'});
  assert.deepEqual(parseRoute(routes.product('il-classico-2')), {view: 'product', id: 'il-classico-2'});
  assert.deepEqual(parseRoute('#/panini/%E0%A4%A'), {view: 'missing'});
  assert.deepEqual(parseRoute('#/indirizzo-inesistente'), {view: 'missing'});
});

test('entrypoint, moduli, cataloghi e immagini restano sotto il prefisso GitHub Pages', async () => {
  const root = new URL('../', import.meta.url);
  const site = 'https://example.github.io/pub/';
  const visited = new Set();
  async function check(relative) {
    if (visited.has(relative)) return;
    visited.add(relative);
    await access(new URL(relative, root));
    if (!relative.endsWith('.js')) return;
    const source = await readFile(new URL(relative, root), 'utf8');
    for (const match of source.matchAll(/from ['"]([^'"]+)['"]/g)) {
      const dependency = new URL(match[1], new URL(relative, site));
      assert.ok(dependency.href.startsWith(site));
      await check(dependency.href.slice(site.length));
    }
  }
  const html = await readFile(new URL('index.html', root), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="(\.\/[^\"]+)"/g)) await check(match[1].slice(2));
  for (const name of ['categorie', 'ingredienti', 'panini']) {
    const url = new URL(`../dati/${name}.json`, `${site}codice/catalogo.js`);
    assert.ok(url.href.startsWith(site));
    await check(url.href.slice(site.length));
  }
  for (const ingredient of (await fixture()).ingredients) await check(`assets/ingredienti/${ingredient.filename}`);
});
