import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestSlide, swipeTarget} from '../codice/componenti/scorrimento.js';

test('lo snap sceglie il panino più vicino e resta nei limiti del catalogo', () => {
  assert.equal(nearestSlide(140, 320, 3), 0);
  assert.equal(nearestSlide(190, 320, 3), 1);
  assert.equal(nearestSlide(-40, 320, 3), 0);
  assert.equal(nearestSlide(2000, 320, 3), 2);
  assert.equal(nearestSlide(0, 0, 0), 0);
});

test('swipe lunghi e flick brevi cambiano panino, i tocchi piccoli no', () => {
  assert.equal(swipeTarget(0, 90, 390, .2, 3), 1);
  assert.equal(swipeTarget(1, -90, 390, -.2, 3), 0);
  assert.equal(swipeTarget(0, 30, 390, .7, 3), 1);
  assert.equal(swipeTarget(0, 8, 390, 1, 3), 0);
  assert.equal(swipeTarget(1, 30, 390, .1, 3), 1);
  assert.equal(swipeTarget(0, -180, 390, -.7, 3), 0);
  assert.equal(swipeTarget(2, 180, 390, .7, 3), 2);
  assert.equal(swipeTarget(0, 180, 390, .7, 1), 0);
});
