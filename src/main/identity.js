'use strict';

const { buildClientHints } = require('../shared/user-agent');

function setHeader(headers, name, value) {
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === name.toLowerCase()) delete headers[key];
  }
  headers[name] = value;
}

/**
 * Makes a session look like regular desktop Chrome: UA string plus matching
 * client hints. Without this, Google and OpenAI reject sign-in from embedded
 * browsers.
 *
 * @param {Electron.Session} ses
 * @param {string} userAgent
 */
function applyChromeIdentity(ses, userAgent) {
  ses.setUserAgent(userAgent);

  const hints = buildClientHints(userAgent);
  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...details.requestHeaders };
    setHeader(headers, 'User-Agent', userAgent);
    for (const [name, value] of Object.entries(hints)) {
      setHeader(headers, name, value);
    }
    callback({ requestHeaders: headers });
  });
}

module.exports = { applyChromeIdentity };
