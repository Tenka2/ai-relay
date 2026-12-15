'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  baseDomain,
  isAuthHost,
  parseHttpUrl,
  shouldOpenInApp,
} = require('../src/shared/links');

const chatgpt = { hosts: ['chatgpt.com', 'chat.openai.com'] };
const claude = { hosts: ['claude.ai'] };

test('parseHttpUrl accepts only http(s)', () => {
  assert.ok(parseHttpUrl('https://claude.ai/new'));
  assert.ok(parseHttpUrl('http://example.com'));
  assert.equal(parseHttpUrl('javascript:alert(1)'), null);
  assert.equal(parseHttpUrl('file:///etc/passwd'), null);
  assert.equal(parseHttpUrl('not a url'), null);
});

test('baseDomain keeps registrable domains together', () => {
  assert.equal(baseDomain('www.chatgpt.com'), 'chatgpt.com');
  assert.equal(baseDomain('chat.openai.com'), 'openai.com');
  assert.equal(baseDomain('a.b.co.uk'), 'b.co.uk');
  assert.equal(baseDomain('foo.co.uk'), 'foo.co.uk');
  assert.equal(baseDomain('localhost'), 'localhost');
  assert.equal(baseDomain('127.0.0.1'), '127.0.0.1');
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
