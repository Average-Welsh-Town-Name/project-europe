// Bridge for the tiny "Join a Friend's Game" dialog. Exposes exactly two calls.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hegemony', {
    join: addr => ipcRenderer.send('join:submit', String(addr || '')),
    cancel: () => ipcRenderer.send('join:cancel')
});
