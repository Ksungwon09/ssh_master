import { contextBridge, ipcRenderer } from "electron";
//#region electron/preload/index.ts
contextBridge.exposeInMainWorld("api", { testSshConnection: (config) => ipcRenderer.invoke("test-ssh-connection", config) });
//#endregion
