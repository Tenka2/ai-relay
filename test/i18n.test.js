'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_LANGUAGE,
  MESSAGES,
  SUPPORTED_LANGUAGES,
  normalizeLanguage,
  translate,
} = require('../src/shared/i18n');

test('defaults to English and normalizes unsupported languages', () => {
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(normalizeLanguage(undefined), 'en');
  assert.equal(normalizeLanguage('de'), 'en');
  assert.equal(normalizeLanguage('UK'), 'uk');
  assert.equal(normalizeLanguage('en'), 'en');
});

test('translates messages with placeholders', () => {
  assert.equal(translate('en', 'crashed', { name: 'Claude', reason: 'oom' }), 'Claude: page crashed (oom). Press ⟳.');
  assert.equal(translate('uk', 'zoomStatus', { percent: 110 }), 'Масштаб 110%');
});

test('falls back to English for missing translations', () => {
  assert.equal(translate('uk', 'does-not-exist'), 'does-not-exist');
});

test('all languages define the same keys', () => {
  const baseKeys = Object.keys(MESSAGES[DEFAULT_LANGUAGE]).sort();
  for (const language of SUPPORTED_LANGUAGES) {
    assert.deepEqual(Object.keys(MESSAGES[language]).sort(), baseKeys, language);
  }
});
