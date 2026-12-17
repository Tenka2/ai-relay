'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('relay', {
  getState: () => invoke('relay:state'),
  activate: (id) => invoke('relay:activate', String(id)),
  command: (name) => invoke('relay:command', String(name)),
  shortcut: (input) =>
    invoke('relay:shortcut', {
      key: String(input?.key ?? ''),
      ctrlKey: Boolean(input?.ctrlKey),
      metaKey: Boolean(input?.metaKey),
      altKey: Boolean(input?.altKey),
      shiftKey: Boolean(input?.shiftKey),
    }),
  setOverlay: (open) => invoke('relay:overlay', Boolean(open)),
  setLanguage: (language) => invoke('relay:language', String(language)),
  windowControl: (action) => invoke('relay:window', String(action)),
  onEvent: (callback) => {
    const listener = (_event, payload) => {
      try {
        callback(payload);
      } catch (error) {
        console.error('[ai-relay] renderer event handler failed:', error);
      }
    };
    ipcRenderer.on('relay:event', listener);
    return () => ipcRenderer.removeListener('relay:event', listener);
  },
});
