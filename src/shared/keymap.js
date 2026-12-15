'use strict';

/**
 * Maps a keyboard input (Electron's `before-input-event` shape or the
 * renderer's synthetic shape) to an app command. Pure and dependency-free so
 * it can be unit tested and reused from both processes.
 *
 * @param {{
 *   type?: string,
 *   key?: string,
 *   control?: boolean,
 *   meta?: boolean,
 *   alt?: boolean,
 *   shift?: boolean,
 * }} input
 * @param {number} serviceCount
 * @returns {null | { type: 'activate-index', index: number }
 *   | { type: 'cycle', direction: 1 | -1 }
 *   | { type: 'palette' }
 *   | { type: 'command', name: string }
 *   | { type: 'noop' }}
 */
function commandForInput(input, serviceCount) {
  if (!input || input.type !== 'keyDown') return null;

  const key = String(input.key || '').toLowerCase();
  const ctrl = Boolean(input.control || input.meta);
  const alt = Boolean(input.alt);
  const shift = Boolean(input.shift);

  if (ctrl && !alt) {
    if (/^[1-9]$/.test(key)) {
      const index = Number(key) - 1;
      return index < serviceCount ? { type: 'activate-index', index } : null;
    }
    if (key === 'tab') return { type: 'cycle', direction: shift ? -1 : 1 };
    if (key === 'k') return { type: 'palette' };
    if (key === 'r') {
      return { type: 'command', name: shift ? 'hard-reload' : 'reload' };
    }
    if (key === '=' || key === '+' || key === 'add') {
      return { type: 'command', name: 'zoom-in' };
    }
    if (key === '-' || key === 'subtract') {
      return { type: 'command', name: 'zoom-out' };
    }
    if (key === '0') return { type: 'command', name: 'zoom-reset' };
    if (shift && key === 'i') return { type: 'command', name: 'devtools' };
    // Never let Ctrl+W close the whole app / tab by accident.
    if (key === 'w') return { type: 'noop' };
    return null;
  }

  if (alt && !ctrl) {
    if (key === 'arrowleft') return { type: 'command', name: 'back' };
    if (key === 'arrowright') return { type: 'command', name: 'forward' };
    return null;
  }

  if (key === 'f5') return { type: 'command', name: 'reload' };
  if (key === 'f12') return { type: 'command', name: 'devtools' };

  return null;
}

module.exports = { commandForInput };
