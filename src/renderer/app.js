'use strict';

const api = window.relay;
const { normalizeLanguage, translate } = window.RelayI18n;

const SERVICE_HINTS = ['Ctrl+1', 'Ctrl+2', 'Ctrl+3', 'Ctrl+4', 'Ctrl+5', 'Ctrl+6', 'Ctrl+7', 'Ctrl+8', 'Ctrl+9'];
const ZOOM_MIN_LEVEL = -4;
const ZOOM_MAX_LEVEL = 5;

const COMMANDS = [
  { id: 'reload', hint: 'Ctrl+R' },
  { id: 'hard-reload', hint: 'Ctrl+Shift+R' },
  { id: 'back', hint: 'Alt+←', needs: 'back' },
  { id: 'forward', hint: 'Alt+→', needs: 'forward' },
  { id: 'home' },
  { id: 'external', hint: '↗' },
  { id: 'copy-url' },
  { id: 'zoom-in', hint: 'Ctrl+=' },
  { id: 'zoom-out', hint: 'Ctrl+-' },
  { id: 'zoom-reset', hint: 'Ctrl+0' },
  { id: 'language' },
  { id: 'devtools', hint: 'Ctrl+Shift+I' },
  { id: 'logout', danger: true },
  { id: 'about' },
];

const COMMAND_ICONS = {
  reload: ['M20 4v7h-7', 'M20 11a8 8 0 1 0-2.3 6.1'],
  'hard-reload': ['M20 4v7h-7', 'M20 11a8 8 0 1 0-2.3 6.1'],
  back: ['M19 12H5', 'M12 19l-7-7 7-7'],
  forward: ['M5 12h14', 'M12 5l7 7-7 7'],
  home: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z'],
  external: [
    'M14 5h5v5',
    'M19 5l-8 8',
    'M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4',
  ],
  'copy-url': ['M9 9h10v10H9z', 'M5 15V5h10'],
  'zoom-in': ['M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z', 'M21 21l-4.3-4.3', 'M8 11h6', 'M11 8v6'],
  'zoom-out': ['M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z', 'M21 21l-4.3-4.3', 'M8 11h6'],
  'zoom-reset': ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'],
  language: [
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    'M2 12h20',
    'M12 2a15 15 0 0 1 0 20',
    'M12 2a15 15 0 0 0 0 20',
  ],
  devtools: ['M8 9l-3 3 3 3', 'M16 9l3 3-3 3', 'M13 5l-2 14'],
  logout: [
    'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3',
    'M10 17l5-5-5-5',
    'M15 12H3',
  ],
  about: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-4', 'M12 8h.01'],
};

function createIcon(paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

const state = {
  services: [],
  activeId: null,
  nav: emptyNav(),
  loading: new Map(),
  activity: new Set(),
  nativeFrame: false,
  maximized: false,
  zoomLevel: 0,
  zoomPercent: 100,
  language: 'en',
  version: '',
  paletteOpen: false,
  paletteItems: [],
  paletteIndex: 0,
};

const els = {
  titlebar: document.getElementById('titlebar'),
  tabs: document.getElementById('tabs'),
  status: document.getElementById('status'),
  zoomOut: document.getElementById('zoom-out'),
  zoomReset: document.getElementById('zoom-reset'),
  zoomIn: document.getElementById('zoom-in'),
  origin: document.getElementById('origin'),
  back: document.getElementById('back'),
  forward: document.getElementById('forward'),
  reload: document.getElementById('reload'),
  paletteBtn: document.getElementById('palette-btn'),
  languageBtn: document.getElementById('language-btn'),
  languageLabel: document.getElementById('language-label'),
  overlay: document.getElementById('overlay'),
  input: document.getElementById('palette-input'),
  list: document.getElementById('palette-list'),
  paletteVersion: document.getElementById('palette-version'),
  winMin: document.getElementById('win-min'),
  winMax: document.getElementById('win-max'),
  winClose: document.getElementById('win-close'),
};

function t(key, vars) {
  return translate(state.language, key, vars);
}

function emptyNav() {
  return {
    url: '',
    title: '',
    canGoBack: false,
    canGoForward: false,
    loading: false,
  };
}

function applyLanguage() {
  document.documentElement.lang = state.language;

  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    el.title = t(el.dataset.i18nTitle);
  }
  for (const el of document.querySelectorAll('[data-i18n-aria-label]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  }
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }

  els.languageLabel.textContent = state.language === 'uk' ? 'UK' : 'EN';
  const languageTitle =
    state.language === 'en' ? t('switchToUkrainian') : t('switchToEnglish');
  els.languageBtn.title = languageTitle;
  els.languageBtn.setAttribute('aria-label', languageTitle);

  els.paletteVersion.textContent = state.version ? `AI Relay ${state.version}` : 'AI Relay';
  updateNav();
  updateZoom();
  updateWindowControls();

  if (state.paletteOpen) {
    state.paletteItems = buildPaletteItems(els.input.value);
    renderPalette();
  }
}

async function toggleLanguage() {
  const next = state.language === 'en' ? 'uk' : 'en';
  await api.setLanguage(next);
}

/* ---------- Rendering ---------- */

function renderTabs() {
  els.tabs.replaceChildren();

  state.services.forEach((service, index) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.dataset.id = service.id;
    tab.setAttribute('role', 'tab');
    tab.title = `${service.name} (${SERVICE_HINTS[index] || `Ctrl+${index + 1}`})`;
    tab.style.setProperty('--service-color', service.color);

    const dot = document.createElement('span');
    dot.className = 'tab-dot';

    const label = document.createElement('span');
    label.className = 'tab-label';
    label.textContent = service.name;

    const spinner = document.createElement('span');
    spinner.className = 'tab-spinner';
    spinner.hidden = true;

    const activity = document.createElement('span');
    activity.className = 'tab-activity';
    activity.hidden = true;

    tab.append(dot, label, spinner, activity);
    tab.addEventListener('click', () => {
      closePalette();
      void api.activate(service.id);
    });

    els.tabs.append(tab);
  });

  updateTabs();
}

