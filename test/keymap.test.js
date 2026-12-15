'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { commandForInput } = require('../src/shared/keymap');

const input = (overrides) => ({ type: 'keyDown', key: '', ...overrides });

test('Ctrl+digit activates services by index', () => {
  assert.deepEqual(commandForInput(input({ key: '1', control: true }), 3), {
    type: 'activate-index',
    index: 0,
  });
  assert.deepEqual(commandForInput(input({ key: '3', control: true }), 3), {
    type: 'activate-index',
    index: 2,
  });
  // Out of range for the configured service count.
  assert.equal(commandForInput(input({ key: '4', control: true }), 3), null);
});

test('Ctrl+Tab cycles in both directions', () => {
  assert.deepEqual(commandForInput(input({ key: 'Tab', control: true }), 3), {
    type: 'cycle',
    direction: 1,
  });
  assert.deepEqual(
    commandForInput(input({ key: 'Tab', control: true, shift: true }), 3),
    { type: 'cycle', direction: -1 },
  );
});

test('palette, reload and hard reload', () => {
  assert.deepEqual(commandForInput(input({ key: 'k', control: true }), 3), {
    type: 'palette',
  });
  assert.deepEqual(commandForInput(input({ key: 'r', control: true }), 3), {
    type: 'command',
    name: 'reload',
  });
  assert.deepEqual(
    commandForInput(input({ key: 'r', control: true, shift: true }), 3),
    { type: 'command', name: 'hard-reload' },
  );
});

test('zoom shortcuts accept every common key variant', () => {
  for (const key of ['=', '+', 'add']) {
    assert.deepEqual(commandForInput(input({ key, control: true }), 3), {
      type: 'command',
      name: 'zoom-in',
    });
  }
  assert.deepEqual(commandForInput(input({ key: '-', control: true }), 3), {
    type: 'command',
    name: 'zoom-out',
  });
  assert.deepEqual(commandForInput(input({ key: '0', control: true }), 3), {
    type: 'command',
    name: 'zoom-reset',
  });
});

test('history and developer tools', () => {
  assert.deepEqual(commandForInput(input({ key: 'ArrowLeft', alt: true }), 3), {
    type: 'command',
    name: 'back',
  });
  assert.deepEqual(commandForInput(input({ key: 'ArrowRight', alt: true }), 3), {
    type: 'command',
    name: 'forward',
  });
  assert.deepEqual(
    commandForInput(input({ key: 'i', control: true, shift: true }), 3),
    { type: 'command', name: 'devtools' },
  );
  assert.deepEqual(commandForInput(input({ key: 'F5' }), 3), {
    type: 'command',
    name: 'reload',
  });
  assert.deepEqual(commandForInput(input({ key: 'F12' }), 3), {
    type: 'command',
    name: 'devtools',
  });
});

test('Ctrl+W is swallowed instead of closing the window', () => {
  assert.deepEqual(commandForInput(input({ key: 'w', control: true }), 3), {
    type: 'noop',
  });
});

test('non-shortcut and non-keydown inputs are ignored', () => {
  assert.equal(commandForInput(input({ key: 'a' }), 3), null);
  assert.equal(commandForInput({ type: 'keyUp', key: 'k', control: true }, 3), null);
  assert.equal(commandForInput(null, 3), null);
});
