'use strict';
/**
 * Base de datos (SQLite).
 *
 * store.js sólo usa exec / prepare().run/get/all, así que funciona igual con
 * better-sqlite3 (programa real) y con node:sqlite (pruebas automáticas).
 *
 * Para cambiar el esquema en el futuro NO se toca SCHEMA: se añade una función
 * al final de MIGRATIONS. Así los datos de la tienda nunca se pierden al actualizar.
 */
const fs = require('fs');
const path = require('path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, value INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'peso',     -- peso (precio por kilo) | unidad
  price_cents INTEGER NOT NULL,          -- con IVA: €/kg si es a peso, €/unidad si es por unidad
  vat_rate INTEGER NOT NULL DEFAULT 10,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  nif TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  zip TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS closures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number INTEGER NOT NULL,
  closed_at TEXT NOT NULL,
  sales_count INTEGER NOT NULL,
  voided_count INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL,
  cash_cents INTEGER NOT NULL,
  card_cents INTEGER NOT NULL,
  opening_float_cents INTEGER NOT NULL DEFAULT 0,
  expected_cash_cents INTEGER NOT NULL,
  counted_cash_cents INTEGER NOT NULL,
  difference_cents INTEGER NOT NULL,
  cash_count TEXT NOT NULL DEFAULT '',   -- recuento de billetes y monedas (JSON), si se usó
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_number INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  total_cents INTEGER NOT NULL,
  base_cents INTEGER NOT NULL,
  vat_cents INTEGER NOT NULL,
  cash_given_cents INTEGER,
  change_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'ok',      -- ok | anulada
  void_reason TEXT NOT NULL DEFAULT '',
  closure_id INTEGER REFERENCES closures(id),
  customer_id INTEGER REFERENCES customers(id),
  printed INTEGER NOT NULL DEFAULT 0,     -- veces que se ha impreso el ticket
  invoice_number TEXT,
  invoice_seq INTEGER,
  invoice_issued_at TEXT,
  invoice_customer TEXT,
  invoice_prev_hash TEXT,
  invoice_hash TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_sales_invoice_number ON sales(invoice_number) WHERE invoice_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_sales_created ON sales(created_at);
CREATE INDEX IF NOT EXISTS ix_sales_closure ON sales(closure_id);

CREATE TABLE IF NOT EXISTS sale_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES sales(id),
  product_id INTEGER,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'unidad',    -- peso | unidad
  qty INTEGER NOT NULL,                   -- gramos si es a peso, unidades si es por unidad
  unit_price_cents INTEGER NOT NULL,      -- €/kg o €/unidad aplicado en esta venta
  line_total_cents INTEGER NOT NULL,
  vat_rate INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_items_sale ON sale_items(sale_id);
`;

const DEFAULT_SETTINGS = {
  commercial_name: 'Comidas Caseras',
  business_name: '',
  nif: '',
  address: '',
  zip: '',
  city: '',
  phone: '',
  email: '',
  ticket_footer: '¡Gracias por su compra!\nComida casera hecha cada día',
  ticket_printer: '',
  ticket_width_mm: '80',
  ticket_mode: 'preguntar',      // preguntar | siempre | nunca
  default_float_cents: '5000',   // dinero que se deja en el cajón para empezar
  drawer_mode: 'efectivo',       // abrir el cajón al cobrar: efectivo | siempre | nunca
  drawer_pin: '2',               // conector del cajón en la impresora: 2 (el habitual) | 5
  fullscreen_start: '1',
  open_at_login: '0',
  auto_update: '1',
  backup_mirror_dir: '',         // segunda carpeta para copias (pendrive, OneDrive…)
  cart_draft: '',                // ticket en curso: se recupera si el programa se cierra de golpe
};

/** Productos de ejemplo (se cambian desde "Productos"). Precio en céntimos: €/kg o €/unidad. */
const SEED = [
  { cat: 'Guisos', icon: '🍲', items: [
    ['Lentejas', 'peso', 900, 10], ['Garbanzos con espinacas', 'peso', 950, 10], ['Cocido', 'peso', 1100, 10],
    ['Albóndigas en salsa', 'peso', 1400, 10], ['Carne con tomate', 'peso', 1500, 10], ['Pisto', 'peso', 1000, 10],
  ] },
  { cat: 'Arroces y pasta', icon: '🥘', items: [
    ['Paella', 'peso', 1200, 10], ['Arroz con pollo', 'peso', 1100, 10], ['Macarrones', 'peso', 900, 10], ['Lasaña', 'peso', 1400, 10],
  ] },
  { cat: 'Fritos y tapas', icon: '🍤', items: [
    ['Croquetas', 'peso', 1600, 10], ['Flamenquines', 'peso', 1500, 10], ['Ensaladilla rusa', 'peso', 1200, 10],
    ['Tortilla de patatas', 'unidad', 900, 10], ['Pimientos rellenos', 'peso', 1400, 10],
  ] },
  { cat: 'Postres', icon: '🍮', items: [
    ['Arroz con leche', 'unidad', 250, 10], ['Flan casero', 'unidad', 250, 10], ['Natillas', 'unidad', 250, 10],
  ] },
  { cat: 'Pan y bebidas', icon: '🥖', items: [
    ['Pan', 'unidad', 120, 4], ['Agua 1,5 L', 'unidad', 100, 10], ['Refresco lata', 'unidad', 130, 10], ['Cerveza', 'unidad', 150, 21],
  ] },
];

function openDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const Database = require('better-sqlite3');
  const db = new Database(file, { timeout: 5000 });
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = FULL'); // cada venta queda grabada en disco aunque se vaya la luz
  db.pragma('foreign_keys = ON');
  return db;
}

/** Cambios de esquema futuros: añadir funciones aquí (nunca borrar las anteriores). */
const MIGRATIONS = [
  // (db) => db.exec("ALTER TABLE products ADD COLUMN barcode TEXT NOT NULL DEFAULT ''"),
];
const SCHEMA_VERSION = 1 + MIGRATIONS.length;

function migrate(db) {
  db.exec(SCHEMA);
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get();
  if (!row) {
    db.prepare("INSERT INTO meta (key, value) VALUES ('schema_version', ?)").run(String(SCHEMA_VERSION));
    const addCat = db.prepare('INSERT INTO categories (name, icon, sort) VALUES (?, ?, ?)');
    const addProd = db.prepare('INSERT INTO products (category_id, name, mode, price_cents, vat_rate, sort) VALUES (?, ?, ?, ?, ?, ?)');
    SEED.forEach((c, ci) => {
      const id = Number(addCat.run(c.cat, c.icon, ci).lastInsertRowid);
      c.items.forEach(([name, mode, price, vat], pi) => addProd.run(id, name, mode, price, vat, pi));
    });
  } else {
    let v = Number(row.value);
    while (v < SCHEMA_VERSION) {
      MIGRATIONS[v - 1](db);
      v += 1;
      db.prepare("UPDATE meta SET value = ? WHERE key = 'schema_version'").run(String(v));
    }
  }
  // Ajustes nuevos que no existieran (p. ej. tras actualizar el programa)
  const setSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) setSetting.run(k, v);
}

module.exports = { openDb, migrate, DEFAULT_SETTINGS, SCHEMA_VERSION };