function updateTabs() {
  for (const tab of els.tabs.children) {
    const id = tab.dataset.id;
    const active = id === state.activeId;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;

    const spinner = tab.querySelector('.tab-spinner');
    if (spinner) spinner.hidden = !state.loading.get(id);

    const activity = tab.querySelector('.tab-activity');
    if (activity) activity.hidden = !state.activity.has(id);
  }
}

function updateNav() {
  els.back.disabled = !state.nav.canGoBack;
  els.forward.disabled = !state.nav.canGoForward;

  const loading = Boolean(state.nav.loading);
  document.body.classList.toggle('is-loading', loading);
  els.reload.title = loading ? t('stopTitle') : t('reloadTitle');
  els.reload.setAttribute('aria-label', loading ? t('stopLabel') : t('reloadLabel'));

  updateOrigin();
}

function updateOrigin() {
  const url = state.nav.url || '';
  if (!url) {
    els.origin.hidden = true;
    return;
  }
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    host = '';
  }
  els.origin.hidden = !host;
  els.origin.textContent = host;
  els.origin.title = t('originTitleFull', { url });
}

function updateZoom() {
  els.zoomReset.textContent = `${state.zoomPercent}%`;
  els.zoomOut.disabled = state.zoomLevel <= ZOOM_MIN_LEVEL;
  els.zoomIn.disabled = state.zoomLevel >= ZOOM_MAX_LEVEL;
}

function updateWindowControls() {
  document.body.classList.toggle('is-maximized', state.maximized);
  const label = state.maximized ? t('restoreTitle') : t('maximizeTitle');
  els.winMax.title = label;
  els.winMax.setAttribute('aria-label', state.maximized ? t('restoreLabel') : t('maximizeLabel'));
}

let statusTimer = null;

function showStatus(message, kind = 'info') {
  els.status.textContent = message;
  els.status.title = message;
  els.status.dataset.kind = kind;
  els.status.hidden = false;

  clearTimeout(statusTimer);
  statusTimer = setTimeout(
    () => {
      els.status.hidden = true;
    },
    kind === 'error' ? 6000 : 2200,
  );
}

/* ---------- Palette ---------- */

function matches(text, query) {
  const haystack = String(text).toLowerCase();
  if (haystack.includes(query)) return true;
  let index = 0;
  for (const char of haystack) {
    if (char === query[index]) index += 1;
    if (index === query.length) return true;
  }
  return false;
}

function buildPaletteItems(query) {
  const items = [];

  state.services.forEach((service, index) => {
    items.push({
      kind: 'service',
      id: service.id,
      label: service.name,
      hint: SERVICE_HINTS[index] || '',
      color: service.color,
      badge: service.id === state.activeId ? t('paletteActive') : '',
      keywords: `${service.id} ${service.name} ${service.url}`,
    });
  });

  for (const command of COMMANDS) {
    if (command.needs === 'back' && !state.nav.canGoBack) continue;
    if (command.needs === 'forward' && !state.nav.canGoForward) continue;
    const label = t(`cmd.${command.id}`);
    items.push({
      kind: 'command',
      id: command.id,
      label,
      hint: command.hint || '',
      danger: Boolean(command.danger),
      keywords: `${t(`cmdKeywords.${command.id}`)} ${label}`,
    });
  }

  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter(
    (item) => matches(item.label, needle) || matches(item.keywords, needle),
  );
}

