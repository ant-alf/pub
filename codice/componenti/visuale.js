import {createStack} from './strati.js';

// A slide contains only the sandwich. Controls and descriptive content live elsewhere.
export function createProductVisual(product, {onState, canInteract = () => true}) {
  const state = {open: false, selected: null, ready: false, error: null};
  let destroyed = false;
  const stack = createStack(product, {interactive: true,
    onSelect: id => {if (canInteract()) select(id);}});
  stack.node.id = `strati-${product.id}`;
  function update() {
    if (destroyed) return;
    stack.update(state);
    onState(product.id, {...state});
  }
  function select(id) {
    if (!state.ready || !product.layers.some(layer => layer.id === id)) return;
    state.selected = id;
    state.open = true;
    update();
  }
  stack.ready.then(() => {
    if (destroyed) return;
    state.ready = true;
    update();
  }).catch(failure => {
    if (destroyed) return;
    console.error(failure);
    state.error = 'Impossibile caricare le immagini di questo panino. Riprova ad aprire il prodotto.';
    update();
  });
  return {node: stack.node,
    state: () => ({...state}),
    select,
    toggle() {
      if (!state.ready) return;
      state.open = !state.open;
      if (!state.open) state.selected = null;
      update();
    },
    destroy() {destroyed = true; stack.destroy();}
  };
}

