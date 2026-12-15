'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { clampZoom, zoomPercent } = require('../src/shared/zoom');

test('snaps zoom to half levels', () => {
  assert.equal(clampZoom(0.26), 0.5);
  assert.equal(clampZoom(0.2), 0);
  assert.equal(clampZoom(-0.3), -0.5);
  assert.equal(clampZoom('1'), 1);
});

test('clamps out-of-range and invalid values', () => {
  assert.equal(clampZoom(99), 5);
  assert.equal(clampZoom(-99), -4);
  assert.equal(clampZoom(undefined), 0);
  assert.equal(clampZoom('nope'), 0);
});

test('converts levels to Chrome-like percentages', () => {
  assert.equal(zoomPercent(0), 100);
  assert.equal(zoomPercent(0.5), 110);
  assert.equal(zoomPercent(1), 120);
  assert.equal(zoomPercent(-0.5), 91);
});
