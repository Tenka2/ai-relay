'use strict';

/**
 * URL policy for the relay. Pages are allowed to navigate inside their own
 * view freely; *new* windows are opened in-app only when they belong to the
 * same site or to a known identity provider (OAuth popups). Everything else
 * goes to the system browser.
 */

const AUTH_HOSTS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'appleid.apple.com',
  'login.microsoftonline.com',
  'login.live.com',
  'auth.openai.com',
  'auth0.openai.com',
  'auth.anthropic.com',
  'challenges.cloudflare.com',
];

// Minimal list of multi-label public suffixes that matter for the services
// we ship; prevents `evil.co.uk` from matching `good.co.uk`.
const MULTI_LABEL_SUFFIXES = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.jp',
  'co.nz',
  'co.za',
  'co.in',
  'co.kr',
  'com.br',
  'com.mx',
  'com.ar',
  'com.tr',
  'com.sg',
  'com.hk',
  'com.tw',
  'com.cn',
  'com.pl',
]);

/**
 * @param {string} value
 * @returns {URL | null} parsed URL for http(s) only
 */
function parseHttpUrl(value) {
  try {
    const url = new URL(String(value));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (!url.hostname) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * @param {string} hostname
 * @returns {string} registrable-ish domain, e.g. `chat.openai.com` -> `openai.com`
 */
function baseDomain(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host || host.startsWith('[') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return host;
  }
  const labels = host.split('.');
  if (labels.length <= 2) return host;
  const lastTwo = labels.slice(-2).join('.');
  if (MULTI_LABEL_SUFFIXES.has(lastTwo)) return labels.slice(-3).join('.');
  return lastTwo;
}

/** @param {string} hostname */
function isAuthHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return AUTH_HOSTS.some((auth) => host === auth || host.endsWith(`.${auth}`));
}

/**
 * @param {string} url
 * @param {{ hosts?: string[] }} service
 * @returns {boolean} true if the URL should open inside AI Relay
 */
function shouldOpenInApp(url, service) {
  const parsed = parseHttpUrl(url);
  if (!parsed) return false;
  const host = parsed.hostname.toLowerCase();
  if (isAuthHost(host)) return true;
  const hosts = Array.isArray(service?.hosts) ? service.hosts : [];
  return hosts.some((candidate) => {
    const expected = String(candidate || '').toLowerCase();
    if (!expected) return false;
    if (host === expected || host.endsWith(`.${expected}`)) return true;
    return baseDomain(host) === baseDomain(expected);
  });
}

module.exports = {
  AUTH_HOSTS,
  baseDomain,
  isAuthHost,
  parseHttpUrl,
  shouldOpenInApp,
};
