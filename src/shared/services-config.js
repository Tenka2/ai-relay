'use strict';

const { parseHttpUrl } = require('./links');

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const RESERVED_IDS = new Set(['new', 'api', 'settings', 'about', 'relay']);

/**
 * Validates and normalizes a user-provided service entry from services.json.
 *
 * @param {unknown} raw
 * @param {Set<string>} existingIds
 * @returns {null | { id: string, name: string, url: string, color: string, hosts: string[], custom: true }}
 */
function normalizeCustomService(raw, existingIds = new Set()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const id = String(raw.id || '').trim().toLowerCase();
  if (!ID_PATTERN.test(id) || RESERVED_IDS.has(id) || existingIds.has(id)) {
    return null;
  }

  const name = String(raw.name || '').trim().slice(0, 24);
  if (!name) return null;

  const url = parseHttpUrl(raw.url);
  if (!url) return null;

  let hosts = [];
  if (Array.isArray(raw.hosts)) {
    hosts = raw.hosts
      .filter((host) => typeof host === 'string')
      .map((host) => host.trim().toLowerCase())
      .filter((host) => /^[a-z0-9.-]+$/.test(host) && !host.includes('..'));
  }
  if (hosts.length === 0) hosts = [url.hostname.toLowerCase()];

  const color = COLOR_PATTERN.test(String(raw.color || ''))
    ? String(raw.color)
    : '#6b7280';

  return {
    id,
    name,
    url: url.toString(),
    color: color.toLowerCase(),
    hosts,
    custom: true,
  };
}

module.exports = { ID_PATTERN, normalizeCustomService };
