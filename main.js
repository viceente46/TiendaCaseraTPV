'use strict';
/**
 * Proceso principal: ventana, impresión, PDF, copias de seguridad, registro de errores,
 * autoreparación y actualizaciones automáticas.
 *
 * Regla de oro: NADA de lo que hay aquí (impresora, copias, actualizaciones) puede
 * impedir cobrar. Si algo falla se anota en el registro y se avisa, pero la venta sigue.
 */
const { app, BrowserWindow, ipcMain, shell, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { openDb, migrate } = require('./src/db');
const { createStore } = require('./src/store');
const receipts = require('./src/receipts');
const drawer = require('./src/drawer');

const APP_DIR_NAME = 'TiendaCasera';
let win = null;
let db = null;
let store = null;
let lastBackupTicket = -1;

const dataDir = () => path.join(app.getPath('userData'), 'datos');
const dbFile = () => path.join(dataDir(), 'tienda.db');
const docsDir = () => path.join(app.getPath('documents'), APP_DIR_NAME);
const backupDir = () => path.join(docsDir(), 'Copias de seguridad');
const logDir = () => path.join(docsDir(), 'Registro');

// ───────────────────────── Registro de errores ─────────────────────────
function log(level, ...parts) {
  try {
    fs.mkdirSync(logDir(), { recursive: true });
    const d = new Date();
    const file = path.join(logDir(), `registro-${d.toISOString().slice(0, 7)}.log`);
    const msg = parts.map((p) => (p instanceof Error ? `${p.message}\n${p.stack}` : typeof p === 'string' ? p : JSON.stringify(p))).join(' ');
    fs.appendFileSync(file, `${d.toLocaleString('es-ES')} [${level}] ${msg}\n`);
  } catch (_) { /* el registro nunca debe romper nada */ }
}
process.on('uncaughtException', (e) => log('ERROR', 'uncaughtException', e));
process.on('unhandledRejection', (e) => log('ERROR', 'unhandledRejection', e));

// Sólo se exponen al interfaz estas operaciones de negocio.
const ALLOWED = new Set([
  'getSettings', 'saveSettings', 'saveDraft', 'getDraft',
  'listCategories', 'saveCategory', 'deleteCategory', 'listProducts', 'saveProduct', 'deleteProduct',
  'listCustomers', 'getCustomer', 'saveCustomer', 'deleteCustomer',
  'quote', 'createSale', 'invoiceSale', 'voidSale', 'getSale', 'listSales', 'listInvoices', 'verifyInvoiceChain',
  'previewClosure', 'doClosure', 'getClosure', 'listClosures', 'countCash',
]);

// ───────────────────────── Base de datos con autoreparación ─────────────────────────
/**
 * true = archivo sano; false = dañado de verdad. Se abre en modo normal (no sólo lectura)
 * para que, tras un apagón, SQLite termine de aplicar el diario WAL en vez de confundirlo con daño.
 */
function checkDbFile(file) {
  let test = null;
  try {
    const Database = require('better-sqlite3');
    test = new Database(file, { fileMustExist: true, timeout: 5000 });
    return test.pragma('quick_check', { simple: true }) === 'ok';
  } catch (e) {
    const m = String(e && e.message).toLowerCase();
    // Sólo cuenta como daño si SQLite lo dice; un bloqueo u otro error no debe disparar la recuperación.
    if (/malformed|not a database|corrupt|file is encrypted/.test(m)) return false;
    log('WARN', 'Comprobación de datos no concluyente', e.message);
    return true;
  } finally { try { if (test) test.close(); } catch (_) { /* */ } }
}

function listBackups() {
  try {
    return fs.readdirSync(backupDir()).filter((f) => f.endsWith('.db')).sort().reverse().map((f) => path.join(backupDir(), f));
  } catch (_) { return []; }
}

/** Abre la base de datos. Si está dañada, la aparta y recupera la última copia buena. */
function openDatabaseSafely() {
  const file = dbFile();
  if (fs.existsSync(file) && !checkDbFile(file)) {
    log('ERROR', 'Base de datos dañada; se intenta recuperar desde copia');
    const broken = `${file}.dañada-${Date.now()}`;
    try { fs.renameSync(file, broken); } catch (e) { log('ERROR', e); }
    for (const ext of ['-wal', '-shm']) { try { fs.rmSync(file + ext, { force: true }); } catch (_) { /* */ } }
    const good = listBackups().find(checkDbFile);
    if (good) {
      fs.copyFileSync(good, file);
      log('WARN', `Recuperada desde ${good}`);
      dialog.showMessageBoxSync({
        type: 'warning', title: 'Datos recuperados',
        message: 'Se detectó un problema en los datos y se ha recuperado la última copia de seguridad.',
        detail: `Copia usada: ${path.basename(good)}\nRevisa las últimas ventas. El archivo dañado se ha guardado aparte por si hace falta.`,
      });
    }
  }
  db = openDb(file);
  migrate(db);
  store = createStore(db);
}

// ───────────────────────── Copias de seguridad ─────────────────────────
function currentTicketCounter() {
  try { const r = db.prepare("SELECT value FROM counters WHERE name = 'ticket'").get(); return r ? r.value : 0; } catch (_) { return 0; }
}

async function backupNow(tag = 'manual') {
  fs.mkdirSync(backupDir(), { recursive: true });
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const name = `tienda-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${tag}.db`;
  const target = path.join(backupDir(), name);
  await db.backup(target); // copia en caliente: segura aunque se esté vendiendo
  lastBackupTicket = currentTicketCounter();
  // Conserva las 80 últimas
  const files = fs.readdirSync(backupDir()).filter((f) => f.endsWith('.db')).sort();
  for (const f of files.slice(0, Math.max(0, files.length - 80))) fs.rmSync(path.join(backupDir(), f), { force: true });
  // Segunda copia (pendrive / OneDrive / Google Drive), si está configurada
  const mirror = store.getSettings().backup_mirror_dir;
  if (mirror) {
    try {
      const md = path.join(mirror, `${APP_DIR_NAME} copias`);
      fs.mkdirSync(md, { recursive: true });
      fs.copyFileSync(target, path.join(md, name));
      const mf = fs.readdirSync(md).filter((f) => f.endsWith('.db')).sort();
      for (const f of mf.slice(0, Math.max(0, mf.length - 30))) fs.rmSync(path.join(md, f), { force: true });
    } catch (e) { log('WARN', 'No se pudo copiar a la carpeta extra', e); }
  }
  return target;
}

function backupSync(tag) {
  // Al cerrar no se puede esperar a una copia asíncrona: copia directa tras volcar el WAL.
  try {
    fs.mkdirSync(backupDir(), { recursive: true });
    db.pragma('wal_checkpoint(TRUNCATE)');
    const d = new Date(); const p = (n) => String(n).padStart(2, '0');
    fs.copyFileSync(dbFile(), path.join(backupDir(),
      `tienda-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${tag}.db`));
  } catch (e) { log('WARN', 'Copia al cerrar', e); }
}

// ───────────────────────── Impresión ─────────────────────────
const withTimeout = (promise, ms, msg) => Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);

