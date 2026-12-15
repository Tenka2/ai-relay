'use strict';

const MIN_LEVEL = -4;
const MAX_LEVEL = 5;

/**
 * Electron zoom levels are logarithmic: one level = 20%. We snap to half
 * levels, which produces Chrome-like steps (100%, 110%, 120%, ...).
 *
 * @param {unknown} value
 * @returns {number}
 */
function clampZoom(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const snapped = Math.round(numeric * 2) / 2;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, snapped));
}

/** @param {number} level */
function zoomPercent(level) {
  return Math.round(100 * Math.pow(1.2, clampZoom(level)));
}

module.exports = { MAX_LEVEL, MIN_LEVEL, clampZoom, zoomPercent };
