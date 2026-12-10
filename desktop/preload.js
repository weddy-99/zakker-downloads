// Lets the title bar show the Update button (see setupUpdates in main.js).
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zakker", {
  onUpdate: (cb) => ipcRenderer.on("update", (_e, data) => cb(data)),
  installUpdate: () => ipcRenderer.send("install-update"),
});
