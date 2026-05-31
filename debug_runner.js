const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(() => {
  const mainWindow = new BrowserWindow({
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'dist-electron/preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
    }
  });

  mainWindow.webContents.on('console-message', (e, level, msg, line, sourceId) => {
    console.log(`[Renderer] ${msg} (${sourceId}:${line})`);
  });

  mainWindow.webContents.on('did-fail-load', (e, code, desc) => {
    console.log('[Failed Load]', code, desc);
  });

  mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));

  mainWindow.webContents.once('did-finish-load', async () => {
    console.log('Finished loading HTML');
    setTimeout(async () => {
      const html = await mainWindow.webContents.executeJavaScript('document.body.innerHTML');
      console.log('BODY:', html);
      app.quit();
    }, 2000);
  });
});
