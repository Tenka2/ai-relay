'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * Tiny JSON store for window bounds, last service and zoom levels. Writes are
 * debounced and atomic (tmp file + rename) so a crash cannot corrupt config.
 */
class Store {
  constructor(file) {
    this.file = file;
    this.timer = null;
    this.data = {};
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        this.data = parsed;
      }
    } catch {
      // Missing or broken config: start from defaults.
    }
  }

  get(key, fallback) {
    const value = this.data[key];
    return value === undefined ? fallback : value;
  }

  set(key, value) {
    this.data[key] = value;
    this.scheduleSave();
  }

  scheduleSave() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 300);
    if (typeof this.timer.unref === 'function') this.timer.unref();
  }

  save() {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true, mode: 0o700 });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, `${JSON.stringify(this.data, null, 2)}\n`, { mode: 0o600 });
      fs.renameSync(tmp, this.file);
      fs.chmodSync(this.file, 0o600);
    } catch (error) {
      console.error('[ai-relay] failed to save config:', error.message);
    }
  }

  flush() {
    clearTimeout(this.timer);
    this.save();
  }
}

module.exports = { Store };
