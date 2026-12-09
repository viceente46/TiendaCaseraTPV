'use strict';
const { contextBridge, ipcRenderer } = require('electron');

/** Llama al proceso principal: devuelve los datos o lanza un Error con el mensaje en español. */
async function call(channel, ...args) {
  const res = await ipcRenderer.invoke(channel, ...args);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

contextBridge.exposeInMainWorld('api', {
  store: (fn, ...args) => call('store', fn, ...args),
  printers: () => call('printers:list'),
  printTicket: (saleId) => call('print:ticket', saleId),
  printTest: () => call('print:test'),
  printClosure: (closureId) => call('print:closure', closureId),
  openDrawer: () => call('drawer:open'),
  drawerAfterSale: (paymentMethod) => call('drawer:after-sale', paymentMethod),
  invoicePdf: (saleId, opts) => call('invoice:pdf', saleId, opts),
  backupNow: () => call('backup:now'),
  openBackupFolder: () => call('backup:open-folder'),
  openLogFolder: () => call('logs:open-folder'),
  pickMirrorFolder: () => call('backup:pick-mirror'),
  restoreBackup: () => call('backup:restore'),
  checkDb: () => call('db:check'),
  setLoginItem: (on) => call('app:login-item', on),
  toggleFullscreen: () => call('win:fullscreen'),
  quit: () => call('app:quit'),
  appInfo: () => call('app:info'),
  reportError: (msg) => ipcRenderer.send('renderer:error', msg),
  onUpdateReady: (fn) => ipcRenderer.on('app:update-ready', (_e, v) => fn(v)),
});
