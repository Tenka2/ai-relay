'use strict';

const DEFAULT_LANGUAGE = 'en';
const SUPPORTED_LANGUAGES = ['en', 'uk'];

const MESSAGES = {
  en: {
    tabsLabel: 'AI services',

    zoomOutTitle: 'Zoom out (Ctrl+-)',
    zoomOutLabel: 'Zoom out',
    zoomResetTitle: 'Reset zoom (Ctrl+0)',
    zoomResetLabel: 'Reset zoom',
    zoomInTitle: 'Zoom in (Ctrl+=)',
    zoomInLabel: 'Zoom in',
    zoomStatus: 'Zoom {percent}%',

    originTitle: 'Copy URL',
    originTitleFull: '{url}\nClick to copy URL',

    backTitle: 'Back (Alt+←)',
    backLabel: 'Back',
    forwardTitle: 'Forward (Alt+→)',
    forwardLabel: 'Forward',
    reloadTitle: 'Reload (Ctrl+R)',
    reloadLabel: 'Reload',
    stopTitle: 'Stop',
    stopLabel: 'Stop',

    paletteTitle: 'Command palette (Ctrl+K)',
    paletteLabel: 'Command palette',
    palettePlaceholder: 'Service or command…',
    paletteListLabel: 'Commands',
    paletteSelect: 'select',
    paletteOpen: 'open',
    paletteClose: 'close',
    paletteEmpty: 'Nothing found',
    paletteActive: 'active',

    switchToUkrainian: 'Switch language to Ukrainian',
    switchToEnglish: 'Switch language to English',

    minimizeTitle: 'Minimize',
    minimizeLabel: 'Minimize',
    maximizeTitle: 'Maximize',
    maximizeLabel: 'Maximize',
    restoreTitle: 'Restore',
    restoreLabel: 'Restore',
    closeTitle: 'Close',
    closeLabel: 'Close',

    urlCopied: 'URL copied',
    sessionCleared: '{name}: session cleared',
    loadFailed: 'failed to load',
    crashed: '{name}: page crashed ({reason}). Press ⟳.',

    contextOpenLink: 'Open link in system browser',
    contextCopyLink: 'Copy link address',
    contextUndo: 'Undo',
    contextRedo: 'Redo',
    contextCut: 'Cut',
    contextCopy: 'Copy',
    contextPaste: 'Paste',
    contextSelectAll: 'Select all',
    contextBack: 'Back',
    contextForward: 'Forward',
    contextReload: 'Reload',
    contextOpenPage: 'Open current page in browser',
    contextDevtools: 'Developer tools',

    logoutTitle: 'Sign out',
    logoutMessage: 'Clear the {name} session?',
    logoutDetail:
      'Cookies, localStorage and cache for this service will be deleted. Other services will stay untouched.',
    logoutConfirm: 'Sign out',
    logoutCancel: 'Cancel',

    'cmd.reload': 'Reload page',
    'cmd.hard-reload': 'Reload without cache',
    'cmd.back': 'Back',
    'cmd.forward': 'Forward',
    'cmd.home': 'Go to home page',
    'cmd.external': 'Open in system browser',
    'cmd.copy-url': 'Copy current URL',
    'cmd.zoom-in': 'Zoom in',
    'cmd.zoom-out': 'Zoom out',
    'cmd.zoom-reset': 'Reset zoom',
    'cmd.language': 'Switch language (English / Українська)',
    'cmd.devtools': 'Developer tools',
    'cmd.logout': 'Sign out (clear session)',
    'cmd.about': 'About AI Relay',

    'cmdKeywords.reload': 'reload refresh оновити перезавантажити',
    'cmdKeywords.hard-reload': 'hard reload cache кеш',
    'cmdKeywords.back': 'back history назад історія',
    'cmdKeywords.forward': 'forward history вперед історія',
    'cmdKeywords.home': 'home start початкова головна',
    'cmdKeywords.external': 'browser external браузер зовнішній',
    'cmdKeywords.copy-url': 'copy url копіювати посилання',
    'cmdKeywords.zoom-in': 'zoom in масштаб більше',
    'cmdKeywords.zoom-out': 'zoom out масштаб менше',
    'cmdKeywords.zoom-reset': 'zoom reset масштаб скинути',
    'cmdKeywords.language':
      'language lang locale english ukrainian мова англійська українська',
    'cmdKeywords.devtools': 'devtools inspect розробник',
    'cmdKeywords.logout': 'logout sign out вийти акаунт сесія очистити',
    'cmdKeywords.about': 'about github про проєкт',
  },

  uk: {
    tabsLabel: 'AI сервіси',

    zoomOutTitle: 'Зменшити масштаб (Ctrl+-)',
    zoomOutLabel: 'Зменшити масштаб',
    zoomResetTitle: 'Скинути масштаб (Ctrl+0)',
    zoomResetLabel: 'Скинути масштаб',
    zoomInTitle: 'Збільшити масштаб (Ctrl+=)',
    zoomInLabel: 'Збільшити масштаб',
    zoomStatus: 'Масштаб {percent}%',

    originTitle: 'Копіювати URL',
    originTitleFull: '{url}\nНатисніть, щоб скопіювати URL',

    backTitle: 'Назад (Alt+←)',
    backLabel: 'Назад',
    forwardTitle: 'Вперед (Alt+→)',
    forwardLabel: 'Вперед',
    reloadTitle: 'Перезавантажити (Ctrl+R)',
    reloadLabel: 'Перезавантажити',
    stopTitle: 'Зупинити',
    stopLabel: 'Зупинити',

    paletteTitle: 'Командна палітра (Ctrl+K)',
    paletteLabel: 'Командна палітра',
    palettePlaceholder: 'Сервіс або команда…',
    paletteListLabel: 'Команди',
    paletteSelect: 'вибір',
    paletteOpen: 'відкрити',
    paletteClose: 'закрити',
    paletteEmpty: 'Нічого не знайдено',
    paletteActive: 'активний',

    switchToUkrainian: 'Змінити мову на українську',
    switchToEnglish: 'Змінити мову на англійську',

    minimizeTitle: 'Згорнути',
    minimizeLabel: 'Згорнути',
    maximizeTitle: 'Розгорнути',
    maximizeLabel: 'Розгорнути',
    restoreTitle: 'Відновити',
    restoreLabel: 'Відновити',
    closeTitle: 'Закрити',
    closeLabel: 'Закрити',

    urlCopied: 'URL скопійовано',
    sessionCleared: '{name}: сесію очищено',
    loadFailed: 'не вдалося завантажити',
    crashed: '{name}: сторінка впала ({reason}). Натисніть ⟳.',

    contextOpenLink: 'Відкрити посилання в системному браузері',
    contextCopyLink: 'Копіювати адресу посилання',
    contextUndo: 'Скасувати',
    contextRedo: 'Повторити',
    contextCut: 'Вирізати',
    contextCopy: 'Копіювати',
    contextPaste: 'Вставити',
    contextSelectAll: 'Виділити все',
    contextBack: 'Назад',
    contextForward: 'Вперед',
    contextReload: 'Перезавантажити',
    contextOpenPage: 'Відкрити поточну сторінку в браузері',
    contextDevtools: 'Інструменти розробника',

    logoutTitle: 'Вихід з акаунта',
    logoutMessage: 'Очистити сесію {name}?',
    logoutDetail:
      'Cookies, localStorage і кеш цього сервісу буде видалено. Інші сервіси залишаться як є.',
    logoutConfirm: 'Вийти',
    logoutCancel: 'Скасувати',

    'cmd.reload': 'Перезавантажити сторінку',
    'cmd.hard-reload': 'Перезавантажити без кешу',
    'cmd.back': 'Назад',
    'cmd.forward': 'Вперед',
    'cmd.home': 'На початкову сторінку',
    'cmd.external': 'Відкрити в системному браузері',
    'cmd.copy-url': 'Копіювати поточний URL',
    'cmd.zoom-in': 'Збільшити масштаб',
    'cmd.zoom-out': 'Зменшити масштаб',
    'cmd.zoom-reset': 'Скинути масштаб',
    'cmd.language': 'Змінити мову (English / Українська)',
    'cmd.devtools': 'Інструменти розробника',
    'cmd.logout': 'Вийти з акаунта (очистити сесію)',
    'cmd.about': 'Про AI Relay',

    'cmdKeywords.reload': 'reload refresh оновити перезавантажити',
    'cmdKeywords.hard-reload': 'hard reload cache кеш',
    'cmdKeywords.back': 'back history назад історія',
    'cmdKeywords.forward': 'forward history вперед історія',
    'cmdKeywords.home': 'home start початкова головна',
    'cmdKeywords.external': 'browser external браузер зовнішній',
    'cmdKeywords.copy-url': 'copy url копіювати посилання',
    'cmdKeywords.zoom-in': 'zoom in масштаб більше',
    'cmdKeywords.zoom-out': 'zoom out масштаб менше',
    'cmdKeywords.zoom-reset': 'zoom reset масштаб скинути',
    'cmdKeywords.language':
      'language lang locale english ukrainian мова англійська українська',
    'cmdKeywords.devtools': 'devtools inspect розробник',
    'cmdKeywords.logout': 'logout sign out вийти акаунт сесія очистити',
    'cmdKeywords.about': 'about github про проєкт',
  },
};

function normalizeLanguage(value) {
  const code = String(value || '').trim().toLowerCase();
  return SUPPORTED_LANGUAGES.includes(code) ? code : DEFAULT_LANGUAGE;
}

function translate(language, key, vars) {
  const lang = normalizeLanguage(language);
  const table = MESSAGES[lang] || MESSAGES[DEFAULT_LANGUAGE];
  let text = table[key];
  if (text === undefined) text = MESSAGES[DEFAULT_LANGUAGE][key];
  if (text === undefined) return String(key);
  if (!vars) return text;

  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

const api = {
  DEFAULT_LANGUAGE,
  MESSAGES,
  SUPPORTED_LANGUAGES,
  normalizeLanguage,
  translate,
};

if (typeof module === 'object' && module.exports) {
  module.exports = api;
} else {
  globalThis.RelayI18n = api;
}
