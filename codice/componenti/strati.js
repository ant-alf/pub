import {element, button} from './dom.js';
import {measureStack} from './geometria.js';

const imageLoads = new Map();
function preload(src) {
  if (!imageLoads.has(src)) {
    const image = new Image();
    image.src = src;
    imageLoads.set(src, image.decode().catch(error => {imageLoads.delete(src); throw error;}));
  }
  return imageLoads.get(src);
}

export function ingredientImage(layer, cropped = false) {
  const image = new Image();
  image.src = layer.imageUrl;
  image.alt = '';
  image.draggable = false;
  if (!cropped) return image;
  const [x0, y0, x1, y1] = layer.bounds;
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  const viewport = element('span', 'asset-viewport');
  viewport.style.aspectRatio = `${width} / ${height}`;
  image.style.width = `${layer.width / width * 100}%`;
  image.style.left = `${-x0 / width * 100}%`;
  image.style.top = `${-y0 / height * 100}%`;
  viewport.append(image);
  return viewport;
}

export function createStack(product, {interactive = false, onSelect = () => {}} = {}) {
  const node = element('div', interactive ? 'stage' : 'stage stage-preview');
  node.setAttribute('role', interactive ? 'group' : 'img');
  node.setAttribute('aria-label', interactive ? `Strati di ${product.name}` : product.name);
  let destroyed = false;
  let expanded = false;
  let selection = null;
  let lastWidth = 0;
  const layers = product.layers.map(layer => {
    const wrapper = interactive ? button('', 'layer', () => onSelect(layer.id)) : element('div', 'layer');
    if (interactive) {
      wrapper.setAttribute('aria-label', `Esplora ${layer.name}`);
      wrapper.setAttribute('aria-pressed', 'false');
      wrapper.disabled = true;
    } else wrapper.setAttribute('aria-hidden', 'true');
    wrapper.dataset.layer = layer.id;
    wrapper.append(ingredientImage(layer, true));
    node.append(wrapper);
    return wrapper;
  });

  function render() {
    if (destroyed) return;
    const width = node.getBoundingClientRect().width;
    if (!width) return;
    lastWidth = width;
    const scale = width / 400;
    const geometry = measureStack(product.layers, expanded);
    node.style.height = `${geometry.height * scale}px`;
    geometry.positions.forEach((position, index) => {
      const layer = layers[index];
      layer.style.top = `${position.top * scale}px`;
      layer.style.left = `${position.left * scale}px`;
      layer.style.width = `${position.width * scale}px`;
      layer.style.zIndex = String(layers.length - index);
      if (interactive) layer.setAttribute('aria-pressed', String(product.layers[index].id === selection));
    });
  }
  const resize = new ResizeObserver(() => {
    if (node.getBoundingClientRect().width !== lastWidth) render();
  });
  resize.observe(node);
  const ready = Promise.all(product.layers.map(layer => preload(layer.imageUrl))).then(() => {
    if (destroyed) return;
    if (interactive) layers.forEach(layer => {layer.disabled = false;});
    render();
  });
  return {node, ready,
    update({open, selected}) {expanded = open; selection = selected; render();},
    destroy() {destroyed = true; resize.disconnect();}
  };
}
