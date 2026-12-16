'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { buildChromeUserAgent, buildClientHints } = require('../src/shared/user-agent');

test('builds a stock Chrome UA without Electron branding', () => {
  const ua = buildChromeUserAgent('142.0.7444.59', 'X11; Linux x86_64');
  assert.equal(
    ua,
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  );
  assert.equal(ua.includes('Electron'), false);
});

test('falls back gracefully for an unknown version', () => {
  const ua = buildChromeUserAgent(undefined, 'X11; Linux x86_64');
  assert.match(ua, /Chrome\/0\.0\.0\.0 Safari\/537\.36$/);
});

test('client hints advertise Google Chrome, not Electron', () => {
  const hints = buildClientHints(
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  );
  assert.match(hints['sec-ch-ua'], /"Google Chrome";v="142"/);
  assert.match(hints['sec-ch-ua'], /"Chromium";v="142"/);
  assert.equal(hints['sec-ch-ua-mobile'], '?0');
  assert.equal(hints['sec-ch-ua-platform'], '"Linux"');
});

test('Windows user agent gets matching client hints', () => {
  const ua = buildChromeUserAgent('142.0.7444.59', 'Windows NT 10.0; Win64; x64');
  assert.match(ua, /^Mozilla\/5\.0 \(Windows NT 10\.0; Win64; x64\)/);
  assert.equal(buildClientHints(ua)['sec-ch-ua-platform'], '"Windows"');
});
