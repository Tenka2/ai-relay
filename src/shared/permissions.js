'use strict';

// Voice mode needs the microphone; chat apps use clipboard, notifications and
// fullscreen. Camera (video), geolocation, MIDI and pointer lock stay denied.
const ALLOWED_PERMISSIONS = new Set([
  'clipboard-read',
  'clipboard-sanitized-write',
  'notifications',
  'fullscreen',
  'media',
]);

/**
 * @param {unknown} details
 * @returns {boolean} true only for microphone-only media requests
 */
function isAudioOnlyMediaRequest(details) {
  const types = details?.mediaTypes;
  return Array.isArray(types) && types.length > 0 && types.every((type) => type === 'audio');
}

/**
 * @param {string} permission
 * @param {unknown} details
 * @returns {boolean}
 */
function requestPermissionAllowed(permission, details) {
  if (!ALLOWED_PERMISSIONS.has(permission)) return false;
  if (permission === 'media') return isAudioOnlyMediaRequest(details);
  return true;
}

/**
 * @param {string} permission
 * @param {unknown} details
 * @returns {boolean}
 */
function checkPermissionAllowed(permission, details) {
  if (!ALLOWED_PERMISSIONS.has(permission)) return false;
  if (permission === 'media') return details?.mediaType === 'audio';
  return true;
}

module.exports = {
  ALLOWED_PERMISSIONS,
  checkPermissionAllowed,
  requestPermissionAllowed,
};
