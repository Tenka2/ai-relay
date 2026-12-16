'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  ALLOWED_PERMISSIONS,
  checkPermissionAllowed,
  requestPermissionAllowed,
} = require('../src/shared/permissions');

test('audio-only media requests are allowed', () => {
  assert.equal(requestPermissionAllowed('media', { mediaTypes: ['audio'] }), true);
  assert.equal(checkPermissionAllowed('media', { mediaType: 'audio' }), true);
});

test('camera and combined media requests are denied', () => {
  assert.equal(requestPermissionAllowed('media', { mediaTypes: ['video'] }), false);
  assert.equal(requestPermissionAllowed('media', { mediaTypes: ['audio', 'video'] }), false);
  assert.equal(requestPermissionAllowed('media', { mediaTypes: [] }), false);
  assert.equal(requestPermissionAllowed('media', {}), false);
  assert.equal(checkPermissionAllowed('media', { mediaType: 'video' }), false);
  assert.equal(checkPermissionAllowed('media', {}), false);
});

test('pointer lock is not granted', () => {
  assert.equal(ALLOWED_PERMISSIONS.has('pointerLock'), false);
  assert.equal(requestPermissionAllowed('pointerLock', {}), false);
  assert.equal(checkPermissionAllowed('pointerLock', {}), false);
});

test('safe non-media permissions are allowed', () => {
  for (const permission of [
    'clipboard-read',
    'clipboard-sanitized-write',
    'notifications',
    'fullscreen',
  ]) {
    assert.equal(requestPermissionAllowed(permission, {}), true);
    assert.equal(checkPermissionAllowed(permission, {}), true);
  }
  assert.equal(requestPermissionAllowed('geolocation', {}), false);
  assert.equal(checkPermissionAllowed('geolocation', {}), false);
});
