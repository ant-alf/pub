// Only this controller owns content replacement. Old animation completions cannot win.
export function createContentTransition({initial, render, animator, onPhase = () => {}}) {
  let view = render(initial);
  let phase = 'idle';
  let revision = 0;
  let destroyed = false;
  const changePhase = value => {phase = value; onPhase(value);};

  function begin() {
    if (destroyed || phase === 'exiting' || phase === 'hidden') return;
    const token = ++revision;
    changePhase('exiting');
    animator.play(view.node, 'exit').then(() => {
      if (!destroyed && token === revision) changePhase('hidden');
    });
  }

  function commit(product) {
    if (destroyed) return;
    const token = ++revision;
    // A very fast gesture can reach its snap point before the exit finishes.
    // Complete that exit before inserting the new content in the same frame.
    animator.stop(true);
    view.destroy();
    view = render(product);
    changePhase('entering');
    animator.play(view.node, 'enter').then(() => {
      if (!destroyed && token === revision) changePhase('idle');
    });
  }

  return {begin, commit, get view() {return view;}, get phase() {return phase;},
    destroy() {
      destroyed = true;
      ++revision;
      animator.destroy();
      view.destroy();
    }
  };
}
