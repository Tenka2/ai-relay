'use strict';

const { Menu, WebContentsView, clipboard, session, shell } = require('electron');
const { isTrustedUrl, shouldOpenInApp } = require('../shared/links');
const { commandForInput } = require('../shared/keymap');
const { buildChromeUserAgent } = require('../shared/user-agent');
const { clampZoom, zoomPercent } = require('../shared/zoom');
const { applyChromeIdentity } = require('./identity');

// Voice mode needs the microphone, chat apps use the clipboard and
// notifications. Everything else (geolocation, MIDI, ...) stays denied.
const ALLOWED_PERMISSIONS = new Set([
  'clipboard-read',
  'clipboard-sanitized-write',
  'notifications',
  'fullscreen',
  'media',
  'pointerLock',
]);

const BACKGROUND = '#0d0f13';

/**
 * Owns one persistent WebContentsView per service. Views are created lazily,
 * kept alive after the first visit and only toggled visible, which is what
 * makes switching instant and preserves scroll position, drafts and streams.
 */
class ViewManager {
  constructor({ win, services, store, chromeHeight, send, onCommand }) {
    this.win = win;
    this.services = services;
    this.byId = new Map(services.map((service) => [service.id, service]));
    this.store = store;
    this.chromeHeight = chromeHeight;
    this.send = send;
    this.onCommand = onCommand;
    this.views = new Map();
    this.preparedSessions = new Set();
    this.activeId = null;
    this.overlayOpen = false;
    this.zoom = { ...store.get('zoom', {}) };
    this.defaultUserAgent = buildChromeUserAgent();
  }

  bounds() {
    const [width, height] = this.win.getContentSize();
    return {
      x: 0,
      y: this.chromeHeight,
      width: Math.max(0, width),
      height: Math.max(0, height - this.chromeHeight),
    };
  }

  layout() {
    const bounds = this.bounds();
    for (const view of this.views.values()) view.setBounds(bounds);
  }

  activeView() {
    return this.activeId ? this.views.get(this.activeId) ?? null : null;
  }

  activeService() {
    return this.activeId ? this.byId.get(this.activeId) ?? null : null;
  }

  setViewVisible(view, visible) {
    if (typeof view.setVisible === 'function') {
      view.setVisible(visible);
      return;
    }
    // Fallback for older Electron: reparenting keeps the page alive too.
    try {
      if (visible) this.win.contentView.addChildView(view);
      else this.win.contentView.removeChildView(view);
    } catch {
      // Already attached/detached.
    }
  }

  prepareSession(service) {
    if (this.preparedSessions.has(service.partition)) return;
    this.preparedSessions.add(service.partition);

    const ses = session.fromPartition(service.partition);
    applyChromeIdentity(ses, service.userAgent || this.defaultUserAgent);

    const hosts = service.hosts;
    const trusted = (url) => isTrustedUrl(url, hosts);
    ses.setPermissionRequestHandler((_wc, permission, callback, details) => {
      callback(ALLOWED_PERMISSIONS.has(permission) && trusted(details?.requestingUrl));
    });
    ses.setPermissionCheckHandler((_wc, permission, origin) =>
      ALLOWED_PERMISSIONS.has(permission) && trusted(origin),
    );
  }

  getOrCreate(service) {
    const existing = this.views.get(service.id);
    if (existing) return existing;

    this.prepareSession(service);

    const view = new WebContentsView({
      webPreferences: {
        partition: service.partition,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        spellcheck: true,
        // Keep hidden conversations (streaming answers, timers) responsive.
        backgroundThrottling: false,
      },
    });

    try {
      view.setBackgroundColor(BACKGROUND);
    } catch {
      // Not fatal.
    }

    this.win.contentView.addChildView(view);
    this.setViewVisible(view, false);
    view.setBounds(this.bounds());
    this.views.set(service.id, view);

    this.wire(service, view);
    view.webContents.setZoomLevel(clampZoom(this.zoom[service.id] ?? 0));
    view.webContents.loadURL(service.url).catch(() => {
      // did-fail-load reports the details to the UI.
    });

    return view;
  }

