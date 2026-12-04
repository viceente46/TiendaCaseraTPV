'use strict';
/**
 * Lógica de negocio: catálogo (a peso o por unidad), clientes, ventas, facturas y cierres.
 * Todos los importes en céntimos (enteros) y los pesos en gramos (enteros): sin errores de redondeo.
 */
const crypto = require('crypto');

const PAYMENTS = ['efectivo', 'tarjeta'];
const MODES = ['peso', 'unidad'];
const MAX_GRAMS = 50000;          // 50 kg por línea
const MAX_UNITS = 999;
const MAX_PRICE = 100000 * 100;   // 100.000 € (tope de seguridad contra errores de tecleo)

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Importe de una línea.
 *  - peso:   precio del kilo × gramos / 1000, redondeado al céntimo (12,00 €/kg × 250 g = 3,00 €)
 *  - unidad: precio × unidades
 */
function lineTotal(mode, unitPriceCents, qty) {
  if (mode === 'peso') return Math.round((unitPriceCents * qty) / 1000);
  return unitPriceCents * qty;
}

function splitVat(grossCents, rate) {
  const base = Math.round(grossCents / (1 + rate / 100));
  return { base, vat: grossCents - base };
}

/** Desglose por tipo de IVA a partir de líneas con line_total_cents y vat_rate. */
function breakdown(items) {
  const map = new Map();
  for (const it of items) {
    const gross = it.line_total_cents;
    const cur = map.get(it.vat_rate) || { rate: it.vat_rate, base: 0, vat: 0, gross: 0 };
    cur.gross += gross;
    map.set(it.vat_rate, cur);
  }
  // Se desglosa por tipo (no línea a línea) para que base + cuota cuadre siempre con el total.
  for (const b of map.values()) { const s = splitVat(b.gross, b.rate); b.base = s.base; b.vat = s.vat; }
  return [...map.values()].sort((a, b) => a.rate - b.rate);
}

