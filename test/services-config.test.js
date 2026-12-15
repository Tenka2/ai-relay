'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { normalizeCustomService } = require('../src/shared/services-config');

test('accepts a well-formed custom service', () => {
  const service = normalizeCustomService(
    {
      id: 'perplexity',
      name: 'Perplexity',
      url: 'https://www.perplexity.ai/',
      color: '#20808D',
    },
    new Set(['claude']),
  );

  assert.deepEqual(service, {
    id: 'perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    color: '#20808d',
    hosts: ['www.perplexity.ai'],
    custom: true,
  });
});

test('deduplicates ids and rejects reserved ids', () => {
  const existing = new Set(['claude']);
  assert.equal(
    normalizeCustomService({ id: 'claude', name: 'X', url: 'https://x.dev' }, existing),
    null,
  );
  assert.equal(
    normalizeCustomService({ id: 'new', name: 'X', url: 'https://x.dev' }, existing),
    null,
  );
});

test('rejects malformed entries', () => {
  const existing = new Set();
  assert.equal(normalizeCustomService(null, existing), null);
  assert.equal(normalizeCustomService('nope', existing), null);
  assert.equal(
    normalizeCustomService({ id: 'bad id', name: 'X', url: 'https://x.dev' }, existing),
    null,
  );
  assert.equal(
    normalizeCustomService({ id: 'ok', name: '', url: 'https://x.dev' }, existing),
    null,
  );
  assert.equal(
    normalizeCustomService({ id: 'ok', name: 'OK', url: 'javascript:alert(1)' }, existing),
    null,
  );
});

test('falls back to safe defaults for color and hosts', () => {
  const service = normalizeCustomService(
    { id: 'custom', name: 'C', url: 'https://example.com/chat' },
    new Set(),
  );
  assert.equal(service.color, '#6b7280');
  assert.deepEqual(service.hosts, ['example.com']);
});

test('filters junk hosts but keeps valid ones', () => {
  const service = normalizeCustomService(
    {
      id: 'custom',
      name: 'C',
      url: 'https://example.com/',
      hosts: ['example.com', 'bad host', '../etc', 'api.example.com'],
    },
    new Set(),
  );
  assert.deepEqual(service.hosts, ['example.com', 'api.example.com']);
});

test('trims long names', () => {
  const service = normalizeCustomService(
    {
      id: 'custom',
      name: 'x'.repeat(80),
      url: 'https://example.com/',
    },
    new Set(),
  );
  assert.equal(service.name.length, 24);
});
