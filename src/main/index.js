'use strict';

const path = require('node:path');
const {
  app,
  BrowserWindow,
  Menu,
  clipboard,
  dialog,
  ipcMain,
  screen,
  shell,
} = require('electron');

const { loadServices } = require('./services');
const { Store } = require('./store');
const { ViewManager } = require('./view-manager');
const { normalizeLanguage, translate } = require('../shared/i18n');
const { commandForInput } = require('../shared/keymap');

const CHROME_HEIGHT = 48;
const NATIVE_FRAME = process.env.AI_RELAY_NATIVE_FRAME === '1';
const IS_DEV = process.argv.includes('--dev');
const PROJECT_URL = 'https://github.com/Tenka2/ai-relay';
const WINDOW_DEFAULTS = { width: 1280, height: 860 };

// Keep the config directory predictable: ~/.config/ai-relay on Linux,
// %APPDATA%\ai-relay on Windows.
app.setName('ai-relay');
if (process.platform === 'win32') {
  app.setAppUserModelId('io.github.tenka2.ai-relay');
}

let mainWindow = null;
let viewManager = null;
let store = null;
let services = [];
let language = 'en';

const COMMANDS = new Set([
  'reload',
  'hard-reload',
  'stop',
  'back',
  'forward',
  'home',
  'external',
  'copy-url',
  'zoom-in',
  'zoom-out',
  'zoom-reset',
  'devtools',
  'logout',
  'about',
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();

    const id = serviceFromArgv(argv);
    if (id && viewManager) viewManager.activate(id);
  });

  app
    .whenReady()
    .then(bootstrap)
    .catch((error) => {
      console.error('[ai-relay] failed to start:', error);
      app.quit();
    });
}

async function bootstrap() {
  Menu.setApplicationMenu(null);

  store = new Store(path.join(app.getPath('userData'), 'config.json'));
  language = normalizeLanguage(store.get('language', 'en'));
  services = loadServices(app.getPath('userData'));

  registerIpc();
  createWindow();

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => store?.flush());
}

function createWindow() {
  const bounds = ensureVisibleBounds(store.get('window', {}));

  const win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    ...(bounds.x !== undefined ? { x: bounds.x, y: bounds.y } : {}),
    minWidth: 880,
    minHeight: 560,
    show: false,
    frame: NATIVE_FRAME,
    backgroundColor: '#0d0f13',
    title: 'AI Relay',
    icon: path.join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: IS_DEV,
    },
  });

  mainWindow = win;
  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => event.preventDefault());

  viewManager = new ViewManager({
    win,
    services,
    store,
    chromeHeight: CHROME_HEIGHT,
    send: (payload) => {
      if (!win.isDestroyed()) win.webContents.send('relay:event', payload);
    },
    onCommand: runCommand,
    t,
  });

  wireWindow(win);
  win.loadFile(path.join(__dirname, '../renderer/index.html'));

  const initialId = serviceFromArgv(process.argv) || store.get('lastService', services[0]?.id);
  if (initialId && services.some((service) => service.id === initialId)) {
    viewManager.activate(initialId, { focus: false });
  }
}

function wireWindow(win) {
  let saveTimer = null;

  const persistBounds = () => {
    if (!win.isMaximized() && !win.isFullScreen()) {
      store.set('window', win.getBounds());
    }
  };
  const schedulePersist = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistBounds, 400);
  };

  const sendWindowState = () => {
    if (win.isDestroyed()) return;
    win.webContents.send('relay:event', {
      type: 'window',
      maximized: win.isMaximized(),
    });
  };

  win.on('resize', () => {
    viewManager?.layout();
    schedulePersist();
  });
  win.on('move', schedulePersist);
  win.on('maximize', () => {
    store.set('windowMaximized', true);
    viewManager?.layout();
    sendWindowState();
  });
  win.on('unmaximize', () => {
    store.set('windowMaximized', false);
    viewManager?.layout();
    sendWindowState();
  });
  win.on('enter-full-screen', sendWindowState);
  win.on('leave-full-screen', sendWindowState);

  win.on('closed', () => {
    viewManager?.dispose();
    viewManager = null;
    mainWindow = null;
  });

  win.once('ready-to-show', () => {
    win.show();
    if (store.get('windowMaximized', false)) win.maximize();
    viewManager?.layout();
    viewManager?.activeView()?.webContents.focus();
    sendWindowState();
  });
}

function ensureVisibleBounds(saved) {
  const width = Number.isFinite(saved?.width)
    ? Math.max(880, Math.round(saved.width))
    : WINDOW_DEFAULTS.width;
  const height = Number.isFinite(saved?.height)
    ? Math.max(560, Math.round(saved.height))
    : WINDOW_DEFAULTS.height;
  const x = Number.isFinite(saved?.x) ? Math.round(saved.x) : null;
  const y = Number.isFinite(saved?.y) ? Math.round(saved.y) : null;
  if (x === null || y === null) return { width, height };

  const visible = screen.getAllDisplays().some(({ workArea }) => {
    const overlapX =
      Math.min(x + width, workArea.x + workArea.width) - Math.max(x, workArea.x);
    const overlapY =
      Math.min(y + height, workArea.y + workArea.height) - Math.max(y, workArea.y);
    return overlapX > 120 && overlapY > 80;
  });

  return visible ? { x, y, width, height } : { width, height };
}