  wire(service, view) {
    const wc = view.webContents;

    wc.setWindowOpenHandler(({ url }) => this.handleWindowOpen(service, url));

    wc.on('did-create-window', (child) => {
      child.setMenuBarVisibility(false);
      child.webContents.setWindowOpenHandler(({ url }) => {
        if (shouldOpenInApp(url, service)) {
          return {
            action: 'allow',
            overrideBrowserWindowOptions: this.popupOptions(service),
          };
        }
        if (/^https?:/i.test(url)) shell.openExternal(url).catch(() => {});
        return { action: 'deny' };
      });
    });

    wc.on('did-start-loading', () => {
      this.send({ type: 'status', id: service.id, loading: true });
    });

    wc.on('did-stop-loading', () => {
      this.send({ type: 'status', id: service.id, loading: false });
      this.sendNav(service.id);
    });

    wc.on('did-navigate', () => this.sendNav(service.id));
    wc.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
      if (isMainFrame) this.sendNav(service.id);
    });

    wc.on('page-title-updated', (_event, title) => {
      if (service.id !== this.activeId) {
        this.send({ type: 'activity', id: service.id, active: true });
      }
      this.send({ type: 'title', id: service.id, title: String(title || '') });
    });

    wc.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
      if (!isMainFrame || code === -3) return; // -3 = user aborted
      this.send({
        type: 'toast',
        kind: 'error',
        message: `${service.name}: ${description || 'не вдалося завантажити'} (${code})`,
      });
    });

    wc.on('render-process-gone', (_event, details) => {
      this.send({
        type: 'toast',
        kind: 'error',
        message: `${service.name}: сторінка впала (${details.reason}). Натисніть ⟳.`,
      });
    });

    wc.on('before-input-event', (event, input) => {
      const command = commandForInput(input, this.services.length);
      if (!command) return;
      event.preventDefault();
      this.dispatch(command);
    });

    wc.on('context-menu', (_event, params) => {
      this.showContextMenu(service, view, params);
    });
  }

  popupOptions(service) {
    return {
      width: 560,
      height: 720,
      title: service.name,
      autoHideMenuBar: true,
      backgroundColor: '#ffffff',
      webPreferences: {
        partition: service.partition,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    };
  }

  handleWindowOpen(service, url) {
    if (!/^https?:/i.test(url)) return { action: 'deny' };

    if (shouldOpenInApp(url, service)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: this.popupOptions(service),
      };
    }

    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  }

  showContextMenu(service, view, params) {
    const wc = view.webContents;
    const template = [];

    if (params.linkURL) {
      const linkUrl = /^https?:/i.test(params.linkURL) ? params.linkURL : null;
      if (linkUrl) {
        template.push(
          {
            label: 'Відкрити посилання в системному браузері',
            click: () => shell.openExternal(linkUrl).catch(() => {}),
          },
          {
            label: 'Копіювати адресу посилання',
            click: () => clipboard.writeText(linkUrl),
          },
          { type: 'separator' },
        );
      }
    }

    if (params.isEditable) {
      template.push(
        { role: 'undo', label: 'Скасувати' },
        { role: 'redo', label: 'Повторити' },
        { type: 'separator' },
        { role: 'cut', label: 'Вирізати' },
        { role: 'copy', label: 'Копіювати' },
        { role: 'paste', label: 'Вставити' },
        { role: 'selectAll', label: 'Виділити все' },
        { type: 'separator' },
      );
    } else if (params.selectionText) {
      template.push({ role: 'copy', label: 'Копіювати' }, { type: 'separator' });
    }

    template.push(
      {
        label: 'Назад',
        enabled: this.canGoBack(wc),
        click: () => this.goBack(),
      },
      {
        label: 'Вперед',
        enabled: this.canGoForward(wc),
        click: () => this.goForward(),
      },
      { label: 'Перезавантажити', click: () => wc.reload() },
      { type: 'separator' },
      {
        label: 'Відкрити поточну сторінку в браузері',
        click: () => {
          const current = wc.getURL();
          if (/^https?:/i.test(current)) shell.openExternal(current).catch(() => {});
        },
      },
      {
        label: 'Інструменти розробника',
        click: () => wc.openDevTools({ mode: 'detach' }),
      },
    );

    Menu.buildFromTemplate(template).popup({ window: this.win });
  }

  canGoBack(wc) {
    try {
      if (wc.navigationHistory) return wc.navigationHistory.canGoBack();
      return wc.canGoBack();
    } catch {
      return false;
    }
  }

  canGoForward(wc) {
    try {
      if (wc.navigationHistory) return wc.navigationHistory.canGoForward();
      return wc.canGoForward();
    } catch {
      return false;
    }
  }

  navOf(id) {
    const view = this.views.get(id);
    if (!view) {
      return {
        url: '',
        title: '',
        canGoBack: false,
        canGoForward: false,
        loading: false,
      };
    }
    const wc = view.webContents;
    return {
      url: wc.getURL(),
      title: wc.getTitle(),
      canGoBack: this.canGoBack(wc),
      canGoForward: this.canGoForward(wc),
      loading: wc.isLoading(),
    };
  }

  sendNav(id) {
    if (id !== this.activeId) return;
    this.send({ type: 'nav', id, nav: this.navOf(id) });
  }

  activate(id, { focus = true } = {}) {
    const service = this.byId.get(id);
    if (!service) return false;

    const view = this.getOrCreate(service);
    const changed = this.activeId !== id;

    if (changed && this.activeId) {
      const previous = this.views.get(this.activeId);
      if (previous) this.setViewVisible(previous, false);
    }

    this.activeId = id;
    view.setBounds(this.bounds());
    this.setViewVisible(view, !this.overlayOpen);

    if (focus && !this.overlayOpen) view.webContents.focus();

    if (changed) {
      this.store.set('lastService', id);
      this.send({
        type: 'active',
        id,
        nav: this.navOf(id),
        zoom: clampZoom(this.zoom[id] ?? 0),
      });
    }
    this.send({ type: 'activity', id, active: false });
    return true;
  }

  cycle(direction = 1) {
    const ids = this.services.map((service) => service.id);
    if (ids.length === 0) return;
    const current = Math.max(0, ids.indexOf(this.activeId));
    const next = ids[(current + direction + ids.length) % ids.length];
    this.activate(next);
  }

  dispatch(command) {
    switch (command?.type) {
      case 'activate-index': {
        const service = this.services[command.index];
        if (service) this.activate(service.id);
        break;
      }
      case 'cycle':
        this.cycle(command.direction);
        break;
      case 'palette':
        this.openPalette();
        break;
      case 'command':
        this.onCommand?.(command.name);
        break;
      default:
        break;
    }
  }

  openPalette() {
    this.setOverlay(true);
    this.win.webContents.focus();
    this.send({ type: 'palette-open' });
  }

  setOverlay(open) {
    this.overlayOpen = Boolean(open);
    const view = this.activeView();
    if (view) this.setViewVisible(view, !this.overlayOpen);
    if (!this.overlayOpen && view) view.webContents.focus();
  }

  goBack() {
    const wc = this.activeView()?.webContents;
    if (!wc) return;
    try {
      wc.navigationHistory.goBack();
    } catch {
      // Nothing to go back to.
    }
  }

  goForward() {
    const wc = this.activeView()?.webContents;
    if (!wc) return;
    try {
      wc.navigationHistory.goForward();
    } catch {
      // Nothing to go forward to.
    }
  }

  goHome() {
    const service = this.activeService();
    const view = this.activeView();
    if (!service || !view) return;
    view.webContents.loadURL(service.url).catch(() => {});
  }

  reload(hard = false) {
    const wc = this.activeView()?.webContents;
    if (!wc) return;
    if (hard) wc.reloadIgnoringCache();
    else wc.reload();
  }

  stop() {
    this.activeView()?.webContents.stop();
  }

  setZoom(level, id = this.activeId) {
    if (!id) return;
    const next = clampZoom(level);
    this.zoom[id] = next;
    this.store.set('zoom', { ...this.zoom });

    const view = this.views.get(id);
    if (view) view.webContents.setZoomLevel(next);

    this.send({ type: 'zoom', id, level: next, percent: zoomPercent(next) });
  }

  zoomBy(delta) {
    this.setZoom((this.zoom[this.activeId] ?? 0) + delta);
  }

  resetZoom() {
    this.setZoom(0);
  }

  openDevTools() {
    this.activeView()?.webContents.openDevTools({ mode: 'detach' });
  }

  async logout(id) {
    const service = this.byId.get(id);
    if (!service) return false;

    const ses = session.fromPartition(service.partition);
    await ses.clearStorageData();
    await ses.clearCache();

    const view = this.views.get(id);
    if (view) {
      await view.webContents.loadURL(service.url).catch(() => {});
    }
    return true;
  }

  dispose() {
    for (const view of this.views.values()) {
      try {
        this.win.contentView.removeChildView(view);
      } catch {
        // Window is already gone.
      }
      try {
        view.webContents.close();
      } catch {
        // Already destroyed.
      }
    }
    this.views.clear();
  }
}

module.exports = { ViewManager };