function openPalette() {
  if (state.paletteOpen) return;

  state.paletteOpen = true;
  state.paletteIndex = 0;
  els.overlay.hidden = false;
  els.input.value = '';
  state.paletteItems = buildPaletteItems('');
  renderPalette();

  void api.setOverlay(true);
  els.input.focus();
  els.input.select();
}

function closePalette() {
  if (!state.paletteOpen) return;

  state.paletteOpen = false;
  els.overlay.hidden = true;
  void api.setOverlay(false);
}

function renderPalette() {
  els.list.replaceChildren();

  if (state.paletteItems.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'palette-empty';
    empty.textContent = t('paletteEmpty');
    els.list.append(empty);
    return;
  }

  state.paletteIndex = Math.min(
    Math.max(state.paletteIndex, 0),
    state.paletteItems.length - 1,
  );

  state.paletteItems.forEach((item, index) => {
    const row = document.createElement('li');
    row.className = 'palette-item';
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(index === state.paletteIndex));
    if (index === state.paletteIndex) row.classList.add('is-selected');
    if (item.danger) row.classList.add('is-danger');

    const icon = document.createElement('span');
    icon.className = 'palette-icon';
    if (item.kind === 'service') {
      icon.classList.add('is-service');
      icon.style.setProperty('--item-color', item.color);
      icon.textContent = item.label.slice(0, 1).toUpperCase();
    } else if (COMMAND_ICONS[item.id]) {
      icon.append(createIcon(COMMAND_ICONS[item.id]));
    } else {
      icon.textContent = '·';
    }

    const text = document.createElement('span');
    text.className = 'palette-text';

    const label = document.createElement('span');
    label.className = 'palette-label';
    label.textContent = item.label;
    text.append(label);

    if (item.badge) {
      const badge = document.createElement('span');
      badge.className = 'palette-badge';
      badge.textContent = item.badge;
      text.append(badge);
    }

    row.append(icon, text);

    if (item.hint) {
      const hint = document.createElement('kbd');
      hint.className = 'palette-hint';
      hint.textContent = item.hint;
      row.append(hint);
    }

    row.addEventListener('mousemove', () => {
      if (state.paletteIndex === index) return;
      state.paletteIndex = index;
      updatePaletteSelection();
    });
    row.addEventListener('mousedown', (event) => event.preventDefault());
    row.addEventListener('click', () => void runPaletteItem(index));

    els.list.append(row);
  });

  scrollSelectedIntoView();
}

function updatePaletteSelection() {
  Array.from(els.list.children).forEach((child, index) => {
    const selected = index === state.paletteIndex;
    child.classList.toggle('is-selected', selected);
    child.setAttribute('aria-selected', String(selected));
  });
  scrollSelectedIntoView();
}

function scrollSelectedIntoView() {
  const selected = els.list.children[state.paletteIndex];
  if (selected) selected.scrollIntoView({ block: 'nearest' });
}

function movePalette(delta) {
  const total = state.paletteItems.length;
  if (total === 0) return;
  state.paletteIndex = (state.paletteIndex + delta + total) % total;
  updatePaletteSelection();
}

async function runPaletteItem(index) {
  const item = state.paletteItems[index];
  if (!item) return;

  if (item.kind === 'service') {
    await api.activate(item.id);
    closePalette();
    return;
  }

  closePalette();
  if (item.id === 'language') {
    await toggleLanguage();
    return;
  }
  await api.command(item.id);
}

/* ---------- Events ---------- */

