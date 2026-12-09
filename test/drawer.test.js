'use strict';
// Ejecutar con: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { migrate } = require('../src/db');
const { createStore } = require('../src/store');
const { drawerCommand, openDrawer, shouldOpenAfterSale } = require('../src/drawer');

test('comando ESC/POS para abrir el cajón', () => {
  assert.deepEqual([...drawerCommand('2')], [0x1b, 0x70, 0, 25, 250]);
  assert.deepEqual([...drawerCommand('5')], [0x1b, 0x70, 1, 25, 250]);
  assert.deepEqual([...drawerCommand()], [0x1b, 0x70, 0, 25, 250]); // por defecto, el conector normal
});

test('cuándo se abre el cajón tras cobrar', () => {
  assert.equal(shouldOpenAfterSale('efectivo', 'efectivo'), true);
  assert.equal(shouldOpenAfterSale('efectivo', 'tarjeta'), false);
  assert.equal(shouldOpenAfterSale('siempre', 'tarjeta'), true);
  assert.equal(shouldOpenAfterSale('nunca', 'efectivo'), false);
  assert.equal(shouldOpenAfterSale(undefined, 'efectivo'), true); // ajuste ausente = sólo efectivo
});

test('fuera de Windows avisa en vez de fallar en silencio', async () => {
  await assert.rejects(openDrawer('X', '2', { platform: 'linux' }), /Windows/);
});

test('en Windows manda la orden a la impresora elegida', async () => {
  let call = null;
  const run = (cmd, args, opts, cb) => { call = { cmd, args, opts }; cb(null, '', ''); };
  assert.equal(await openDrawer('POS-80', '5', { platform: 'win32', run }), true);
  assert.equal(call.cmd, 'powershell.exe');
  assert.ok(call.args.includes('-EncodedCommand'));
  assert.equal(call.opts.env.TPV_PRINTER, 'POS-80');
  assert.deepEqual([...Buffer.from(call.opts.env.TPV_BYTES, 'base64')], [0x1b, 0x70, 1, 25, 250]);
  assert.ok(call.opts.windowsHide);
});

test('impresora vacía = predeterminada de Windows; los errores llegan en español', async () => {
  let env = null;
  const run = (_c, _a, opts, cb) => { env = opts.env; cb(new Error('exit 1'), '', 'Exception: No se encuentra la impresora: X\nAt line:1'); };
  await assert.rejects(openDrawer('', '2', { platform: 'win32', run }), /No se pudo abrir el cajón: Exception: No se encuentra la impresora/);
  assert.equal(env.TPV_PRINTER, '');
});

test('los ajustes del cajón existen con valores por defecto', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const st = createStore(db).getSettings();
  assert.equal(st.drawer_mode, 'efectivo');
  assert.equal(st.drawer_pin, '2');
});
