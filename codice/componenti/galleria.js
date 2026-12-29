import {element, button} from './dom.js';
import {createProductVisual} from './visuale.js';
import {createProductInfo} from './informazioni.js';
import {nearestSlide, swipeTarget} from './scorrimento.js';
import {routes} from '../navigazione.js';
import {createCascadeAnimator} from '../animazioni/cascata.js';
import {createContentTransition} from '../animazioni/transizione.js';

export function createProductGallery(products, initialId, onChange) {
  const node = element('section', 'product-gallery');
  let index = Math.max(0, products.findIndex(product => product.id === initialId));
  let intended = index;
  let programmaticTarget = null;
  let destroyed = false;
  let moving = false;
  let contentPhase = 'idle';
  let settleTimer;
  let clickTimer;
  let frame;
  let mouse = null;
  let touchActive = false;
  let suppressClick = false;
  let width = 0;
  let transition;
  const abort = new AbortController();
  const listen = (target, type, listener, options = {}) =>
    target.addEventListener(type, listener, {...options, signal: abort.signal});
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const back = element('a', 'back-link', '← Tutti i panini');
  back.href = routes.category(products[index].categoryId);
  const layout = element('div', 'layout product-layout');
  const visual = element('section', 'visual product-visual');
  visual.setAttribute('aria-label', 'Esplora le immagini dei panini');
  const toolbar = element('div', 'gallery-toolbar');
  const counter = element('p', 'gallery-counter');
  const navigation = element('div', 'gallery-navigation');
  navigation.setAttribute('aria-label', 'Cambia panino');
  const previous = button('←', 'gallery-arrow', () => go(intended - 1));
  previous.setAttribute('aria-label', 'Panino precedente');
  const next = button('→', 'gallery-arrow', () => go(intended + 1));
  next.setAttribute('aria-label', 'Panino successivo');
  const dots = element('div', 'gallery-dots');
  const announcer = element('p', 'visually-hidden');
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-atomic', 'true');
  const viewport = element('div', 'gallery-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', 'Carosello dei panini: scorri orizzontalmente per cambiare prodotto');
  viewport.setAttribute('aria-roledescription', 'carosello');
  const infoHost = element('section', 'product-information');
  infoHost.setAttribute('aria-label', 'Informazioni sul panino selezionato');
  const controls = element('div', 'view-controls');
  const status = element('p', 'view-label', 'Caricamento ingredienti…');
  status.setAttribute('role', 'status');
  const toggle = button('Scomponi il panino', 'toggle', () => {
    if (canInteract()) entries[index].toggle();
  });
  const error = element('p', 'load-error');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  const entries = products.map((product, position) => {
    const view = createProductVisual(product, {onState: stateChanged, canInteract});
    const slide = element('div', 'gallery-slide');
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'diapositiva');
    slide.setAttribute('aria-label', `${position + 1} di ${products.length}: ${product.name}`);
    slide.dataset.product = product.id;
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
  controls.append(toggle, status);
  visual.append(toolbar, viewport, hint, controls, error);
  layout.append(visual, infoHost);
  node.append(back, layout, announcer);

  function canInteract() {return !destroyed && !moving && contentPhase === 'idle';}
  function stateChanged(id, state) {
    if (destroyed || products[index].id !== id) return;
    updateControls();
    if (transition?.view.node.dataset.product === id) transition.view.update(state);
  }
  function updateControls() {
    const state = entries[index].state();
    toggle.disabled = !state.ready || !canInteract();
    toggle.setAttribute('aria-expanded', String(state.open));
    toggle.setAttribute('aria-controls', `strati-${products[index].id}`);
    toggle.textContent = state.open ? 'Ricomponi il panino' : 'Scomponi il panino';
    status.textContent = state.error ? 'Immagini non disponibili' : !state.ready ? 'Caricamento ingredienti…' : state.open ? 'Vista scomposta' : 'Vista intera';
    error.hidden = !state.error;
    error.textContent = state.error || '';
    node.dataset.open = String(state.open);
  }
  transition = createContentTransition({
    initial: products[index],
    animator: createCascadeAnimator(reducedMotion),
    render(product) {
      const position = products.findIndex(item => item.id === product.id);
      const view = createProductInfo(product, {state: entries[position].state(),
        onSelect: id => {if (canInteract()) entries[index].select(id);}});
      infoHost.replaceChildren(view.node);
      infoHost.dataset.product = product.id;
      return view;
    },
    onPhase(phase) {
      contentPhase = phase;
      infoHost.inert = phase !== 'idle';
      infoHost.setAttribute('aria-busy', String(phase !== 'idle'));
      node.dataset.contentPhase = phase;
      updateControls();
    }
  });
  node.dataset.contentPhase = 'idle';
  infoHost.setAttribute('aria-busy', 'false');

  function heightFor(position) {return Math.ceil(entries[position].slide.getBoundingClientRect().height);}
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
  function updateNavigation() {
    previous.disabled = intended === 0;
    next.disabled = intended === products.length - 1;
  }
  function renderActive(announce = false) {
    counter.textContent = `PANINO ${String(index + 1).padStart(2, '0')} / ${String(products.length).padStart(2, '0')}`;
    updateNavigation();
    entries.forEach((entry, position) => {
      entry.slide.inert = position !== index;
      entry.slide.setAttribute('aria-hidden', String(position !== index));
      dotButtons[position].setAttribute('aria-pressed', String(position === index));
      if (position === index) dotButtons[position].setAttribute('aria-current', 'true');
      else dotButtons[position].removeAttribute('aria-current');
    });
    node.dataset.product = products[index].id;
    if (announce) announcer.textContent = `${products[index].name}, panino ${index + 1} di ${products.length}`;
    updateControls();
    resizeHeight();
  }
  function beginMovement() {
    moving = true;
    node.classList.add('is-moving');
    transition.begin();
    updateControls();
  }
  function finish() {
    if (destroyed || mouse?.dragging || touchActive || !width) return;
    clearTimeout(settleTimer);
    if (programmaticTarget !== null && Math.abs(viewport.scrollLeft - programmaticTarget * width) > 2) {
      settleTimer = setTimeout(finish, 120);
      return;
    }
    const target = nearestSlide(viewport.scrollLeft, width, products.length);
    if (Math.abs(viewport.scrollLeft - target * width) > 2) {
      viewport.scrollTo({left: target * width, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
      settleTimer = setTimeout(finish, 160);
      return;
    }
    programmaticTarget = null;
    const changed = target !== index;
    if (changed && (entries[index].slide.contains(document.activeElement) || infoHost.contains(document.activeElement))) {
      viewport.focus({preventScroll: true});
    }
    index = target;
    intended = target;
    moving = false;
    // Replace old details in the same frame the visual selection is committed.
    if (changed || transition.phase !== 'idle') transition.commit(products[index]);
    renderActive(changed);
    if (changed) onChange(products[index]);
    node.classList.remove('is-moving');
  }
  function go(target) {
    if (destroyed || target < 0 || target >= products.length || !width) return;
    if (target === index && !moving) return;
    intended = target;
    programmaticTarget = target;
    beginMovement();
    updateNavigation();
    viewport.scrollTo({left: target * width, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finish, 160);
  }
  listen(viewport, 'scroll', () => {
    if (Math.abs(viewport.scrollLeft - index * width) > 2) beginMovement();
    resizeHeight();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finish, 160);
  }, {passive: true});
  listen(viewport, 'scrollend', finish);
  listen(viewport, 'wheel', event => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) programmaticTarget = null;
  }, {passive: true});
  listen(viewport, 'touchstart', event => {
    touchActive = event.touches.length > 0;
    programmaticTarget = null;
  }, {passive: true});
  const endTouch = event => {
    touchActive = event.touches.length > 0;
    if (!touchActive) settleTimer = setTimeout(finish, 160);
  };
  listen(viewport, 'touchend', endTouch, {passive: true});
  listen(viewport, 'touchcancel', endTouch, {passive: true});
  listen(viewport, 'keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(intended + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  // Native touch scrolling keeps vertical gestures and inertia available.
  listen(viewport, 'pointerdown', event => {
    if (event.pointerType === 'touch') {
      programmaticTarget = null;
      return;
    }
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    programmaticTarget = null;
    const offset = viewport.scrollLeft;
    viewport.scrollTo({left: offset, behavior: 'instant'});
    mouse = {id: event.pointerId, x: event.clientX, y: event.clientY,
      offset, time: performance.now(), dragging: false};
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
      beginMovement();
    }
    event.preventDefault();
    viewport.scrollLeft = mouse.offset + dx;
  });
  function endPointer(event) {
    if (event.pointerType === 'touch') {
      if (!touchActive) settleTimer = setTimeout(finish, 180);
      return;
    }
    if (!mouse || mouse.id !== event.pointerId) return;
    const drag = mouse;
    mouse = null;
    viewport.classList.remove('is-dragging');
    if (!drag.dragging) return;
    suppressClick = true;
    clickTimer = setTimeout(() => {suppressClick = false;}, 0);
    const distance = drag.x - event.clientX;
    const velocity = distance / Math.max(1, performance.now() - drag.time);
    go(event.type === 'pointercancel' ? index : swipeTarget(index, distance, width, velocity, products.length));
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  }
  listen(viewport, 'pointerup', endPointer);
  listen(viewport, 'pointercancel', endPointer);
  listen(viewport, 'lostpointercapture', event => {if (mouse?.id === event.pointerId) endPointer(event);});
  listen(viewport, 'click', event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, {capture: true});
  listen(reducedMotion, 'change', () => {
    if (!reducedMotion.matches) return;
    programmaticTarget = intended;
    viewport.scrollTo({left: intended * width, behavior: 'instant'});
    if (transition.phase !== 'idle' || moving) finish();
  });
  const resize = new ResizeObserver(() => {
    if (destroyed) return;
    const nextWidth = viewport.clientWidth;
    if (nextWidth && nextWidth !== width) {
      width = nextWidth;
      programmaticTarget = intended;
      viewport.scrollTo({left: intended * width, behavior: 'instant'});
    }
    resizeHeight();
  });
  resize.observe(viewport);
  entries.forEach(entry => resize.observe(entry.node));
  renderActive();
  frame = requestAnimationFrame(() => {
    width = viewport.clientWidth;
    viewport.scrollTo({left: index * width, behavior: 'instant'});
    renderActive();
  });
  return {node,
    focus() {transition.view.focus();},
    destroy() {
      destroyed = true;
      clearTimeout(settleTimer);
      clearTimeout(clickTimer);
      cancelAnimationFrame(frame);
      abort.abort();
      resize.disconnect();
      transition.destroy();
      entries.forEach(entry => entry.destroy());
    }
  };
}
