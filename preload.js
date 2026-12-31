const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  getNote: () => ipcRenderer.invoke('note:get'),
  update: (patch) => ipcRenderer.send('note:update', patch),
  resize: (w, h) => ipcRenderer.send('note:resize', w, h),
  size: () => ipcRenderer.invoke('note:size'),
  togglePin: () => ipcRenderer.invoke('note:togglePin'),
  remove: () => ipcRenderer.send('note:remove'),
  newNote: () => ipcRenderer.send('note:new'),
  confirmDelete: () => ipcRenderer.invoke('note:confirmDelete'),
});
