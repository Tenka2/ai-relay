'use strict';

const DEFAULT_PLATFORM =
  typeof process !== 'undefined' && process.platform === 'win32'
    ? 'Windows NT 10.0; Win64; x64'
    : 'X11; Linux x86_64';

/**
 * Builds a stock Chrome user agent. Embedded Chromium (Electron) advertises
 * itself, which makes several AI providers refuse sign-in with "browser not
 * secure". Presenting as regular Chrome keeps OAuth flows working.
 *
 * @param {string} [chromeVersion] full Chromium version, e.g. `process.versions.chrome`
 * @param {string} [platform] UA platform token
 * @returns {string}
 */
function buildChromeUserAgent(
  chromeVersion = typeof process !== 'undefined' ? process.versions.chrome : '',
  platform = DEFAULT_PLATFORM,
) {
  const major = String(chromeVersion || '').split('.')[0] || '0';
  return `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
}

/**
 * Client hints that match the spoofed user agent. Google checks the
 * `Sec-CH-UA` brands list in addition to the UA string.
 *
 * @param {string} userAgent
 * @returns {Record<string, string>}
 */
function buildClientHints(userAgent) {
  const major = (String(userAgent).match(/Chrome\/(\d+)/) || [])[1] || '0';
  const platform = /Windows/i.test(String(userAgent)) ? '"Windows"' : '"Linux"';
  return {
    'sec-ch-ua': `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not-A.Brand";v="99"`,
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': platform,
  };
}

module.exports = { buildChromeUserAgent, buildClientHints };
