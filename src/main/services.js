'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { normalizeCustomService } = require('../shared/services-config');

const DEFAULT_SERVICES = [
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    color: '#d97757',
    hosts: ['claude.ai'],
    partition: 'persist:ai-relay-claude',
    custom: false,
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    color: '#10a37f',
    hosts: ['chatgpt.com', 'chat.openai.com'],
    partition: 'persist:ai-relay-chatgpt',
    custom: false,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    color: '#4e82ee',
    hosts: ['gemini.google.com'],
    partition: 'persist:ai-relay-gemini',
    custom: false,
  },
];

const SERVICES_TEMPLATE = {
  _readme:
    'Add your own services below, then restart AI Relay. Example: {"id":"perplexity","name":"Perplexity","url":"https://www.perplexity.ai/","color":"#20808d"}',
  services: [],
};

/**
 * Defaults plus anything the user put into `services.json` in the app's
 * userData directory. Invalid entries are skipped with a warning.
 *
 * @param {string} userDataDir
 */
function loadServices(userDataDir) {
  const services = DEFAULT_SERVICES.map((service) => ({ ...service }));
  const file = path.join(userDataDir, 'services.json');
  let raw = null;

  try {
    if (!fs.existsSync(file)) {
      fs.mkdirSync(userDataDir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(file, `${JSON.stringify(SERVICES_TEMPLATE, null, 2)}\n`, {
        mode: 0o600,
      });
    } else {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      try {
        fs.chmodSync(file, 0o600);
      } catch {
        // Best effort: the parent directory is private anyway.
      }
    }
  } catch (error) {
    console.error('[ai-relay] cannot read services.json:', error.message);
  }

  const entries = Array.isArray(raw?.services) ? raw.services : [];
  const ids = new Set(services.map((service) => service.id));

  for (const entry of entries) {
    const custom = normalizeCustomService(entry, ids);
    if (!custom) {
      console.warn('[ai-relay] skipped invalid service entry:', JSON.stringify(entry));
      continue;
    }
    ids.add(custom.id);
    services.push({
      ...custom,
      partition: `persist:ai-relay-${custom.id}`,
    });
  }

  return services;
}

module.exports = { DEFAULT_SERVICES, SERVICES_TEMPLATE, loadServices };
