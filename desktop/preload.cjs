const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mergepointDesktop', {
  saveCredentials: (id, secret) => ipcRenderer.invoke('github:save-credentials', id, secret),
});
