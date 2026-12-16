'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  hostMatches,
  isAuthHost,
  isTrustedUrl,
  parseHttpUrl,
  shouldOpenInApp,
} = require('../src/shared/links');

const chatgpt = { hosts: ['chatgpt.com', 'chat.openai.com'] };
const claude = { hosts: ['claude.ai'] };
const gemini = { hosts: ['gemini.google.com'] };

test('parseHttpUrl accepts only http(s)', () => {
  assert.ok(parseHttpUrl('https://claude.ai/new'));
  assert.ok(parseHttpUrl('http://example.com'));
  assert.equal(parseHttpUrl('javascript:alert(1)'), null);
  assert.equal(parseHttpUrl('file:///etc/passwd'), null);
  assert.equal(parseHttpUrl('not a url'), null);
});

test('hostMatches allows exact hosts and subdomains only', () => {
  assert.equal(hostMatches('gemini.google.com', ['gemini.google.com']), true);
  assert.equal(hostMatches('www.gemini.google.com', ['gemini.google.com']), true);
  assert.equal(hostMatches('gemini.google.com.', ['gemini.google.com']), true);
  assert.equal(hostMatches('sites.google.com', ['gemini.google.com']), false);
  assert.equal(hostMatches('evilgemini.google.com', ['gemini.google.com']), false);
  assert.equal(hostMatches('gemini.google.com.evil.com', ['gemini.google.com']), false);
  assert.equal(hostMatches('claude.ai', undefined), false);
});

test('isTrustedUrl requires https on one of the service hosts', () => {
  assert.equal(isTrustedUrl('https://gemini.google.com/app', gemini.hosts), true);
  assert.equal(isTrustedUrl('https://www.gemini.google.com/', gemini.hosts), true);
  assert.equal(isTrustedUrl('http://gemini.google.com/', gemini.hosts), false);
  assert.equal(isTrustedUrl('https://sites.google.com/view/evil', gemini.hosts), false);
  assert.equal(isTrustedUrl('https://gemini.google.com.evil.com/', gemini.hosts), false);
  assert.equal(isTrustedUrl('javascript:alert(1)', gemini.hosts), false);
  assert.equal(isTrustedUrl(undefined, gemini.hosts), false);
  assert.equal(isTrustedUrl('https://claude.ai/', undefined), false);
});

test('same-site and subdomain links stay in-app', () => {
  assert.equal(shouldOpenInApp('https://chatgpt.com/c/123', chatgpt), true);
  assert.equal(shouldOpenInApp('https://www.chatgpt.com/', chatgpt), true);
  assert.equal(shouldOpenInApp('https://auth.openai.com/authorize', chatgpt), true);
  assert.equal(shouldOpenInApp('https://claude.ai/chat', claude), true);
});

test('known identity providers open in an in-app popup', () => {
  assert.equal(shouldOpenInApp('https://accounts.google.com/o/oauth2/v2/auth', claude), true);
  assert.equal(shouldOpenInApp('https://appleid.apple.com/auth/authorize', chatgpt), true);
  assert.equal(isAuthHost('accounts.google.com'), true);
  assert.equal(isAuthHost('evil-accounts.google.com'), false);
});

test('foreign sites are pushed to the system browser', () => {
  assert.equal(shouldOpenInApp('https://docs.anthropic.com/en/docs', claude), false);
  assert.equal(shouldOpenInApp('https://example.com/', chatgpt), false);
  assert.equal(shouldOpenInApp('javascript:alert(1)', chatgpt), false);
});

test('lookalike domains cannot escape to the system browser decision', () => {
  assert.equal(shouldOpenInApp('https://claude.ai.evil.com/', claude), false);
  assert.equal(shouldOpenInApp('https://evil-chatgpt.com/', chatgpt), false);
  assert.equal(shouldOpenInApp('https://chatgpt.com.evil.com/', chatgpt), false);
});

test('Google sibling subdomains do not open in-app for Gemini', () => {
  assert.equal(shouldOpenInApp('https://sites.google.com/view/evil', gemini), false);
  assert.equal(shouldOpenInApp('https://gemini.google.com/app', gemini), true);
  assert.equal(shouldOpenInApp('https://accounts.google.com/o/oauth2/v2/auth', gemini), true);
});