function createStore(db) {
  const q = (sql) => db.prepare(sql);

  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (_) { /* ya revertido */ }
      throw e;
    }
  }

  function nextCounter(name) {
    const row = q('SELECT value FROM counters WHERE name = ?').get(name);
    const value = (row ? row.value : 0) + 1;
    q('INSERT INTO counters (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value').run(name, value);
    return value;
  }

  const int = (v, label) => {
    const n = Number(v);
    if (!Number.isInteger(n)) throw new Error(`${label} no es válido`);
    return n;
  };

  // ───────────────────────── Ajustes ─────────────────────────
  function getSettings() {
    const out = {};
    for (const r of q("SELECT key, value FROM settings WHERE key <> 'cart_draft'").all()) out[r.key] = r.value;
    return out;
  }

  function saveSettings(values) {
    const up = q('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    tx(() => { for (const [k, v] of Object.entries(values || {})) if (k !== 'cart_draft') up.run(k, String(v ?? '')); });
    return getSettings();
  }

  /** Ticket en curso: se guarda en cada cambio para recuperarlo si el programa se cierra de golpe. */
  function saveDraft(lines) {
    const json = Array.isArray(lines) && lines.length ? JSON.stringify(lines).slice(0, 200000) : '';
    q("INSERT INTO settings (key, value) VALUES ('cart_draft', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(json);
    return true;
  }
  function getDraft() {
    const r = q("SELECT value FROM settings WHERE key = 'cart_draft'").get();
    try { return r && r.value ? JSON.parse(r.value) : []; } catch (_) { return []; }
  }

  // ───────────────────────── Catálogo ─────────────────────────
  function listCategories({ all = false } = {}) {
    return q(`SELECT * FROM categories ${all ? '' : 'WHERE active = 1'} ORDER BY sort, id`).all();
  }

  function saveCategory(c) {
    const name = String(c.name || '').trim();
    if (!name) throw new Error('La categoría necesita un nombre');
    if (c.id) {
      q('UPDATE categories SET name = ?, icon = ?, sort = ?, active = ? WHERE id = ?')
        .run(name, c.icon || '', int(c.sort ?? 0, 'El orden'), c.active === 0 ? 0 : 1, int(c.id, 'La categoría'));
      return q('SELECT * FROM categories WHERE id = ?').get(c.id);
    }
    const sort = q('SELECT COALESCE(MAX(sort), -1) + 1 AS s FROM categories').get().s;
    const id = Number(q('INSERT INTO categories (name, icon, sort) VALUES (?, ?, ?)').run(name, c.icon || '', sort).lastInsertRowid);
    return q('SELECT * FROM categories WHERE id = ?').get(id);
  }

  function deleteCategory(id) {
    const n = q('SELECT COUNT(*) AS n FROM products WHERE category_id = ? AND active = 1').get(id).n;
    if (n > 0) throw new Error('La categoría tiene productos activos; retíralos o muévelos antes');
    q('UPDATE categories SET active = 0 WHERE id = ?').run(id);
    return true;
  }

  function listProducts({ all = false } = {}) {
    return q(`SELECT * FROM products ${all ? '' : 'WHERE active = 1'} ORDER BY category_id, sort, id`).all();
  }

  function saveProduct(p) {
    const name = String(p.name || '').trim();
    if (!name) throw new Error('El producto necesita un nombre');
    const mode = MODES.includes(p.mode) ? p.mode : 'peso';
    const price = int(p.price_cents, 'El precio');
    if (price < 0 || price > MAX_PRICE) throw new Error('El precio no es válido');
    const vat = int(p.vat_rate ?? 10, 'El IVA');
    if (![0, 4, 10, 21].includes(vat)) throw new Error('IVA no válido (0, 4, 10 o 21)');
    const cat = int(p.category_id, 'La categoría');
    if (!q('SELECT 1 AS x FROM categories WHERE id = ? AND active = 1').get(cat)) throw new Error('La categoría no existe');
    if (p.id) {
      q('UPDATE products SET category_id = ?, name = ?, mode = ?, price_cents = ?, vat_rate = ?, sort = ?, active = ? WHERE id = ?')
        .run(cat, name, mode, price, vat, int(p.sort ?? 0, 'El orden'), p.active === 0 ? 0 : 1, int(p.id, 'El producto'));
      return q('SELECT * FROM products WHERE id = ?').get(p.id);
    }
    const sort = q('SELECT COALESCE(MAX(sort), -1) + 1 AS s FROM products WHERE category_id = ?').get(cat).s;
    const id = Number(q('INSERT INTO products (category_id, name, mode, price_cents, vat_rate, sort) VALUES (?, ?, ?, ?, ?, ?)')
      .run(cat, name, mode, price, vat, sort).lastInsertRowid);
    return q('SELECT * FROM products WHERE id = ?').get(id);
  }

  function deleteProduct(id) {
    q('UPDATE products SET active = 0 WHERE id = ?').run(id); // las ventas antiguas conservan nombre y precio
    return true;
  }

  // ───────────────────────── Clientes ─────────────────────────
  function listCustomers(search = '') {
    const s = `%${String(search).trim().toLowerCase()}%`;
    return q(`SELECT * FROM customers WHERE active = 1
              AND (lower(name) LIKE ? OR lower(nif) LIKE ? OR lower(phone) LIKE ?)
              ORDER BY name COLLATE NOCASE LIMIT 200`).all(s, s, s);
  }

  function getCustomer(id) { return q('SELECT * FROM customers WHERE id = ?').get(id) || null; }

  function saveCustomer(c) {
    const name = String(c.name || '').trim();
    if (!name) throw new Error('El cliente necesita un nombre o razón social');
    const f = (k) => String(c[k] || '').trim();
    const nif = f('nif').toUpperCase().replace(/\s+/g, '');
    if (c.id) {
      q('UPDATE customers SET name = ?, nif = ?, address = ?, zip = ?, city = ?, phone = ?, email = ?, notes = ? WHERE id = ?')
        .run(name, nif, f('address'), f('zip'), f('city'), f('phone'), f('email'), f('notes'), int(c.id, 'El cliente'));
      return getCustomer(c.id);
    }
    const id = Number(q(`INSERT INTO customers (name, nif, address, zip, city, phone, email, notes, created_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(name, nif, f('address'), f('zip'), f('city'), f('phone'), f('email'), f('notes'), stamp()).lastInsertRowid);
    return getCustomer(id);
  }

  function deleteCustomer(id) { q('UPDATE customers SET active = 0 WHERE id = ?').run(id); return true; }

  // ───────────────────────── Ventas ─────────────────────────
  function getSale(id) {
    const sale = q('SELECT * FROM sales WHERE id = ?').get(id);
    if (!sale) return null;
    sale.items = q('SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id').all(id);
    sale.vat_breakdown = breakdown(sale.items);
    sale.invoice_customer = sale.invoice_customer ? JSON.parse(sale.invoice_customer) : null;
    return sale;
  }

  function issueInvoice(saleId, customerId) {
    const sale = q('SELECT * FROM sales WHERE id = ?').get(saleId);
    if (!sale) throw new Error('El ticket no existe');
    if (sale.status !== 'ok') throw new Error('No se puede facturar un ticket anulado');
    if (sale.invoice_number) throw new Error(`Este ticket ya está facturado (${sale.invoice_number})`);
    const customer = getCustomer(customerId);
    if (!customer) throw new Error('Elige un cliente para facturar');
    if (!customer.nif) throw new Error('El cliente necesita NIF/CIF para emitir una factura');

    const issuedAt = stamp();
    const year = issuedAt.slice(0, 4);
    const number = `F-${year}-${String(nextCounter(`invoice-${year}`)).padStart(4, '0')}`;
    const seq = nextCounter('invoice-seq');
    const prev = q('SELECT invoice_hash FROM sales WHERE invoice_seq IS NOT NULL ORDER BY invoice_seq DESC LIMIT 1').get();
    const prevHash = prev ? prev.invoice_hash : '';
    const snapshot = { name: customer.name, nif: customer.nif, address: customer.address, zip: customer.zip, city: customer.city, email: customer.email, phone: customer.phone };
    const hash = crypto.createHash('sha256')
      .update([prevHash, number, issuedAt, sale.total_cents, sale.base_cents, sale.vat_cents, customer.nif].join('|')).digest('hex');
    q(`UPDATE sales SET customer_id = ?, invoice_number = ?, invoice_seq = ?, invoice_issued_at = ?,
       invoice_customer = ?, invoice_prev_hash = ?, invoice_hash = ? WHERE id = ?`)
      .run(customer.id, number, seq, issuedAt, JSON.stringify(snapshot), prevHash, hash, saleId);
  }

  /**
   * Convierte una línea del ticket en una línea de venta validada.
   * item: { product_id, qty }  (qty = gramos si el producto es a peso, unidades si no)
   *       unit_price_cents opcional: precio del kilo/unidad tecleado en el momento (si no, el del producto)
   *       Línea libre (sin producto): { name, mode, qty, unit_price_cents, vat_rate }
   */
  function buildLine(it) {
    let name; let mode; let price; let vat; let productId = null;
    if (it.product_id != null) {
      const p = q('SELECT * FROM products WHERE id = ? AND active = 1').get(int(it.product_id, 'El producto'));
      if (!p) throw new Error('Un producto del ticket ya no existe');
      productId = p.id; name = p.name; mode = p.mode; vat = p.vat_rate;
      price = it.unit_price_cents != null ? int(it.unit_price_cents, 'El precio') : p.price_cents;
    } else {
      name = String(it.name || '').trim() || 'Varios';
      mode = MODES.includes(it.mode) ? it.mode : 'unidad';
      price = int(it.unit_price_cents, 'El precio');
      vat = int(it.vat_rate ?? 10, 'El IVA');
      if (![0, 4, 10, 21].includes(vat)) throw new Error('IVA no válido');
    }
    if (price < 0 || price > MAX_PRICE) throw new Error(`Precio no válido en «${name}»`);
    const qty = int(it.qty, 'La cantidad');
    if (mode === 'peso' && (qty < 1 || qty > MAX_GRAMS)) throw new Error(`Peso no válido en «${name}» (entre 1 g y 50 kg)`);
    if (mode === 'unidad' && (qty < 1 || qty > MAX_UNITS)) throw new Error(`Cantidad no válida en «${name}»`);
    return { product_id: productId, name, mode, qty, unit_price_cents: price, line_total_cents: lineTotal(mode, price, qty), vat_rate: vat };
  }

  /** Calcula el ticket sin guardarlo (lo usa la pantalla para mostrar el total exacto). */
  function quote(items) {
    const lines = (items || []).map(buildLine);
    return { lines, total_cents: lines.reduce((s, l) => s + l.line_total_cents, 0) };
  }

  function createSale({ items, payment_method, cash_given_cents = null, customer_id = null, invoice = false }) {
    if (!Array.isArray(items) || items.length === 0) throw new Error('El ticket está vacío');
    if (items.length > 200) throw new Error('Demasiadas líneas en un ticket');
    if (!PAYMENTS.includes(payment_method)) throw new Error('Forma de pago no válida');
    if (invoice && !customer_id) throw new Error('Para facturar hay que elegir un cliente');

    return tx(() => {
      const lines = items.map(buildLine);
      const bd = breakdown(lines);
      const total = bd.reduce((s, b) => s + b.gross, 0);
      const base = bd.reduce((s, b) => s + b.base, 0);
      const vat = bd.reduce((s, b) => s + b.vat, 0);

      let given = null; let change = null;
      if (payment_method === 'efectivo' && cash_given_cents != null) {
        given = int(cash_given_cents, 'El efectivo entregado');
        if (given < total) throw new Error('El efectivo entregado es menor que el total');
        change = given - total;
      }
      const saleId = Number(q(`INSERT INTO sales (ticket_number, created_at, payment_method, total_cents, base_cents, vat_cents,
                                cash_given_cents, change_cents, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(nextCounter('ticket'), stamp(), payment_method, total, base, vat, given, change, customer_id || null).lastInsertRowid);
      const add = q(`INSERT INTO sale_items (sale_id, product_id, name, mode, qty, unit_price_cents, line_total_cents, vat_rate)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const l of lines) add.run(saleId, l.product_id, l.name, l.mode, l.qty, l.unit_price_cents, l.line_total_cents, l.vat_rate);
      if (invoice) issueInvoice(saleId, customer_id);
      // La venta y el borrado del ticket en curso van juntos: o se guardan ambos o ninguno.
      q("UPDATE settings SET value = '' WHERE key = 'cart_draft'").run();
      return getSale(saleId);
    });
  }

  function invoiceSale(saleId, customerId) {
    return tx(() => { issueInvoice(int(saleId, 'El ticket'), int(customerId, 'El cliente')); return getSale(saleId); });
  }

  function markPrinted(saleId) { q('UPDATE sales SET printed = printed + 1 WHERE id = ?').run(saleId); return true; }

  function voidSale(id, reason) {
    const sale = q('SELECT * FROM sales WHERE id = ?').get(id);
    if (!sale) throw new Error('El ticket no existe');
    if (sale.status === 'anulada') throw new Error('El ticket ya está anulado');
    if (sale.closure_id) throw new Error('El ticket pertenece a una caja ya cerrada');
    if (sale.invoice_number) throw new Error('Una factura emitida no se puede anular; habría que emitir una rectificativa');
    const why = String(reason || '').trim();
    if (!why) throw new Error('Indica el motivo de la anulación');
    q("UPDATE sales SET status = 'anulada', void_reason = ? WHERE id = ?").run(why, id);
    return getSale(id);
  }

  function listSales({ date, limit = 500 } = {}) {
    const day = date || stamp().slice(0, 10);
    return q(`SELECT s.*, c.name AS customer_name FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
              WHERE s.created_at >= ? AND s.created_at < ? ORDER BY s.id DESC LIMIT ?`).all(`${day} 00:00:00`, `${day} 99`, limit);
  }

  function listInvoices({ year } = {}) {
    const y = String(year || stamp().slice(0, 4));
    return q(`SELECT id, invoice_number, invoice_issued_at, total_cents, base_cents, vat_cents, invoice_customer
              FROM sales WHERE invoice_number IS NOT NULL AND substr(invoice_issued_at, 1, 4) = ?
              ORDER BY invoice_seq DESC`).all(y).map((r) => ({ ...r, invoice_customer: JSON.parse(r.invoice_customer) }));
  }

  function verifyInvoiceChain() {
    const rows = q('SELECT * FROM sales WHERE invoice_seq IS NOT NULL ORDER BY invoice_seq').all();
    let prev = '';
    for (const r of rows) {
      const nif = JSON.parse(r.invoice_customer).nif;
      const h = crypto.createHash('sha256')
        .update([prev, r.invoice_number, r.invoice_issued_at, r.total_cents, r.base_cents, r.vat_cents, nif].join('|')).digest('hex');
      if (r.invoice_prev_hash !== prev || r.invoice_hash !== h) return { ok: false, broken_at: r.invoice_number };
      prev = r.invoice_hash;
    }
    return { ok: true, count: rows.length };
  }

  // ───────────────────────── Cierre de caja ─────────────────────────
  function summarize(where, params) {
    const sales = q(`SELECT payment_method, COUNT(*) AS n, COALESCE(SUM(total_cents), 0) AS total
                     FROM sales WHERE status = 'ok' AND ${where} GROUP BY payment_method`).all(...params);
    const by = (m) => sales.find((s) => s.payment_method === m) || { n: 0, total: 0 };
    const items = q(`SELECT i.name, i.mode, i.qty, i.line_total_cents, i.vat_rate FROM sale_items i
                     JOIN sales s ON s.id = i.sale_id WHERE s.status = 'ok' AND ${where.replace(/\bclosure_id\b/g, 's.closure_id')}`).all(...params);
    const ranking = new Map();
    for (const it of items) {
      const cur = ranking.get(it.name) || { name: it.name, mode: it.mode, qty: 0, total: 0 };
      cur.qty += it.qty; cur.total += it.line_total_cents;
      ranking.set(it.name, cur);
    }
    const voided = q(`SELECT COUNT(*) AS n FROM sales WHERE status = 'anulada' AND ${where}`).get(...params).n;
    return {
      sales_count: by('efectivo').n + by('tarjeta').n,
      voided_count: voided,
      cash_cents: by('efectivo').total,
      card_cents: by('tarjeta').total,
      total_cents: by('efectivo').total + by('tarjeta').total,
      vat_breakdown: breakdown(items),
      top_products: [...ranking.values()].sort((a, b) => b.total - a.total).slice(0, 12),
    };
  }

  function previewClosure() {
    const s = summarize('closure_id IS NULL', []);
    const first = q('SELECT MIN(created_at) AS t FROM sales WHERE closure_id IS NULL').get();
    return { ...s, since: first ? first.t : null };
  }

  const DENOMS = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  /** Suma un recuento de billetes y monedas: { "2000": 3, "50": 4 } → céntimos. */
  function countCash(count) {
    let total = 0;
    for (const [k, v] of Object.entries(count || {})) {
      const d = Number(k); const n = Number(v);
      if (!DENOMS.includes(d)) throw new Error('Billete o moneda no válido');
      if (!Number.isInteger(n) || n < 0 || n > 10000) throw new Error('Cantidad de billetes o monedas no válida');
      total += d * n;
    }
    return total;
  }

  function doClosure({ opening_float_cents = 0, counted_cash_cents, cash_count = null, notes = '' }) {
    return tx(() => {
      const s = summarize('closure_id IS NULL', []);
      if (s.sales_count === 0 && s.voided_count === 0) throw new Error('No hay ventas desde el último cierre');
      const float = int(opening_float_cents, 'El dinero inicial');
      const counted = cash_count ? countCash(cash_count) : int(counted_cash_cents, 'El dinero contado');
      if (float < 0 || counted < 0) throw new Error('Los importes no pueden ser negativos');
      const expected = float + s.cash_cents;
      const id = Number(q(`INSERT INTO closures (number, closed_at, sales_count, voided_count, total_cents, cash_cents, card_cents,
                           opening_float_cents, expected_cash_cents, counted_cash_cents, difference_cents, cash_count, notes)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(nextCounter('closure'), stamp(), s.sales_count, s.voided_count, s.total_cents, s.cash_cents, s.card_cents,
          float, expected, counted, counted - expected, cash_count ? JSON.stringify(cash_count) : '', String(notes || '').trim()).lastInsertRowid);
      q('UPDATE sales SET closure_id = ? WHERE closure_id IS NULL').run(id);
      return getClosure(id);
    });
  }

  function getClosure(id) {
    const c = q('SELECT * FROM closures WHERE id = ?').get(id);
    if (!c) return null;
    const s = summarize('closure_id = ?', [id]);
    return { ...c, cash_count: c.cash_count ? JSON.parse(c.cash_count) : null, vat_breakdown: s.vat_breakdown, top_products: s.top_products };
  }

  function listClosures(limit = 60) { return q('SELECT * FROM closures ORDER BY id DESC LIMIT ?').all(limit); }

  return {
    getSettings, saveSettings, saveDraft, getDraft,
    listCategories, saveCategory, deleteCategory, listProducts, saveProduct, deleteProduct,
    listCustomers, getCustomer, saveCustomer, deleteCustomer,
    quote, createSale, invoiceSale, markPrinted, voidSale, getSale, listSales, listInvoices, verifyInvoiceChain,
    previewClosure, doClosure, getClosure, listClosures, countCash,
  };
}

module.exports = { createStore, splitVat, breakdown, lineTotal, stamp };
