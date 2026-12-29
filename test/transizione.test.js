import test from 'node:test';
import assert from 'node:assert/strict';
import {createContentTransition} from '../codice/animazioni/transizione.js';
import {cascadeProfile} from '../codice/animazioni/parametri.js';
import {createCascadeAnimator} from '../codice/animazioni/cascata.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
function fixture() {
  const operations = [];
  const rendered = [];
  const destroyed = [];
  const phases = [];
  const animator = {
    play(node, direction) {
      let complete;
      const promise = new Promise(resolve => {complete = resolve;});
      operations.push({id: node.id, direction, complete});
      return promise;
    },
    stop() {},
    destroy() {}
  };
  const transition = createContentTransition({
    initial: {id: 'classico'}, animator,
    render(product) {
      rendered.push(product.id);
      return {node: {id: product.id}, destroy() {destroyed.push(product.id);}};
    },
    onPhase: phase => phases.push(phase)
  });
  return {transition, operations, rendered, destroyed, phases};
}

test('uscita, sostituzione del contenuto e ingresso hanno un solo proprietario', async () => {
  const f = fixture();
  f.transition.begin();
  assert.equal(f.transition.phase, 'exiting');
  f.operations[0].complete(); await flush();
  assert.equal(f.transition.phase, 'hidden');
  f.transition.commit({id: 'americano'});
  assert.equal(f.transition.view.node.id, 'americano');
  assert.equal(f.transition.phase, 'entering');
  assert.deepEqual(f.destroyed, ['classico']);
  f.operations[1].complete(); await flush();
  assert.equal(f.transition.phase, 'idle');
  assert.deepEqual(f.phases, ['exiting', 'hidden', 'entering', 'idle']);
});

test('un arrivo rapido del carosello non attende e non mostra informazioni obsolete', async () => {
  const f = fixture();
  f.transition.begin();
  f.transition.commit({id: 'americano'});
  assert.equal(f.transition.view.node.id, 'americano');
  f.operations[0].complete(); await flush();
  assert.equal(f.transition.phase, 'entering');
  assert.equal(f.transition.view.node.id, 'americano');
  f.operations[1].complete(); await flush();
  assert.equal(f.transition.phase, 'idle');
});

test('cambi consecutivi durante l’ingresso mantengono soltanto l’ultima selezione', async () => {
  const f = fixture();
  f.transition.begin();
  f.transition.commit({id: 'americano'});
  f.transition.begin();
  f.transition.commit({id: 'classico'});
  f.transition.begin();
  f.transition.commit({id: 'vegetariano'});
  assert.equal(f.transition.view.node.id, 'vegetariano');
  for (const operation of f.operations.slice(0, -1)) operation.complete();
  await flush();
  assert.equal(f.transition.phase, 'entering');
  assert.equal(f.transition.view.node.id, 'vegetariano');
  f.operations.at(-1).complete(); await flush();
  assert.equal(f.transition.phase, 'idle');
  assert.deepEqual(f.rendered, ['classico', 'americano', 'classico', 'vegetariano']);
});

test('un gesto annullato può far rientrare il prodotto corrente e lasciare la vista pulita', async () => {
  const f = fixture();
  f.transition.begin();
  f.transition.begin();
  assert.equal(f.operations.length, 1);
  f.transition.commit({id: 'classico'});
  f.operations.at(-1).complete(); await flush();
  assert.equal(f.transition.phase, 'idle');
  assert.equal(f.transition.view.node.id, 'classico');
});

test('uscire dalla pagina annulla ogni callback pendente', async () => {
  const f = fixture();
  f.transition.begin();
  f.transition.destroy();
  const phases = [...f.phases];
  f.transition.commit({id: 'americano'});
  f.operations[0].complete(); await flush();
  assert.deepEqual(f.rendered, ['classico']);
  assert.deepEqual(f.phases, phases);
  assert.deepEqual(f.destroyed, ['classico']);
});

test('le traiettorie variano mantenendo cadute brevi e durate limitate', () => {
  for (const direction of ['exit', 'enter']) {
    const profiles = Array.from({length: 70}, (_, index) => cascadeProfile(direction, index, 70, 'description'));
    assert.ok(new Set(profiles.map(profile => profile.rotation)).size > 60);
    assert.ok(new Set(profiles.map(profile => profile.duration)).size > 60);
    assert.ok(new Set(profiles.map(profile => profile.y)).size > 60);
    for (const profile of profiles) {
      assert.ok(profile.y > 0 && profile.y < 30);
      assert.ok(profile.delay >= 0 && profile.delay < 200);
      assert.ok(profile.duration > 150 && profile.duration < 500);
      assert.ok(Math.abs(profile.rotation) <= 6);
    }
  }
});

test('riduzione del movimento: sostituzione immediata senza animare le lettere', async () => {
  const node = {animate() {throw new Error('Non deve animare con movimento ridotto');}};
  const root = {style: {}, querySelectorAll: () => [node]};
  const animator = createCascadeAnimator({matches: true});
  await animator.play(root, 'exit');
  assert.equal(root.style.opacity, '0');
  await animator.play(root, 'enter');
  assert.equal(root.style.opacity, '');
  animator.destroy();
});