async function renderHidden(html, fn) {
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: true } });
  try {
    await w.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    return await fn(w);
  } finally {
    if (!w.isDestroyed()) w.destroy();
  }
}

function printRoll(html, st) {
  const widthMm = Number(st.ticket_width_mm) === 58 ? 58 : 80;
  // Si el driver de la impresora se cuelga, a los 20 s se avisa y se sigue vendiendo.
  return withTimeout(renderHidden(html, async (w) => {
    const px = await w.webContents.executeJavaScript('document.documentElement.scrollHeight');
    const heightMicrons = Math.max(60000, Math.round(px * 264.58) + 8000);
    await new Promise((resolve, reject) => {
      w.webContents.print({
        silent: true, printBackground: false, deviceName: st.ticket_printer || '',
        margins: { marginType: 'none' }, pageSize: { width: widthMm * 1000, height: heightMicrons },
      }, (ok, reason) => (ok ? resolve() : reject(new Error(`No se pudo imprimir: ${reason || 'revisa que la impresora esté encendida y con papel'}`))));
    });
    return true;
  }), 20000, 'La impresora no responde (¿apagada o sin papel?). La venta está guardada: puedes reimprimir desde “Ventas”.');
}

async function invoiceToPdf(sale, st) {
  const html = receipts.invoiceHtml(sale, st);
  const dir = path.join(docsDir(), 'Facturas', sale.invoice_issued_at.slice(0, 4));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${sale.invoice_number}.pdf`);
  const pdf = await renderHidden(html, (w) => w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'none' } }));
  fs.writeFileSync(file, pdf);
  return file;
}

// ───────────────────────── IPC ─────────────────────────
function wrap(name, fn) {
  return async (_e, ...args) => {
    try { return { ok: true, data: await fn(...args) }; } catch (err) {
      log('WARN', name, err.message || String(err));
      return { ok: false, error: err.message || String(err) };
    }
  };
}

function registerIpc() {
  ipcMain.handle('store', wrap('store', (fn, ...args) => {
    if (!ALLOWED.has(fn)) throw new Error(`Operación no permitida: ${fn}`);
    return store[fn](...args);
  }));

  ipcMain.handle('printers:list', wrap('printers', async () =>
    (await win.webContents.getPrintersAsync()).map((p) => ({ name: p.name, isDefault: !!p.isDefault }))));

  ipcMain.handle('print:ticket', wrap('print:ticket', async (saleId) => {
    const st = store.getSettings();
    const sale = store.getSale(saleId);
    if (!sale) throw new Error('El ticket no existe');
    await printRoll(receipts.ticketHtml(sale, st), st);
    store.markPrinted(saleId);
    return true;
  }));

  ipcMain.handle('print:test', wrap('print:test', async () => {
    const st = store.getSettings();
    const { breakdown, stamp } = require('./src/store');
    const items = [
      { mode: 'peso', qty: 250, name: 'Croquetas', unit_price_cents: 1600, line_total_cents: 400, vat_rate: 10 },
      { mode: 'unidad', qty: 2, name: 'Pan', unit_price_cents: 120, line_total_cents: 240, vat_rate: 4 },
    ];
    const bd = breakdown(items);
    const sale = { ticket_number: 0, created_at: stamp(), payment_method: 'efectivo', items, vat_breakdown: bd,
      total_cents: 640, cash_given_cents: 1000, change_cents: 360, invoice_number: null, invoice_customer: null };
    return printRoll(receipts.ticketHtml(sale, st), st);
  }));

  ipcMain.handle('print:closure', wrap('print:closure', async (closureId) => {
    const st = store.getSettings();
    const c = store.getClosure(closureId);
    if (!c) throw new Error('El cierre no existe');
    return printRoll(receipts.closureHtml(c, st), st);
  }));

  // Cajón portamonedas: a mano (botón "Abrir cajón" y "Probar cajón") o tras cobrar según Ajustes.
  ipcMain.handle('drawer:open', wrap('drawer:open', async () => {
    const st = store.getSettings();
    await drawer.openDrawer(st.ticket_printer, st.drawer_pin);
    log('INFO', 'Cajón abierto a mano');
    return true;
  }));
  ipcMain.handle('drawer:after-sale', wrap('drawer:after-sale', async (paymentMethod) => {
    const st = store.getSettings();
    if (!drawer.shouldOpenAfterSale(st.drawer_mode, paymentMethod)) return false;
    await drawer.openDrawer(st.ticket_printer, st.drawer_pin);
    return true;
  }));

  ipcMain.handle('invoice:pdf', wrap('invoice:pdf', async (saleId, { open = true } = {}) => {
    const st = store.getSettings();
    const sale = store.getSale(saleId);
    if (!sale || !sale.invoice_number) throw new Error('Este ticket no tiene factura');
    const file = await invoiceToPdf(sale, st);
    if (open) await shell.openPath(file);
    return file;
  }));

  ipcMain.handle('win:fullscreen', wrap('fullscreen', () => { win.setFullScreen(!win.isFullScreen()); return win.isFullScreen(); }));
  ipcMain.handle('app:quit', wrap('quit', () => { setImmediate(() => app.quit()); return true; }));
  ipcMain.handle('backup:now', wrap('backup', () => backupNow('manual')));
  ipcMain.handle('backup:open-folder', wrap('backup:open', async () => {
    fs.mkdirSync(backupDir(), { recursive: true }); await shell.openPath(backupDir()); return backupDir();
  }));
  ipcMain.handle('logs:open-folder', wrap('logs:open', async () => {
    fs.mkdirSync(logDir(), { recursive: true }); await shell.openPath(logDir()); return logDir();
  }));
  ipcMain.handle('backup:pick-mirror', wrap('mirror', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Carpeta para la segunda copia (pendrive, OneDrive…)', properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0];
  }));
  ipcMain.handle('backup:restore', wrap('restore', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Elige la copia de seguridad que quieres recuperar', defaultPath: backupDir(), filters: [{ name: 'Copias', extensions: ['db'] }], properties: ['openFile'] });
    if (r.canceled) return false;
    const src = r.filePaths[0];
    if (!checkDbFile(src)) throw new Error('Ese archivo no es una copia válida');
    await backupNow('antes-de-restaurar');
    db.close();
    for (const ext of ['-wal', '-shm']) fs.rmSync(dbFile() + ext, { force: true });
    fs.copyFileSync(src, dbFile());
    log('WARN', `Restaurada copia ${src}`);
    db = null; // evita la copia al cerrar sobre la base recién restaurada
    app.relaunch(); app.exit(0);
    return true;
  }));
  ipcMain.handle('db:check', wrap('db:check', () => {
    const r = db.pragma('integrity_check', { simple: true });
    return { ok: r === 'ok', detail: r, invoices: store.verifyInvoiceChain() };
  }));
  ipcMain.handle('app:login-item', wrap('login', (on) => { app.setLoginItemSettings({ openAtLogin: !!on }); return !!on; }));
  ipcMain.handle('app:info', wrap('info', () => ({
    version: app.getVersion(), dataDir: dataDir(), docsDir: docsDir(), lastBackup: listBackups()[0] ? path.basename(listBackups()[0]) : '',
  })));
  ipcMain.on('renderer:error', (_e, msg) => log('ERROR', 'Interfaz', String(msg).slice(0, 2000)));
}

// ───────────────────────── Ventana (con recuperación automática) ─────────────────────────
function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 1024, minHeight: 680,
    backgroundColor: '#14110f',
    title: 'TPV Tienda Casera',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  win.webContents.setVisualZoomLevelLimits(1, 1);
  if (store.getSettings().fullscreen_start !== '0') win.setFullScreen(true);
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.key === 'F5') win.webContents.reload(); // recarga la pantalla sin perder el ticket en curso
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  // Si la pantalla se cuelga o se rompe, se recarga sola (el ticket en curso está guardado en la base de datos).
  win.webContents.on('render-process-gone', (_e, d) => {
    log('ERROR', 'La pantalla se cerró inesperadamente', d);
    setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.reload(); }, 500);
  });
  let hangTimer = null;
  win.on('unresponsive', () => {
    log('WARN', 'La pantalla no responde');
    hangTimer = setTimeout(() => { if (win && !win.isDestroyed()) { log('WARN', 'Recarga por bloqueo'); win.webContents.forcefullyCrashRenderer(); } }, 15000);
  });
  win.on('responsive', () => clearTimeout(hangTimer));
  win.on('closed', () => { win = null; });
}

// ───────────────────────── Actualizaciones automáticas ─────────────────────────
function setupAutoUpdate() {
  if (!app.isPackaged || store.getSettings().auto_update === '0') return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true; // se instala al cerrar: nunca interrumpe una venta
    autoUpdater.on('error', (e) => log('WARN', 'Actualización', e && e.message));
    autoUpdater.on('update-downloaded', (i) => {
      log('INFO', `Actualización ${i.version} descargada; se instalará al cerrar`);
      if (win) win.webContents.send('app:update-ready', i.version);
    });
    autoUpdater.checkForUpdates().catch((e) => log('WARN', 'Actualización', e && e.message));
  } catch (e) { log('WARN', 'Sin actualizador', e.message); }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

  app.whenReady().then(async () => {
    log('INFO', `Inicio v${app.getVersion()}`);
    try {
      openDatabaseSafely();
    } catch (e) {
      log('ERROR', 'No se pudo abrir la base de datos', e);
      dialog.showErrorBox('No se pueden abrir los datos', `${e.message}\n\nCierra otros programas TPV abiertos y vuelve a intentarlo. Si sigue pasando, avisa al técnico (el error está en Documentos\\${APP_DIR_NAME}\\Registro).`);
      app.exit(1);
      return;
    }
    registerIpc();
    createWindow();
    // Copia al abrir y después cada 20 minutos si ha habido ventas nuevas.
    backupNow('auto').catch((e) => log('WARN', 'Copia al abrir', e));
    setInterval(() => {
      if (currentTicketCounter() !== lastBackupTicket) backupNow('auto').catch((e) => log('WARN', 'Copia periódica', e));
    }, 20 * 60 * 1000);
    setTimeout(setupAutoUpdate, 30000);
  });

  app.on('before-quit', () => {
    if (!db) return;
    backupSync('cierre');
    try { db.close(); } catch (_) { /* */ }
    db = null;
    log('INFO', 'Cierre normal');
  });
  app.on('window-all-closed', () => app.quit());
}
