import {cascadeProfile} from './parametri.js';

export function createCascadeAnimator(reducedMotion) {
  let running = [];

  function stop(finish = false) {
    const previous = running;
    running = [];
    for (const animation of previous) {
      if (finish && animation.playState !== 'idle') {
        try {animation.finish();} catch { /* The element may already be detached. */ }
      }
      animation.cancel();
    }
  }

  function play(root, direction) {
    const nodes = [...root.querySelectorAll('[data-cascade]')];
    if (reducedMotion.matches || !nodes.length || !nodes[0].animate) {
      stop();
      root.style.opacity = direction === 'exit' ? '0' : '';
      return Promise.resolve();
    }
    // Sample all current positions before cancelling a partially completed entrance.
    const current = direction === 'exit' ? nodes.map(node => {
      const style = getComputedStyle(node);
      return {opacity: style.opacity, transform: style.transform};
    }) : [];
    stop();
    root.style.opacity = '';
    const groups = new Map();
    nodes.forEach(node => {
      const group = node.dataset.cascade;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(node);
    });
    const animations = nodes.map((node, position) => {
      const group = node.dataset.cascade;
      const siblings = groups.get(group);
      const profile = cascadeProfile(direction, siblings.indexOf(node), siblings.length, group);
      node.style.transformOrigin = profile.origin;
      const frames = direction === 'exit' ? [
        current[position],
        {opacity: 0, transform: `translate3d(${profile.x}px,${profile.y}px,0) rotate(${profile.rotation}deg)`}
      ] : [
        {opacity: 0, transform: `translate3d(${-profile.x}px,${-profile.y}px,0) rotate(${-profile.rotation}deg)`, offset: 0},
        {opacity: 1, transform: `translate3d(${profile.x * .15}px,1.5px,0) rotate(${profile.rotation * .1}deg)`, offset: .74},
        {opacity: 1, transform: 'translate3d(0,0,0) rotate(0deg)', offset: 1}
      ];
      return node.animate(frames, {duration: profile.duration, delay: profile.delay,
        easing: profile.easing, fill: 'both'});
    });
    running = animations;
    return Promise.all(animations.map(animation => animation.finished.catch(() => {}))).then(() => {
      if (running !== animations) return;
      if (direction === 'enter') stop();
    });
  }
  return {play, stop, destroy: stop};
}
