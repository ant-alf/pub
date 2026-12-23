(() => {
  'use strict';
  // Resolve assets from this script, including when Pages serves the site under /repository/.
  const ingredientBase = new URL('../assets/ingredienti/', document.currentScript.src);
  const root = document.getElementById('panino');
  const stage = document.getElementById('strati');
  const list = document.getElementById('ingredient-list');
  const toggle = document.getElementById('toggle');
  const label = document.getElementById('view-label');
  const detailTitle = document.getElementById('detail-title');
  const detailCopy = document.getElementById('detail-copy');
  const error = document.getElementById('load-error');
  const descriptions = {
    '01-pane-superiore': ['Brioche al sesamo', 'La calotta dorata e soffice, con semi di sesamo sulla superficie.'],
    '02-lattuga': ['Lattuga', 'La foglia croccante e le sue venature, per una nota fresca a ogni morso.'],
    '03-pomodoro': ['Pomodoro', 'Due fette di pomodoro: polpa, semi e consistenza si distinguono da vicino.'],
    '04-cheddar': ['Cheddar', 'Una fetta di cheddar, con i bordi morbidi che accompagnano il manzo.'],
    '05-manzo': ['Manzo alla griglia', 'Un hamburger di manzo dalla superficie rosolata, con i segni della griglia.'],
    '06-pane-inferiore': ['Base di brioche', 'La mollica porosa e leggermente tostata sulla base del panino.']
  };
  let open = false;
  let selected = null;
  let parts = [];

  function render() {
    if (!parts.length) return;
    const scale = stage.getBoundingClientRect().width / 400;
    // Positions are in a shared 400-unit composition, independent of source padding.
    const closedTop = [54, 184, 209, 229, 248, 304];
    let cursor = 12;
    const openTops = parts.map(part => {
      const top = cursor;
      cursor += part.displayWidth * part.ratio + 21;
      return top;
    });
    const last = parts[parts.length - 1];
    const bottom = open ? cursor : closedTop[5] + last.displayWidth * last.ratio + 28;
    stage.style.height = `${bottom * scale}px`;
    root.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? 'Ricomponi il panino' : 'Scomponi il panino';
    label.textContent = open ? 'Vista scomposta' : 'Vista intera';
    for (const [index, part] of parts.entries()) {
      const top = open ? openTops[index] : closedTop[index];
      part.layer.style.top = `${top * scale}px`;
      part.layer.style.width = `${part.displayWidth * scale}px`;
      part.layer.style.left = `${(400 - part.displayWidth) / 2 * scale}px`;
      part.layer.style.zIndex = String(parts.length - index);
      const active = selected === part.key;
      part.layer.setAttribute('aria-pressed', String(active));
      part.choice.setAttribute('aria-pressed', String(active));
    }
    const description = descriptions[selected];
    detailTitle.textContent = description ? description[0] : 'Un classico, da vicino.';
    detailCopy.textContent = description ? description[1] : 'Tocca un ingrediente per metterlo in evidenza e scoprirne i dettagli.';
  }

  function select(key) {
    selected = key;
    open = true;
    render();
  }

  async function load() {
    try {
      const response = await fetch(new URL('manifest.json', ingredientBase));
      if (!response.ok) throw new Error('Manifest non disponibile');
      const manifest = await response.json();
      parts = await Promise.all(manifest.ingredients.map(async (asset, index) => {
        const [name] = descriptions[asset.key];
        const image = new Image();
        image.src = new URL(asset.filename, ingredientBase).href;
        image.alt = '';
        image.draggable = false;
        await image.decode();
        const [x0, y0, x1, y1] = asset.bounds;
        const boxWidth = x1 - x0 + 1;
        const boxHeight = y1 - y0 + 1;
        const layer = document.createElement('button');
        layer.type = 'button';
        layer.className = 'layer';
        layer.setAttribute('aria-label', `Esplora ${name}`);
        layer.setAttribute('aria-pressed', 'false');
        layer.dataset.ingredient = asset.key;
        const viewport = document.createElement('span');
        viewport.className = 'asset-viewport';
        viewport.style.aspectRatio = `${boxWidth} / ${boxHeight}`;
        image.style.width = `${asset.width / boxWidth * 100}%`;
        image.style.left = `${-x0 / boxWidth * 100}%`;
        image.style.top = `${-y0 / boxHeight * 100}%`;
        viewport.append(image);
        layer.append(viewport);
        layer.addEventListener('click', () => select(asset.key));

        const choice = document.createElement('button');
        choice.className = 'ingredient-choice';
        choice.type = 'button';
        choice.setAttribute('aria-pressed', 'false');
        const thumb = document.createElement('span');
        thumb.className = 'thumb';
        const thumbImage = image.cloneNode();
        thumbImage.removeAttribute('style');
        thumb.append(thumbImage);
        const text = document.createElement('span');
        text.className = 'choice-name';
        text.textContent = name;
        const number = document.createElement('span');
        number.className = 'choice-number';
        number.textContent = String(index + 1).padStart(2, '0');
        choice.append(thumb, text, number);
        choice.addEventListener('click', () => select(asset.key));
        return {...asset, layer, choice, ratio: boxHeight / boxWidth,
          displayWidth: asset.key === '02-lattuga' || asset.key === '04-cheddar' ? 360 : 340};
      }));
      parts.forEach(part => {stage.append(part.layer);list.append(part.choice);});
      toggle.disabled = false;
      render();
      new ResizeObserver(render).observe(stage);
    } catch (failure) {
      console.error(failure);
      error.hidden = false;
      error.textContent = 'Impossibile caricare gli ingredienti. Controlla che la cartella assets sia stata pubblicata insieme al sito, oppure avvia il server locale indicato nel README.';
      label.textContent = 'Ingredienti non disponibili';
    }
  }
  toggle.addEventListener('click', () => {open = !open;if (!open) selected = null;render();});
  load();
})();
