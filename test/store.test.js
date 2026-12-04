'use strict';
// Ejecutar con: npm test   (usa node:sqlite, no necesita Electron)
const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { migrate } = require('../src/db');
const { createStore, splitVat, lineTotal } = require('../src/store');
const receipts = require('../src/receipts');

function fresh() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  migrate(db);
  return createStore(db);
}
const prod = (s, name) => s.listProducts().find((p) => p.name === name);

test('cálculo a peso: precio del kilo × gramos', () => {
  assert.equal(lineTotal('peso', 1200, 250), 300);   // 12 €/kg × 250 g = 3,00 €
  assert.equal(lineTotal('peso', 1600, 1000), 1600);
  assert.equal(lineTotal('peso', 1350, 333), 450);   // 4,4955 → 4,50 €
  assert.equal(lineTotal('peso', 999, 1), 1);        // 0,999 cts → 1 cto
  assert.equal(lineTotal('unidad', 120, 3), 360);
});

test('IVA incluido: desglose base + cuota', () => {
  assert.deepEqual(splitVat(1100, 10), { base: 1000, vat: 100 });
  assert.deepEqual(splitVat(1210, 21), { base: 1000, vat: 210 });
});

test('venta mixta (peso + unidades) en efectivo con cambio', () => {
  const s = fresh();
  const croq = prod(s, 'Croquetas');   // 16 €/kg
  const pan = prod(s, 'Pan');          // 1,20 € / unidad, IVA 4 %
  const sale = s.createSale({
    items: [{ product_id: croq.id, qty: 250 }, { product_id: pan.id, qty: 2 }],
    payment_method: 'efectivo', cash_given_cents: 1000,
  });
  assert.equal(sale.total_cents, 400 + 240);
  assert.equal(sale.base_cents + sale.vat_cents, sale.total_cents);
  assert.equal(sale.change_cents, 1000 - 640);
  assert.equal(sale.items[0].mode, 'peso');
  assert.equal(sale.items[0].qty, 250);
  assert.equal(sale.vat_breakdown.length, 2);
});

test('el precio del kilo se puede teclear en el momento', () => {
  const s = fresh();
  const p = prod(s, 'Lentejas');
  const sale = s.createSale({ items: [{ product_id: p.id, qty: 500, unit_price_cents: 1000 }], payment_method: 'tarjeta' });
  assert.equal(sale.total_cents, 500);
  assert.equal(sale.items[0].unit_price_cents, 1000);
});

test('línea libre (producto que no está dado de alta)', () => {
  const s = fresh();
  const sale = s.createSale({ items: [{ name: 'Callos', mode: 'peso', qty: 400, unit_price_cents: 1500, vat_rate: 10 }], payment_method: 'tarjeta' });
  assert.equal(sale.total_cents, 600);
  assert.equal(sale.items[0].product_id, null);
});

test('rechaza pesos, tickets y pagos no válidos sin dejar rastro', () => {
  const s = fresh();
  const p = prod(s, 'Croquetas');
  assert.throws(() => s.createSale({ items: [], payment_method: 'efectivo' }), /vacío/);
  assert.throws(() => s.createSale({ items: [{ product_id: p.id, qty: 0 }], payment_method: 'efectivo' }), /Peso/);
  assert.throws(() => s.createSale({ items: [{ product_id: p.id, qty: 60000 }], payment_method: 'efectivo' }), /Peso/);
  assert.throws(() => s.createSale({ items: [{ product_id: p.id, qty: 2.5 }], payment_method: 'efectivo' }), /cantidad/i);
  assert.throws(() => s.createSale({ items: [{ product_id: p.id, qty: 100 }], payment_method: 'bizum' }), /pago/);
  assert.throws(() => s.createSale({ items: [{ product_id: p.id, qty: 100 }], payment_method: 'efectivo', cash_given_cents: 10 }), /menor/);
  assert.equal(s.listSales().length, 0);
});

test('ticket en curso: se guarda y se borra al cobrar', () => {
  const s = fresh();
  const p = prod(s, 'Paella');
  s.saveDraft([{ product_id: p.id, qty: 300 }]);
  assert.equal(s.getDraft().length, 1);
  assert.equal(s.getSettings().cart_draft, undefined, 'no se mezcla con los ajustes');
  s.createSale({ items: s.getDraft(), payment_method: 'tarjeta' });
  assert.deepEqual(s.getDraft(), []);
});

test('si la venta falla, el ticket en curso NO se pierde', () => {
  const s = fresh();
  const p = prod(s, 'Paella');
  s.saveDraft([{ product_id: p.id, qty: 300 }]);
  assert.throws(() => s.createSale({ items: s.getDraft(), payment_method: 'efectivo', cash_given_cents: 1 }));
  assert.equal(s.getDraft().length, 1);
});

