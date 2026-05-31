import { contextBridge as e, ipcRenderer as t } from "electron";
//#region electron/preload/index.ts
e.exposeInMainWorld("api", { testSshConnection: (e) => t.invoke("test-ssh-connection", e) });
//#endregion