function handleEvent(event) {
  if (!event || typeof event !== 'object') return;

  switch (event.type) {
    case 'active':
      state.activeId = event.id;
      state.nav = event.nav || emptyNav();
      if (typeof event.zoomLevel === 'number') state.zoomLevel = event.zoomLevel;
      if (typeof event.zoomPercent === 'number') state.zoomPercent = event.zoomPercent;
      state.activity.delete(event.id);
      state.loading.set(event.id, Boolean(state.nav.loading));
      updateTabs();
      updateNav();
      updateZoom();
      break;

    case 'status':
      state.loading.set(event.id, Boolean(event.loading));
      if (event.id === state.activeId) {
        state.nav = { ...state.nav, loading: Boolean(event.loading) };
        updateNav();
      }
      updateTabs();
      break;

    case 'nav':
      if (event.id !== state.activeId) break;
      state.nav = event.nav || state.nav;
      updateNav();
      break;

    case 'activity':
      if (event.active) state.activity.add(event.id);
      else state.activity.delete(event.id);
      updateTabs();
      break;

    case 'zoom':
      if (event.id && event.id !== state.activeId) break;
      if (typeof event.level === 'number') state.zoomLevel = event.level;
      if (typeof event.percent === 'number') state.zoomPercent = event.percent;
      updateZoom();
      showStatus(t('zoomStatus', { percent: state.zoomPercent }));
      break;

    case 'language':
      state.language = normalizeLanguage(event.language);
      applyLanguage();
      break;

    case 'toast':
      showStatus(event.message, event.kind === 'error' ? 'error' : 'info');
      break;

    case 'palette-open':
      openPalette();
      break;

    case 'window':
      state.maximized = Boolean(event.maximized);
      updateWindowControls();
      break;

    default:
      break;
  }
}

/* ---------- Keyboard ---------- */

function isAppShortcut(event) {
  const key = String(event.key || '').toLowerCase();
  const mod = event.ctrlKey || event.metaKey;

  if (mod && ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'k', 'r', 'w'].includes(key)) {
    return true;
  }
  if (mod && ['tab', '=', '+', '-', '0'].includes(key)) return true;
  if (mod && event.shiftKey && key === 'i') return true;
  if (event.altKey && (key === 'arrowleft' || key === 'arrowright')) return true;
  if (key === 'f5' || key === 'f12') return true;
  return false;
}

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented) return;

  if (state.paletteOpen) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
    }
    return;
  }

  if (!isAppShortcut(event)) return;
  event.preventDefault();

  void api.shortcut({
    key: event.key,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
  });
});

/* ---------- Wiring ---------- */

els.tabs.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const ids = state.services.map((service) => service.id);
  if (ids.length === 0) return;
  event.preventDefault();
  const current = Math.max(0, ids.indexOf(state.activeId));
  const delta = event.key === 'ArrowRight' ? 1 : -1;
  void api.activate(ids[(current + delta + ids.length) % ids.length]);
});

els.back.addEventListener('click', () => void api.command('back'));
els.forward.addEventListener('click', () => void api.command('forward'));
els.reload.addEventListener('click', () =>
  void api.command(state.nav.loading ? 'stop' : 'reload'),
);
els.paletteBtn.addEventListener('click', () => openPalette());
els.languageBtn.addEventListener('click', () => void toggleLanguage());
els.zoomOut.addEventListener('click', () => void api.command('zoom-out'));
els.zoomReset.addEventListener('click', () => void api.command('zoom-reset'));
els.zoomIn.addEventListener('click', () => void api.command('zoom-in'));
els.origin.addEventListener('click', () => void api.command('copy-url'));

els.winMin.addEventListener('click', () => api.windowControl('minimize'));
els.winMax.addEventListener('click', () => api.windowControl('maximize'));
els.winClose.addEventListener('click', () => api.windowControl('close'));

els.titlebar.addEventListener('dblclick', (event) => {
  if (state.nativeFrame) return;
  if (event.target.closest('button, input, kbd, .tab')) return;
  void api.windowControl('maximize');
});

els.overlay.addEventListener('mousedown', (event) => {
  if (event.target === els.overlay) closePalette();
});

els.input.addEventListener('input', () => {
  state.paletteItems = buildPaletteItems(els.input.value);
  state.paletteIndex = 0;
  renderPalette();
});

els.input.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    movePalette(1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    movePalette(-1);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    void runPaletteItem(state.paletteIndex);
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    closePalette();
  }
});

/* ---------- Boot ---------- */

async function init() {
  api.onEvent(handleEvent);

  const initial = await api.getState();
  if (!initial) return;

  state.services = Array.isArray(initial.services) ? initial.services : [];
  state.activeId = initial.activeId || null;
  state.nav = initial.nav || emptyNav();
  state.nativeFrame = Boolean(initial.nativeFrame);
  state.maximized = Boolean(initial.maximized);
  state.zoomLevel = typeof initial.zoomLevel === 'number' ? initial.zoomLevel : 0;
  state.zoomPercent = typeof initial.zoomPercent === 'number' ? initial.zoomPercent : 100;
  state.language = normalizeLanguage(initial.language);
  state.version = initial.version || '';

  if (state.activeId) state.loading.set(state.activeId, Boolean(state.nav.loading));

  document.body.classList.toggle('native-frame', state.nativeFrame);
  applyLanguage();
  renderTabs();
}

void init();
