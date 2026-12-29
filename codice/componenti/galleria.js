import {element, button} from './dom.js';
import {createProductView} from './prodotto.js';
import {nearestSlide, swipeTarget} from './scorrimento.js';

export function createProductGallery(products, initialId, onChange) {
  const node = element('section', 'product-gallery');
  node.setAttribute('aria-label', 'Esplora i panini');
  node.setAttribute('aria-roledescription', 'carosello');
  let index = Math.max(0, products.findIndex(product => product.id === initialId));
  let destroyed = false;
  let moving = false;
  let settleTimer;
  let frame;
  let mouse = null;
  let touchActive = false;
  let suppressClick = false;
  let width = 0;
  const abort = new AbortController();
  const listen = (target, type, listener, options = {}) =>
    target.addEventListener(type, listener, {...options, signal: abort.signal});
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toolbar = element('div', 'gallery-toolbar');
  const counter = element('p', 'gallery-counter');
  const navigation = element('div', 'gallery-navigation');
  navigation.setAttribute('aria-label', 'Cambia panino');
  const previous = button('←', 'gallery-arrow', () => go(index - 1));
  previous.setAttribute('aria-label', 'Panino precedente');
  const next = button('→', 'gallery-arrow', () => go(index + 1));
  next.setAttribute('aria-label', 'Panino successivo');
  const dots = element('div', 'gallery-dots');
  const announcer = element('p', 'visually-hidden');
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-atomic', 'true');
  const viewport = element('div', 'gallery-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', 'Scorri orizzontalmente per cambiare panino');
  const views = products.map((product, position) => {
    const view = createProductView(product);
    const slide = element('div', 'gallery-slide');
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'diapositiva');
    slide.setAttribute('aria-label', `${position + 1} di ${products.length}: ${product.name}`);
    slide.append(view.node);
    viewport.append(slide);
    return {...view, slide};
  });
  const dotButtons = products.map((product, position) => {
    const dot = button('', 'gallery-dot', () => go(position));
    dot.setAttribute('aria-label', `Vai a ${product.name}`);
    dots.append(dot);
    return dot;
  });
  navigation.append(previous, dots, next);
  toolbar.append(counter, navigation);
  const hint = element('p', 'gallery-hint', '← Scorri per scoprire gli altri panini →');
  toolbar.hidden = products.length < 2;
  hint.hidden = products.length < 2;
  node.append(toolbar, hint, viewport, announcer);

  function heightFor(position) {
    return Math.ceil(views[position].slide.getBoundingClientRect().height);
  }
  function resizeHeight() {
    if (destroyed) return;
    let height = heightFor(index);
    if (moving && width) {
      const progress = viewport.scrollLeft / width;
      const left = Math.max(0, Math.min(products.length - 1, Math.floor(progress)));
      const right = Math.max(0, Math.min(products.length - 1, Math.ceil(progress)));
      height = Math.max(height, heightFor(left), heightFor(right));
    }
    if (height) viewport.style.height = `${height}px`;
  }
  function renderActive(announce = false) {
    counter.textContent = `PANINO ${String(index + 1).padStart(2, '0')} / ${String(products.length).padStart(2, '0')}`;
    previous.disabled = index === 0;
    next.disabled = index === products.length - 1;
    views.forEach((view, position) => {
      view.slide.inert = position !== index;
      view.slide.setAttribute('aria-hidden', String(position !== index));
      dotButtons[position].setAttribute('aria-pressed', String(position === index));
      if (position === index) dotButtons[position].setAttribute('aria-current', 'true');
      else dotButtons[position].removeAttribute('aria-current');
    });
    node.dataset.product = products[index].id;
    if (announce) announcer.textContent = `${products[index].name}, panino ${index + 1} di ${products.length}`;
    resizeHeight();
  }
  function finish() {
    if (destroyed || mouse?.dragging || touchActive || !width) return;
    clearTimeout(settleTimer);
    const target = nearestSlide(viewport.scrollLeft, width, products.length);
    // Wait until the browser has actually reached a snap point, even after a flick.
    if (Math.abs(viewport.scrollLeft - target * width) > 2) {
      viewport.scrollTo({left: target * width, behavior: 'smooth'});
      settleTimer = setTimeout(finish, 180);
      return;
    }
    moving = false;
    if (target !== index) {
      if (views[index].slide.contains(document.activeElement)) viewport.focus({preventScroll: true});
      index = target;
      renderActive(true);
      onChange(products[index]);
    } else resizeHeight();
    node.classList.remove('is-moving');
  }
  function go(target) {
    if (destroyed || target < 0 || target >= products.length || !width) return;
    moving = true;
    node.classList.add('is-moving');
    viewport.scrollTo({left: target * width, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finish, 180);
  }
  listen(viewport, 'scroll', () => {
    moving = true;
    node.classList.add('is-moving');
    resizeHeight();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finish, 160);
  }, {passive: true});
  listen(viewport, 'scrollend', finish);
  listen(viewport, 'keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  // Touch uses native scrolling; mouse dragging gives the same live feedback on desktop.
  listen(viewport, 'pointerdown', event => {
    if (event.pointerType === 'touch') {touchActive = true; return;}
    if (event.pointerType !== 'mouse' || event.button !== 0 || moving) return;
    if (event.target.closest('a, .toggle, .ingredient-choice')) return;
    mouse = {id: event.pointerId, x: event.clientX, y: event.clientY,
      offset: viewport.scrollLeft, time: performance.now(), dragging: false};
  });
  listen(viewport, 'pointermove', event => {
    if (!mouse || event.pointerId !== mouse.id) return;
    if (event.buttons !== 1) {mouse = null; viewport.classList.remove('is-dragging'); return;}
    const dx = mouse.x - event.clientX;
    const dy = mouse.y - event.clientY;
    if (!mouse.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {mouse = null; return;}
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) return;
      mouse.dragging = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
    }
    event.preventDefault();
    viewport.scrollLeft = mouse.offset + dx;
  });
  function endMouse(event) {
    if (event.pointerType === 'touch') {
      touchActive = false;
      settleTimer = setTimeout(finish, 180);
      return;
    }
    if (!mouse || mouse.id !== event.pointerId) return;
    const drag = mouse;
    mouse = null;
    viewport.classList.remove('is-dragging');
    if (!drag.dragging) return;
    suppressClick = true;
    setTimeout(() => {suppressClick = false;}, 0);
    const distance = drag.x - event.clientX;
    const velocity = distance / Math.max(1, performance.now() - drag.time);
    const target = event.type === 'pointercancel' ? index : swipeTarget(index, distance, width, velocity, products.length);
    go(target);
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  }
  listen(viewport, 'pointerup', endMouse);
  listen(viewport, 'pointercancel', endMouse);
  listen(viewport, 'lostpointercapture', event => {if (mouse?.id === event.pointerId) endMouse(event);});
  listen(viewport, 'click', event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, {capture: true});
  const resize = new ResizeObserver(() => {
    if (destroyed) return;
    const nextWidth = viewport.clientWidth;
    if (nextWidth && nextWidth !== width) {
      width = nextWidth;
      moving = false;
      viewport.scrollTo({left: index * width, behavior: 'instant'});
    }
    resizeHeight();
  });
  resize.observe(viewport);
  views.forEach(view => resize.observe(view.node));
  renderActive();
  frame = requestAnimationFrame(() => {
    width = viewport.clientWidth;
    viewport.scrollTo({left: index * width, behavior: 'instant'});
    renderActive();
  });
  return {node,
    focus() {views[index].node.querySelector('h1')?.focus({preventScroll: true});},
    destroy() {
      destroyed = true;
      clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      abort.abort();
      resize.disconnect();
      views.forEach(view => view.destroy());
    }
  };
}