test('facturas: numeración correlativa y cadena de huellas', () => {
  const s = fresh();
  const p = prod(s, 'Cocido');
  const c = s.saveCustomer({ name: 'Bar Pepe S.L.', nif: 'b12345678' });
  const a = s.createSale({ items: [{ product_id: p.id, qty: 1000 }], payment_method: 'tarjeta' });
  const fa = s.invoiceSale(a.id, c.id);
  const b = s.createSale({ items: [{ product_id: p.id, qty: 500 }], payment_method: 'tarjeta', customer_id: c.id, invoice: true });
  const year = new Date().getFullYear();
  assert.equal(fa.invoice_number, `F-${year}-0001`);
  assert.equal(b.invoice_number, `F-${year}-0002`);
  assert.equal(b.invoice_prev_hash, fa.invoice_hash);
  assert.deepEqual(s.verifyInvoiceChain(), { ok: true, count: 2 });
  assert.throws(() => s.invoiceSale(a.id, c.id), /ya está facturado/);
});

test('cierre: cuadra, sobra o falta (con dinero inicial)', () => {
  const s = fresh();
  const p = prod(s, 'Croquetas');
  s.createSale({ items: [{ product_id: p.id, qty: 500 }], payment_method: 'efectivo' });   // 8,00 €
  s.createSale({ items: [{ product_id: p.id, qty: 250 }], payment_method: 'tarjeta' });    // 4,00 €
  const pv = s.previewClosure();
  assert.equal(pv.cash_cents, 800); assert.equal(pv.card_cents, 400); assert.equal(pv.sales_count, 2);
  const c = s.doClosure({ opening_float_cents: 5000, counted_cash_cents: 5700 });
  assert.equal(c.expected_cash_cents, 5800);
  assert.equal(c.difference_cents, -100);
  assert.equal(s.previewClosure().sales_count, 0);
  assert.throws(() => s.doClosure({ counted_cash_cents: 0 }), /No hay ventas/);
});

test('cierre con recuento de billetes y monedas', () => {
  const s = fresh();
  const p = prod(s, 'Pan');
  s.createSale({ items: [{ product_id: p.id, qty: 5 }], payment_method: 'efectivo' }); // 6,00 €
  const count = { 2000: 2, 1000: 1, 500: 1, 100: 1 };                                  // 56,00 €
  const c = s.doClosure({ opening_float_cents: 5000, cash_count: count });
  assert.equal(c.counted_cash_cents, 5600);
  assert.equal(c.difference_cents, 0);
  assert.deepEqual(c.cash_count, { 2000: 2, 1000: 1, 500: 1, 100: 1 });
  assert.throws(() => s.countCash({ 300: 1 }), /no válido/);
});

test('anular: no cuenta en caja y exige motivo', () => {
  const s = fresh();
  const p = prod(s, 'Pisto');
  const a = s.createSale({ items: [{ product_id: p.id, qty: 400 }], payment_method: 'efectivo' });
  assert.throws(() => s.voidSale(a.id, ''), /motivo/);
  s.voidSale(a.id, 'error de peso');
  const pv = s.previewClosure();
  assert.equal(pv.total_cents, 0); assert.equal(pv.voided_count, 1);
});

test('rendimiento: 3.000 ventas y cierre en poco tiempo', () => {
  const s = fresh();
  const prods = s.listProducts();
  const t0 = Date.now();
  for (let i = 0; i < 3000; i += 1) {
    const a = prods[i % prods.length]; const b = prods[(i * 7) % prods.length];
    s.createSale({ items: [{ product_id: a.id, qty: a.mode === 'peso' ? 100 + (i % 900) : 1 }, { product_id: b.id, qty: b.mode === 'peso' ? 250 : 2 }],
      payment_method: i % 3 ? 'efectivo' : 'tarjeta' });
  }
  const pv = s.previewClosure();
  assert.equal(pv.sales_count, 3000);
  assert.equal(s.listSales().length, 500);
  s.doClosure({ opening_float_cents: 0, counted_cash_cents: pv.cash_cents });
  assert.ok(Date.now() - t0 < 15000, `tardó ${Date.now() - t0} ms`);
});

test('plantillas: el ticket muestra peso y precio por kilo', () => {
  const s = fresh();
  const p = prod(s, 'Croquetas');
  const sale = s.createSale({ items: [{ product_id: p.id, qty: 250 }], payment_method: 'efectivo', cash_given_cents: 500 });
  const html = receipts.ticketHtml(sale, s.getSettings());
  assert.match(html, /0,250 kg x 16,00\s€\/kg/);
  assert.match(html, /4,00\s€/);
  const c = s.doClosure({ opening_float_cents: 0, cash_count: { 200: 2 } });
  assert.match(receipts.closureHtml(c, s.getSettings()), /CUADRA/);
});