function serviceFromArgv(argv) {
  const args = Array.isArray(argv) ? argv.slice(1) : [];
  for (const arg of args) {
    if (typeof arg !== 'string' || arg.startsWith('-')) continue;
    const candidate = arg.toLowerCase();
    if (services.some((service) => service.id === candidate)) return candidate;
  }
  return null;
}

function t(key, vars) {
  return translate(language, key, vars);
}

function registerIpc() {
  const trusted = (event) => Boolean(mainWindow) && event.sender === mainWindow.webContents;

  ipcMain.handle('relay:state', (event) => (trusted(event) ? buildState() : null));

  ipcMain.handle('relay:activate', (event, id) => {
    if (!trusted(event) || typeof id !== 'string') return false;
    return viewManager ? viewManager.activate(id) : false;
  });

  ipcMain.handle('relay:command', (event, name) => {
    if (!trusted(event) || typeof name !== 'string' || !COMMANDS.has(name)) {
      return false;
    }
    runCommand(name);
    return true;
  });

  ipcMain.handle('relay:shortcut', (event, payload) => {
    if (!trusted(event) || !payload) return false;
    const command = commandForInput(
      {
        type: 'keyDown',
        key: String(payload.key || ''),
        control: Boolean(payload.ctrlKey),
        meta: Boolean(payload.metaKey),
        alt: Boolean(payload.altKey),
        shift: Boolean(payload.shiftKey),
      },
      services.length,
    );
    if (!command) return false;
    viewManager?.dispatch(command);
    return true;
  });

  ipcMain.handle('relay:overlay', (event, open) => {
    if (!trusted(event)) return false;
    viewManager?.setOverlay(Boolean(open));
    return true;
  });

  ipcMain.handle('relay:language', (event, value) => {
    if (!trusted(event)) return false;
    const next = normalizeLanguage(value);
    language = next;
    store.set('language', next);
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('relay:event', { type: 'language', language: next });
    }
    return true;
  });

  ipcMain.handle('relay:window', (event, action) => {
    if (!trusted(event) || !mainWindow) return false;
    if (action === 'minimize') {
      mainWindow.minimize();
    } else if (action === 'maximize') {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    } else if (action === 'close') {
      mainWindow.close();
    }
    return true;
  });
}

function buildState() {
  return {
    services: services.map(({ id, name, color, url, custom }) => ({
      id,
      name,
      color,
      url,
      custom,
    })),
    activeId: viewManager?.activeId ?? null,
    nav: viewManager?.navOf(viewManager.activeId) ?? null,
    zoomLevel: viewManager?.zoomLevelOf() ?? 0,
    zoomPercent: viewManager?.zoomPercentOf() ?? 100,
    nativeFrame: NATIVE_FRAME,
    maximized: mainWindow?.isMaximized() ?? false,
    language,
    version: app.getVersion(),
  };
}

function notify(message, kind = 'info') {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('relay:event', { type: 'toast', kind, message });
}

function runCommand(name) {
  if (!viewManager) return;

  switch (name) {
    case 'reload':
      viewManager.reload(false);
      break;
    case 'hard-reload':
      viewManager.reload(true);
      break;
    case 'stop':
      viewManager.stop();
      break;
    case 'back':
      viewManager.goBack();
      break;
    case 'forward':
      viewManager.goForward();
      break;
    case 'home':
      viewManager.goHome();
      break;
    case 'external': {
      const url = viewManager.activeView()?.webContents.getURL();
      if (url && /^https?:/i.test(url)) shell.openExternal(url).catch(() => {});
      break;
    }
    case 'copy-url': {
      const url = viewManager.activeView()?.webContents.getURL();
      if (url) {
        clipboard.writeText(url);
        notify(t('urlCopied'));
      }
      break;
    }
    case 'zoom-in':
      viewManager.zoomBy(0.5);
      break;
    case 'zoom-out':
      viewManager.zoomBy(-0.5);
      break;
    case 'zoom-reset':
      viewManager.resetZoom();
      break;
    case 'devtools':
      viewManager.openDevTools();
      break;
    case 'logout':
      void logoutActive();
      break;
    case 'about':
      shell.openExternal(PROJECT_URL).catch(() => {});
      break;
    default:
      break;
  }
}

async function logoutActive() {
  if (!viewManager || !mainWindow) return;
  const service = viewManager.activeService();
  if (!service) return;

  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    title: t('logoutTitle'),
    message: t('logoutMessage', { name: service.name }),
    detail: t('logoutDetail'),
    buttons: [t('logoutConfirm'), t('logoutCancel')],
    defaultId: 1,
    cancelId: 1,
    noLink: true,
  });

  if (response !== 0) return;
  await viewManager.logout(service.id);
  notify(t('sessionCleared', { name: service.name }));
}
