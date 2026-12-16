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
 * Exact host or subdomain match against an allow-list. No registrable-domain
 * fallback: `sites.google.com` must not match `gemini.google.com`.
 * @param {string} hostname
 * @param {string[]} hosts
 */
function hostMatches(hostname, hosts) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host) return false;
  const list = Array.isArray(hosts) ? hosts : [];
  return list.some((candidate) => {
    const expected = String(candidate || '').toLowerCase().replace(/\.$/, '');
    if (!expected) return false;
    return host === expected || host.endsWith(`.${expected}`);
  });
}

/** @param {string} hostname */
function isAuthHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  return AUTH_HOSTS.some((auth) => host === auth || host.endsWith(`.${auth}`));
}

/**
 * True only for https URLs on one of the service's own hosts. Used for
 * permission grants, so http and foreign hosts are always rejected.
 * @param {string} value
 * @param {string[]} hosts
 * @returns {boolean}
 */
function isTrustedUrl(value, hosts) {
  try {
    const url = new URL(String(value));
    if (url.protocol !== 'https:') return false;
    return hostMatches(url.hostname, hosts);
  } catch {
    return false;
  }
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
  return hostMatches(host, service?.hosts);
}

module.exports = {
  AUTH_HOSTS,
  hostMatches,
  isAuthHost,
  isTrustedUrl,
  parseHttpUrl,
  shouldOpenInApp,
};
