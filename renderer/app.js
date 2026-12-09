'use strict';
/* Interfaz del TPV (HTML + JS plano, sin frameworks: fácil de mantener y de arreglar). */

// ───────────────────────── Utilidades ─────────────────────────
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (c) => `${(c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const eurNum = (c) => (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inputEur = (c) => (c / 100).toFixed(2).replace('.', ',');
const kg = (g) => `${(g / 1000).toLocaleString('es-ES', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`;
const parseEur = (s) => {
  const t = String(s ?? '').trim().replace(/\s|€/g, '').replace(/\./g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};
/** "250" → 250 g ;  "0,25" → 250 g (si lleva coma se entiende en kilos, como marca la báscula) */
const parseGrams = (s) => {
  const t = String(s ?? '').trim();
  if (!t) return 0;
  const n = Number(t.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return 0;
  return t.includes(',') ? Math.round(n * 1000) : Math.round(n);
};
/** Igual que en el servidor (src/store.js): precio del kilo × gramos / 1000 */
const lineTotal = (l) => (l.mode === 'peso' ? Math.round((l.unit_price_cents * l.qty) / 1000) : l.unit_price_cents * l.qty);
const todayStr = () => new Date().toLocaleDateString('sv-SE');
const dEs = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
const hhmm = (s) => (s ? s.slice(11, 16) : '');
const tpvApi = window.api; // no llamar "api": choca con window.api del preload

const S = {
  view: 'tpv', settings: {}, cats: [], prods: [], activeCat: null,
  cart: [],        // [{ k, product_id|null, name, mode, qty, unit_price_cents, vat_rate }]
  salesTab: 'tickets', salesDate: todayStr(),
  cashCount: null, // recuento de billetes y monedas del cierre
};
let lineKey = 1;

let toastTimer = null;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg; t.className = `toast ${kind}`; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, kind === 'err' ? 6000 : 2800);
}

async function safe(fn) {
  try { return await fn(); } catch (e) { toast(e.message || String(e), 'err'); return undefined; }
}

// Cualquier error inesperado de la pantalla queda anotado en el registro.
window.addEventListener('error', (e) => { tpvApi.reportError(`${e.message} @ ${e.filename}:${e.lineno}`); });
window.addEventListener('unhandledrejection', (e) => { tpvApi.reportError(String(e.reason && (e.reason.stack || e.reason))); });

// ───────────────────────── Modal ─────────────────────────
function closeModal() { $('#modal-root').innerHTML = ''; document.onkeydown = null; }
function openModal(html, { wide = false, onBackdrop = closeModal } = {}) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="backdrop"><div class="modal ${wide ? 'wide' : ''}">${html}</div></div>`;
  root.querySelector('.backdrop').addEventListener('pointerdown', (e) => { if (e.target.classList.contains('backdrop')) onBackdrop(); });
  document.onkeydown = (e) => { if (e.key === 'Escape') onBackdrop(); };
  return root.querySelector('.modal');
}
function confirmBox(title, text, okLabel = 'Aceptar', danger = false) {
  return new Promise((resolve) => {
    const m = openModal(`<h2>${esc(title)}</h2><p class="lead">${esc(text)}</p>
      <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl ${danger ? 'danger-fill' : 'gold'}" data-x="ok">${esc(okLabel)}</button></div>`,
    { onBackdrop: () => { closeModal(); resolve(false); } });
    m.addEventListener('click', (e) => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      closeModal(); resolve(x.dataset.x === 'ok');
    });
  });
}

// ───────────────────────── Teclado numérico en pantalla ─────────────────────────
const keypadHtml = () => `<div class="keypad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫']
  .map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`;

/**
 * Campos numéricos táctiles: cada campo es un botón que muestra su valor; el teclado escribe en el activo.
 * fields: { clave: { el, value, decimals } }   onChange(clave)
 * El primer toque tras elegir un campo sustituye el valor (como una calculadora).
 */
function numFields(root, fields, first, onChange) {
  let active = first; let fresh = true;
  const paint = () => {
    for (const [k, f] of Object.entries(fields)) {
      f.el.classList.toggle('active', k === active);
      $('.v', f.el).textContent = f.value === '' ? (f.placeholder ?? '0') : f.value;
    }
  };
  const press = (key) => {
    const f = fields[active];
    let v = fresh ? '' : f.value;
    if (key === '⌫') v = v.slice(0, -1);
    else if (key === 'C') v = '';
    else if (key === ',') { if (v.includes(',') || f.decimals === 0) return; v = `${v || '0'},`; }
    else {
      const dec = v.split(',')[1];
      if (dec !== undefined && dec.length >= (f.decimals ?? 2)) return;
      if (v.replace(',', '').length >= 8) return;
      v = (v === '0' ? '' : v) + key;
    }
    f.value = v; fresh = false; paint(); onChange(active);
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (b) { press(b.dataset.k); return; }
    const fb = e.target.closest('[data-f]');
    if (fb && fields[fb.dataset.f]) { active = fb.dataset.f; fresh = true; paint(); }
  });
  const onKey = (e) => {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === ',' || e.key === '.') press(',');
    else if (e.key === 'Backspace') press('⌫');
    else if (e.key === 'Delete') press('C');
    else return false;
    return true;
  };
  paint();
  return {
    set(k, value) { fields[k].value = value; paint(); },
    get(k) { return fields[k].value; },
    focus(k) { active = k; fresh = true; paint(); },
    get active() { return active; },
    onKey,
  };
}

// ───────────────────────── Datos comunes ─────────────────────────
async function loadCatalog() {
  [S.cats, S.prods, S.settings] = await Promise.all([
    tpvApi.store('listCategories'), tpvApi.store('listProducts'), tpvApi.store('getSettings'),
  ]);
  if (!S.cats.some((c) => c.id === S.activeCat)) S.activeCat = S.cats[0] ? S.cats[0].id : null;
  $('#brandname').textContent = S.settings.commercial_name || '';
}

// ───────────────────────── Navegación ─────────────────────────
const VIEWS = { tpv: viewTPV, sales: viewSales, cash: viewCash, customers: viewCustomers, products: viewProducts, settings: viewSettings };

async function go(view) {
  S.view = view;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.nav === view));
  await safe(async () => { await loadCatalog(); await VIEWS[view](); });
}

// ───────────────────────── Ticket en curso (se guarda en cada cambio) ─────────────────────────
let draftTimer = null;
function saveDraftSoon() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    tpvApi.store('saveDraft', S.cart.map(({ k, ...l }) => l)).catch((e) => tpvApi.reportError(`saveDraft: ${e.message}`));
  }, 250);
}
async function restoreDraft() {
  const draft = await safe(() => tpvApi.store('getDraft')) || [];
  const ok = draft.filter((l) => l.product_id == null || S.prods.some((p) => p.id === l.product_id));
  S.cart = ok.map((l) => ({ ...l, k: lineKey++ }));
  if (S.cart.length) toast('Se ha recuperado el ticket que estaba a medias', 'ok');
}

const cartTotal = () => S.cart.reduce((s, l) => s + lineTotal(l), 0);

function setCart(lines) { S.cart = lines; saveDraftSoon(); paintCart(); }

function addUnit(p, n = 1) {
  const ex = S.cart.find((l) => l.product_id === p.id && l.mode === 'unidad' && l.unit_price_cents === p.price_cents);
  if (ex) ex.qty = Math.min(ex.qty + n, 999);
  else S.cart.push({ k: lineKey++, product_id: p.id, name: p.name, mode: 'unidad', qty: n, unit_price_cents: p.price_cents, vat_rate: p.vat_rate });
  setCart(S.cart);
}

// ───────────────────────── VENDER ─────────────────────────
function viewTPV() {
  const prods = S.prods.filter((p) => p.category_id === S.activeCat);
  $('#view').innerHTML = `
  <div class="tpv">
    <section class="tpv-left">
      <div class="cats">${S.cats.map((c) => `<button class="cat ${c.id === S.activeCat ? 'active' : ''}" data-cat="${c.id}">${esc(c.icon)} ${esc(c.name)}</button>`).join('')}
        <button class="cat other" data-act="free-line">➕ Otro importe</button></div>
      <div class="products">${prods.length ? prods.map((p) => `
        <button class="prod ${p.mode}" data-add="${p.id}"><span class="n">${esc(p.name)}</span>
          <span class="p">${eur(p.price_cents)}<small>${p.mode === 'peso' ? ' /kg' : ' /ud'}</small></span>
          ${p.mode === 'peso' ? '<span class="badge">⚖</span>' : ''}</button>`).join('')
        : '<div class="empty">No hay productos en esta categoría.<br>Añádelos en “Productos”.</div>'}</div>
    </section>
    <section class="ticket">
      <div class="ticket-h"><h2>Ticket</h2><button class="btn sm" data-act="clear">🗑 Vaciar</button></div>
      <div class="lines" id="lines"></div>
      <div class="tfoot">
        <div class="total"><span>TOTAL</span><span id="total">0,00 €</span></div>
        <div class="pay"><button class="btn gold" data-act="pay-cash">💶 Efectivo</button><button class="btn gold" data-act="pay-card">💳 Tarjeta</button></div>
      </div>
    </section>
  </div>`;
  $('.cats').onclick = (e) => { const b = e.target.closest('[data-cat]'); if (b) { S.activeCat = Number(b.dataset.cat); viewTPV(); } };
  $('.products').onclick = (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const p = S.prods.find((x) => x.id === Number(b.dataset.add)); if (!p) return;
    if (p.mode === 'peso') weighModal(p); else addUnit(p);
  };
  $('#lines').onclick = (e) => {
    const b = e.target.closest('[data-q]');
    if (b) {
      const l = S.cart.find((x) => x.k === Number(b.dataset.k)); if (!l) return;
      l.qty += Number(b.dataset.q);
      setCart(l.qty <= 0 ? S.cart.filter((x) => x !== l) : S.cart);
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) { setCart(S.cart.filter((x) => x.k !== Number(del.dataset.del))); return; }
    const row = e.target.closest('[data-edit]');
    if (row) { const l = S.cart.find((x) => x.k === Number(row.dataset.edit)); if (l && l.mode === 'peso') weighModal(null, l); }
  };
  paintCart();
}

function paintCart() {
  const box = $('#lines'); if (!box) return;
  box.innerHTML = S.cart.length ? S.cart.map((l) => (l.mode === 'peso' ? `
    <div class="line" data-edit="${l.k}">
      <span class="nm">⚖ ${esc(l.name)}</span><b class="right">${eur(lineTotal(l))}</b>
      <span class="muted">${kg(l.qty)} × ${eur(l.unit_price_cents)}/kg · <u>tocar para cambiar</u></span>
      <span class="qty"><button data-del="${l.k}" class="x">✕</button></span>
    </div>` : `
    <div class="line">
      <span class="nm">${esc(l.name)}</span><b class="right">${eur(lineTotal(l))}</b>
      <span class="muted">${eur(l.unit_price_cents)} c/u</span>
      <span class="qty"><button data-k="${l.k}" data-q="-1">−</button><b>${l.qty}</b><button data-k="${l.k}" data-q="1">+</button></span>
    </div>`)).join('') : '<div class="empty">Toca un producto para añadirlo.<br><br>⚖ Los productos a peso piden los gramos.</div>';
  $('#total').textContent = eur(cartTotal());
  box.scrollTop = box.scrollHeight;
}

/** Pesar: precio del kilo (editable) + gramos → importe. También se puede pedir "X euros de…". */
function weighModal(p, line = null) {
  const base = line || { product_id: p.id, name: p.name, mode: 'peso', qty: 0, unit_price_cents: p.price_cents, vat_rate: p.vat_rate };
  const m = openModal(`
    <h2>⚖ ${esc(base.name)}</h2>
    <div class="wfields">
      <button class="wf" data-f="g"><span class="k">Peso</span><span class="v"></span><span class="u">gramos</span></button>
      <button class="wf" data-f="p"><span class="k">Precio del kilo</span><span class="v"></span><span class="u">€/kg</span></button>
      <button class="wf" data-f="e"><span class="k">o importe</span><span class="v"></span><span class="u">€</span></button>
    </div>
    <div class="quick">${[100, 150, 200, 250, 300, 500, 750, 1000].map((g) => `<button class="btn" data-qg="${g}">${g >= 1000 ? '1 kg' : `${g} g`}</button>`).join('')}<button class="btn" data-k="C">Borrar</button></div>
    ${keypadHtml()}
    <div class="wresult" id="wres"></div>
    <p class="hint">Escribe los gramos (250) o los kilos con coma como en la báscula (0,250).</p>
    <div class="actions">${line ? '<button class="btn xl danger" data-x="del">Quitar</button>' : ''}<button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">${line ? 'Guardar' : 'Añadir'}</button></div>`, { wide: true });
  const st = { grams: base.qty, price: base.unit_price_cents };
  const nf = numFields(m, {
    g: { el: $('[data-f=g]', m), value: base.qty ? String(base.qty) : '', decimals: 3, placeholder: '0' },
    p: { el: $('[data-f=p]', m), value: inputEur(base.unit_price_cents), decimals: 2 },
    e: { el: $('[data-f=e]', m), value: '', decimals: 2, placeholder: '—' },
  }, 'g', (k) => {
    if (k === 'g') { st.grams = parseGrams(nf.get('g')); nf.set('e', ''); }
    if (k === 'p') { st.price = parseEur(nf.get('p')) ?? 0; nf.set('e', ''); }
    if (k === 'e') {
      const e = parseEur(nf.get('e')) ?? 0;
      st.grams = st.price > 0 ? Math.round((e * 1000) / st.price) : 0;
      nf.set('g', st.grams ? String(st.grams) : '');
    }
    paintRes();
  });
  function paintRes() {
    const total = Math.round((st.price * st.grams) / 1000);
    $('#wres', m).innerHTML = st.grams > 0
      ? `${kg(st.grams)} × ${eur(st.price)}/kg = <b>${eur(total)}</b>` : '<span class="muted">Escribe el peso</span>';
  }
  paintRes();
  const accept = () => {
    if (!st.grams || st.grams < 1) { toast('Escribe el peso', 'err'); return; }
    if (st.grams > 50000) { toast('Peso demasiado alto (máximo 50 kg)', 'err'); return; }
    if (!st.price) { toast('Escribe el precio del kilo', 'err'); return; }
    closeModal();
    if (line) { line.qty = st.grams; line.unit_price_cents = st.price; setCart(S.cart); } else {
      setCart([...S.cart, { ...base, k: lineKey++, qty: st.grams, unit_price_cents: st.price }]);
    }
  };
  m.addEventListener('click', (e) => {
    const qg = e.target.closest('[data-qg]');
    if (qg) { nf.focus('g'); nf.set('g', qg.dataset.qg); st.grams = Number(qg.dataset.qg); nf.set('e', ''); paintRes(); return; }
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'ok') accept();
    else if (x.dataset.x === 'del') { closeModal(); setCart(S.cart.filter((l) => l !== line)); } else closeModal();
  });
  document.onkeydown = (e) => {
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'Enter') accept();
    else if (nf.onKey(e)) e.preventDefault();
  };
}

/** Línea libre: un importe suelto (algo que no está dado de alta). */
function freeLineModal() {
  const m = openModal(`<h2>➕ Otro importe</h2>
    <div class="wfields one"><button class="wf" data-f="e"><span class="k">Importe</span><span class="v"></span><span class="u">€</span></button></div>
    ${keypadHtml()}
    <label class="f">Concepto (opcional)<input id="fl_name" placeholder="Varios"></label>
    <label class="f">IVA<select id="fl_vat"><option value="10" selected>10 %</option><option value="4">4 %</option><option value="21">21 %</option><option value="0">0 %</option></select></label>
    <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Añadir</button></div>`);
  const nf = numFields(m, { e: { el: $('[data-f=e]', m), value: '', decimals: 2 } }, 'e', () => {});
  const accept = () => {
    const c = parseEur(nf.get('e'));
    if (!c) { toast('Escribe el importe', 'err'); return; }
    closeModal();
    setCart([...S.cart, { k: lineKey++, product_id: null, name: $('#fl_name', m)?.value.trim() || 'Varios', mode: 'unidad', qty: 1, unit_price_cents: c, vat_rate: Number($('#fl_vat', m).value) }]);
  };
  m.addEventListener('click', (e) => { const x = e.target.closest('[data-x]'); if (x) { if (x.dataset.x === 'ok') accept(); else closeModal(); } });
  document.onkeydown = (e) => {
    if (e.target && e.target.id === 'fl_name') { if (e.key === 'Enter') accept(); return; }
    if (e.key === 'Escape') closeModal(); else if (e.key === 'Enter') accept(); else if (nf.onKey(e)) e.preventDefault();
  };
}

// ───────────────────────── Cobro ─────────────────────────
let selling = false;
async function finishSale(method, cashGiven) {
  if (selling) return; // evita cobrar dos veces con un doble toque
  selling = true;
  try {
    const items = S.cart.map((l) => (l.product_id != null
      ? { product_id: l.product_id, qty: l.qty, unit_price_cents: l.unit_price_cents }
      : { name: l.name, mode: l.mode, qty: l.qty, unit_price_cents: l.unit_price_cents, vat_rate: l.vat_rate }));
    const sale = await safe(() => tpvApi.store('createSale', { items, payment_method: method, cash_given_cents: cashGiven }));
    if (!sale) return;
    // El cajón se abre en segundo plano: si falla se avisa, pero la venta ya está guardada.
    tpvApi.drawerAfterSale(method).catch((e) => toast(e.message, 'err'));
    clearTimeout(draftTimer);
    S.cart = []; paintCart();
    afterSale(sale);
  } finally { selling = false; }
}

async function printTicket(saleId) {
  try { await tpvApi.printTicket(saleId); return true; } catch (e) { toast(e.message, 'err'); return false; }
}

/** Tras cobrar: cambio bien grande y elegir ticket / factura / nada. */
function afterSale(sale) {
  const mode = S.settings.ticket_mode || 'preguntar';
  const change = sale.change_cents ? `<div class="change"><span>Cambio</span><b>${eur(sale.change_cents)}</b></div>` : '';
  if (mode === 'siempre') printTicket(sale.id);
  if (mode === 'nunca' && !sale.change_cents) { toast(`Cobrado ${eur(sale.total_cents)}`, 'ok'); return; }
  const ask = mode === 'preguntar';
  const m = openModal(`<h2>✔ Cobrado ${eur(sale.total_cents)}</h2>${change}
    ${ask ? '<p class="lead center">¿Quiere ticket?</p>' : ''}
    <div class="choice">
      <button class="btn xl" data-x="none">${ask ? 'No, sin ticket' : 'Listo'}</button>
      ${mode !== 'siempre' ? '<button class="btn xl gold" data-x="ticket">🖨 Ticket</button>' : ''}
      <button class="btn xl" data-x="invoice">🧾 Factura</button>
    </div>`, { onBackdrop: closeModal });
  document.onkeydown = (e) => { if (e.key === 'Escape' || e.key === 'Enter') closeModal(); };
  m.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    closeModal();
    if (x.dataset.x === 'ticket') { if (await printTicket(sale.id)) toast('Ticket impreso', 'ok'); }
    if (x.dataset.x === 'invoice') await invoiceFlow(sale.id);
  });
}

async function invoiceFlow(saleId) {
  const c = await pickCustomer(); if (!c) return false;
  const sale = await safe(() => tpvApi.store('invoiceSale', saleId, c.id));
  if (!sale) return false;
  toast(`Factura ${sale.invoice_number} hecha`, 'ok');
  await printTicket(sale.id);                                   // ticket con los datos de la factura
  await safe(() => tpvApi.invoicePdf(sale.id, { open: true })); // y la factura A4 en PDF
  return true;
}

function payCash() {
  const total = cartTotal();
  if (!S.cart.length) { toast('El ticket está vacío', 'err'); return; }
  const notes = [500, 1000, 2000, 5000, 10000].filter((n) => n >= total).slice(0, 4);
  const m = openModal(`<h2>💶 Efectivo</h2>
    <div class="bigline"><span>Total</span><b>${eur(total)}</b></div>
    <div class="quick big"><button class="btn gold" data-g="${total}">Justo</button>${notes.map((n) => `<button class="btn" data-g="${n}">${n / 100} €</button>`).join('')}</div>
    <div class="wfields one"><button class="wf" data-f="g"><span class="k">Me da</span><span class="v"></span><span class="u">€</span></button></div>
    ${keypadHtml()}
    <div class="bigline"><span>Cambio</span><b id="chg">—</b></div>
    <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Cobrar</button></div>`);
  let given = null;
  const upd = () => { $('#chg', m).textContent = given != null && given >= total ? eur(given - total) : '—'; };
  const nf = numFields(m, { g: { el: $('[data-f=g]', m), value: '', decimals: 2, placeholder: eurNum(total) } }, 'g', () => {
    given = parseEur(nf.get('g')); upd();
  });
  const confirm = (g) => {
    const v = g ?? (given == null ? total : given); // sin teclear nada = importe justo
    if (v < total) { toast('No llega al total', 'err'); return; }
    finishSale('efectivo', v);
  };
  m.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]'); if (g) { confirm(Number(g.dataset.g)); return; } // un toque en un billete = cobrado
    const x = e.target.closest('[data-x]');
    if (x) { if (x.dataset.x === 'ok') confirm(); else closeModal(); }
  });
  document.onkeydown = (e) => {
    if (e.key === 'Escape') closeModal(); else if (e.key === 'Enter') confirm(); else if (nf.onKey(e)) e.preventDefault();
  };
}

async function payCard() {
  if (!S.cart.length) { toast('El ticket está vacío', 'err'); return; }
  if (await confirmBox('💳 Tarjeta', `Cobrar ${eur(cartTotal())} con tarjeta. ¿El datáfono ha aprobado el pago?`, 'Sí, cobrado')) finishSale('tarjeta', null);
}

// ───────────────────────── Clientes (para facturas) ─────────────────────────
async function pickCustomer() {
  const m = openModal(`<h2>🧾 Factura: ¿a qué cliente?</h2>
    <div class="row"><input id="cq" class="grow" placeholder="Buscar por nombre, NIF o teléfono…"><button class="btn gold" data-x="new">+ Nuevo</button></div>
    <div class="pick" id="clist"></div>
    <div class="actions"><button class="btn xl" data-x="cancel">Cancelar</button></div>`, { wide: true });
  const paint = async () => {
    const list = await safe(() => tpvApi.store('listCustomers', $('#cq', m).value));
    $('#clist', m).innerHTML = (list && list.length) ? list.map((c) =>
      `<button data-c="${c.id}"><b>${esc(c.name)}</b> <span class="muted">${esc(c.nif)}${c.nif ? '' : ' · ⚠ sin NIF'}</span></button>`).join('')
      : '<div class="empty">Sin resultados</div>';
  };
  $('#cq', m).oninput = paint; paint();
  return new Promise((resolve) => {
    m.addEventListener('click', async (e) => {
      const c = e.target.closest('[data-c]'); const x = e.target.closest('[data-x]');
      if (c) {
        const cust = await safe(() => tpvApi.store('getCustomer', Number(c.dataset.c)));
        if (cust && !cust.nif) { toast('Este cliente no tiene NIF/CIF: edítalo en “Clientes”', 'err'); return; }
        closeModal(); resolve(cust || null);
      } else if (x && x.dataset.x === 'new') {
        const cust = await customerForm();
        if (cust && !cust.nif) toast('Para facturar hace falta el NIF/CIF del cliente', 'err');
        resolve(cust && cust.nif ? cust : null);
      } else if (x) { closeModal(); resolve(null); }
    });
  });
}

function customerForm(c = {}) {
  return new Promise((resolve) => {
    const m = openModal(`<h2>${c.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
      <div class="form-grid">
        <label class="f full">Nombre / razón social *<input id="c_name" value="${esc(c.name)}"></label>
        <label class="f">NIF / CIF<input id="c_nif" value="${esc(c.nif)}"></label>
        <label class="f">Teléfono<input id="c_phone" value="${esc(c.phone)}"></label>
        <label class="f full">Dirección<input id="c_address" value="${esc(c.address)}"></label>
        <label class="f">C. postal<input id="c_zip" value="${esc(c.zip)}"></label>
        <label class="f">Población<input id="c_city" value="${esc(c.city)}"></label>
        <label class="f full">Email<input id="c_email" value="${esc(c.email)}"></label>
      </div>
      <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Guardar</button></div>`, { wide: true, onBackdrop: () => {} });
    m.addEventListener('click', async (e) => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'no') { closeModal(); resolve(null); return; }
      const v = (id) => $(`#c_${id}`, m).value;
      const saved = await safe(() => tpvApi.store('saveCustomer', {
        id: c.id, name: v('name'), nif: v('nif'), phone: v('phone'), address: v('address'), zip: v('zip'), city: v('city'), email: v('email'), notes: c.notes || '',
      }));
      if (saved) { closeModal(); resolve(saved); }
    });
  });
}

// ───────────────────────── VENTAS ─────────────────────────
async function viewSales() {
  const root = $('#view');
  root.innerHTML = `<h1>Ventas</h1>
    <div class="tabs"><button data-t="tickets" class="${S.salesTab === 'tickets' ? 'active' : ''}">Tickets del día</button>
    <button data-t="invoices" class="${S.salesTab === 'invoices' ? 'active' : ''}">Facturas del año</button></div><div id="sbody"></div>`;
  root.querySelector('.tabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { S.salesTab = b.dataset.t; viewSales(); } };
  if (S.salesTab === 'tickets') await salesTickets(); else await salesInvoices();
}

async function salesTickets() {
  const sales = await tpvApi.store('listSales', { date: S.salesDate });
  const ok = sales.filter((s) => s.status === 'ok');
  const total = ok.reduce((a, s) => a + s.total_cents, 0);
  $('#sbody').innerHTML = `
    <div class="row card"><label class="f">Día<input type="date" id="sdate" value="${S.salesDate}"></label>
      <div class="grow"></div><div class="right"><div class="muted">${ok.length} tickets</div><div class="bignum">${eur(total)}</div></div></div>
    <div class="card"><table class="t"><thead><tr><th>Nº</th><th>Hora</th><th>Pago</th><th class="right">Total</th><th>Estado</th><th></th></tr></thead><tbody>
    ${sales.map((s) => `<tr>
      <td>${String(s.ticket_number).padStart(5, '0')}</td><td>${hhmm(s.created_at)}</td><td>${s.payment_method === 'efectivo' ? '💶 Efectivo' : '💳 Tarjeta'}</td>
      <td class="right"><b>${eur(s.total_cents)}</b></td>
      <td>${s.status === 'anulada' ? `<span class="tag err" title="${esc(s.void_reason)}">Anulado</span>` : s.invoice_number ? `<span class="tag gold">${esc(s.invoice_number)}</span>` : '<span class="tag ok">Cobrado</span>'}${s.closure_id ? ' <span class="tag">Cerrado</span>' : ''}</td>
      <td class="right nowrap">
        <button class="btn sm" data-act="see" data-id="${s.id}">Ver</button>
        ${s.status === 'ok' ? `<button class="btn sm" data-act="reprint" data-id="${s.id}">🖨 Ticket</button>
        ${s.invoice_number ? `<button class="btn sm" data-act="pdf" data-id="${s.id}">📄 Factura</button>`
          : `<button class="btn sm" data-act="invoice" data-id="${s.id}">🧾 Facturar</button>`}
        ${!s.invoice_number && !s.closure_id ? `<button class="btn sm danger" data-act="void" data-id="${s.id}">Anular</button>` : ''}` : ''}</td></tr>`).join('')
      || '<tr><td colspan="6" class="empty">No hay ventas este día</td></tr>'}
    </tbody></table></div>`;
  $('#sdate').onchange = (e) => { S.salesDate = e.target.value || todayStr(); viewSales(); };
}

async function salesInvoices() {
  const list = await tpvApi.store('listInvoices', {});
  const chain = await tpvApi.store('verifyInvoiceChain');
  $('#sbody').innerHTML = `<div class="card row"><span class="grow">${chain.ok
    ? `<span class="tag ok">✔ Numeración y huellas correctas</span> <span class="muted">${chain.count} facturas</span>`
    : `<span class="tag err">⚠ Cadena alterada en ${esc(chain.broken_at)}</span>`}</span></div>
    <div class="card"><table class="t"><thead><tr><th>Factura</th><th>Fecha</th><th>Cliente</th><th class="right">Base</th><th class="right">IVA</th><th class="right">Total</th><th></th></tr></thead><tbody>
    ${list.map((f) => `<tr><td><b>${esc(f.invoice_number)}</b></td><td>${dEs(f.invoice_issued_at)}</td><td>${esc(f.invoice_customer.name)}<br><span class="muted">${esc(f.invoice_customer.nif)}</span></td>
      <td class="right">${eur(f.base_cents)}</td><td class="right">${eur(f.vat_cents)}</td><td class="right"><b>${eur(f.total_cents)}</b></td>
      <td class="right"><button class="btn sm" data-act="pdf" data-id="${f.id}">📄 Abrir</button></td></tr>`).join('')
      || '<tr><td colspan="7" class="empty">Todavía no hay facturas este año</td></tr>'}
    </tbody></table></div>`;
}

async function seeSale(id) {
  const s = await safe(() => tpvApi.store('getSale', id)); if (!s) return;
  const m = openModal(`<h2>Ticket ${String(s.ticket_number).padStart(5, '0')} · ${hhmm(s.created_at)}</h2>
    <table class="t"><tbody>${s.items.map((i) => `<tr><td><b>${esc(i.name)}</b><br><span class="muted">${i.mode === 'peso' ? `${kg(i.qty)} × ${eur(i.unit_price_cents)}/kg` : `${i.qty} × ${eur(i.unit_price_cents)}`}</span></td>
      <td class="right">${eur(i.line_total_cents)}</td></tr>`).join('')}</tbody></table>
    <div class="bigline"><span>Total</span><b>${eur(s.total_cents)}</b></div>
    ${s.status === 'anulada' ? `<p class="tag err">Anulado: ${esc(s.void_reason)}</p>` : ''}
    <div class="actions"><button class="btn xl gold" data-x="ok">Cerrar</button></div>`);
  m.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) closeModal(); });
}

// ───────────────────────── CIERRE DE CAJA (sencillo) ─────────────────────────
async function viewCash() {
  const [p, closures] = await Promise.all([tpvApi.store('previewClosure'), tpvApi.store('listClosures', 15)]);
  const float0 = Number(S.settings.default_float_cents || 0);
  S.cashCount = null;
  const nothing = !p.sales_count && !p.voided_count;
  $('#view').innerHTML = `<h1>Cierre de caja</h1>
  <div class="closure">
    <div class="card sold">
      <div class="k">Vendido desde el último cierre${p.since ? ` <span class="muted">(desde el ${dEs(p.since)} a las ${hhmm(p.since)})</span>` : ''}</div>
      <div class="huge">${eur(p.total_cents)}</div>
      <div class="split">
        <div><span>💶 Efectivo</span><b>${eur(p.cash_cents)}</b></div>
        <div><span>💳 Tarjeta</span><b>${eur(p.card_cents)}</b></div>
        <div><span>🧾 Tickets</span><b>${p.sales_count}</b></div>
      </div>
    </div>
    <div class="card count">
      <div class="wfields two">
        <button class="wf" data-f="f"><span class="k">1 · Dinero al empezar</span><span class="v"></span><span class="u">€ (el cambio que se dejó)</span></button>
        <button class="wf" data-f="c"><span class="k">2 · Dinero que hay ahora</span><span class="v"></span><span class="u">€ en el cajón</span></button>
      </div>
      <div class="row"><button class="btn grow" data-act="cash-count">🪙 Contar billetes y monedas</button></div>
      ${keypadHtml()}
      <div class="verdict" id="verdict"></div>
      <button class="btn gold xl block" data-act="close-cash" ${nothing ? 'disabled' : ''}>🔒 Hacer cierre</button>
      ${nothing ? '<p class="muted center">No hay ventas desde el último cierre.</p>' : ''}
    </div>
  </div>
  <details class="card"><summary>Cierres anteriores</summary><table class="t"><thead><tr><th>Nº</th><th>Fecha</th><th class="right">Total</th><th class="right">Efectivo</th><th class="right">Tarjeta</th><th class="right">Caja</th><th></th></tr></thead><tbody>
    ${closures.map((c) => `<tr><td>${c.number}</td><td>${dEs(c.closed_at)} ${hhmm(c.closed_at)}</td><td class="right"><b>${eur(c.total_cents)}</b></td>
      <td class="right">${eur(c.cash_cents)}</td><td class="right">${eur(c.card_cents)}</td>
      <td class="right diff ${c.difference_cents === 0 ? 'ok' : 'bad'}">${c.difference_cents === 0 ? '✔ Cuadró' : `${c.difference_cents > 0 ? 'Sobró' : 'Faltó'} ${eur(Math.abs(c.difference_cents))}`}</td>
      <td class="right"><button class="btn sm" data-act="print-closure" data-id="${c.id}">🖨</button></td></tr>`).join('')
      || '<tr><td colspan="7" class="empty">Aún no hay cierres</td></tr>'}</tbody></table></details>`;

  const root = $('.count');
  const vals = { f: float0, c: null };
  const paint = () => {
    const expected = vals.f + p.cash_cents;
    const v = $('#verdict');
    if (vals.c == null) { v.className = 'verdict'; v.innerHTML = `Debería haber <b>${eur(expected)}</b> en el cajón`; return; }
    const d = vals.c - expected;
    v.className = `verdict ${d === 0 ? 'ok' : 'bad'}`;
    v.innerHTML = d === 0 ? `✔ La caja cuadra <small>(${eur(expected)})</small>`
      : `${d > 0 ? 'Sobran' : 'Faltan'} <b>${eur(Math.abs(d))}</b> <small>Debería haber ${eur(expected)}</small>`;
  };
  const nf = numFields(root, {
    f: { el: $('[data-f=f]', root), value: inputEur(float0), decimals: 2 },
    c: { el: $('[data-f=c]', root), value: '', decimals: 2, placeholder: '—' },
  }, 'c', (k) => {
    const t = nf.get(k);
    vals[k] = k === 'f' ? (parseEur(t) ?? 0) : parseEur(t);
    if (k === 'c') S.cashCount = null; // si se teclea a mano, deja de valer el recuento
    paint();
  });
  S.cashUI = { vals, nf, paint };
  document.onkeydown = (e) => { if (!$('#modal-root').innerHTML && nf.onKey(e)) e.preventDefault(); };
  paint();
}

const DENOMS = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const denLabel = (d) => (d >= 100 ? `${d / 100} €` : d === 1 ? '1 cto' : `${d} cts`);

function cashCountModal() {
  const count = { ...(S.cashCount || {}) };
  const m = openModal(`<h2>🪙 Contar billetes y monedas</h2>
    <p class="hint">Toca + por cada billete o moneda (o escribe el número).</p>
    <div class="denoms">${DENOMS.map((d) => `<div class="den ${d >= 500 ? 'note' : 'coin'}">
      <span class="dl">${denLabel(d)}</span>
      <button data-d="${d}" data-n="-1">−</button><input data-in="${d}" inputmode="numeric" value="${count[d] || ''}" placeholder="0"><button data-d="${d}" data-n="1">+</button>
      <span class="ds" id="ds${d}"></span></div>`).join('')}</div>
    <div class="bigline"><span>Total contado</span><b id="ctot">0,00 €</b></div>
    <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Usar este total</button></div>`, { wide: true, onBackdrop: () => {} });
  const paint = () => {
    let t = 0;
    for (const d of DENOMS) { const n = count[d] || 0; t += n * d; $(`#ds${d}`, m).textContent = n ? eur(n * d) : ''; $(`[data-in="${d}"]`, m).value = n || ''; }
    $('#ctot', m).textContent = eur(t);
    return t;
  };
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]');
    if (b) { const d = Number(b.dataset.d); count[d] = Math.max(0, (count[d] || 0) + Number(b.dataset.n)); paint(); return; }
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'no') { closeModal(); return; }
    const total = paint();
    closeModal();
    const clean = Object.fromEntries(Object.entries(count).filter(([, n]) => n > 0));
    const ui = S.cashUI; if (!ui) return;
    ui.vals.c = total; ui.nf.set('c', inputEur(total)); S.cashCount = clean; ui.paint();
  });
  m.addEventListener('input', (e) => {
    const i = e.target.closest('[data-in]'); if (!i) return;
    const n = parseInt(i.value.replace(/\D/g, ''), 10);
    count[i.dataset.in] = Number.isFinite(n) ? Math.min(n, 9999) : 0;
    let t = 0; for (const d of DENOMS) t += (count[d] || 0) * d;
    $(`#ds${i.dataset.in}`, m).textContent = count[i.dataset.in] ? eur(count[i.dataset.in] * Number(i.dataset.in)) : '';
    $('#ctot', m).textContent = eur(t);
  });
  paint();
}

async function closeCash() {
  const ui = S.cashUI; if (!ui) return;
  if (ui.vals.c == null) { toast('Escribe cuánto dinero hay ahora en el cajón (o cuéntalo)', 'err'); ui.nf.focus('c'); return; }
  if (!(await confirmBox('Hacer cierre', 'Se cierra la caja con las ventas de hoy y se imprime el resumen. ¿Seguro?', 'Sí, cerrar'))) return;
  const closure = await safe(() => tpvApi.store('doClosure', {
    opening_float_cents: ui.vals.f, counted_cash_cents: ui.vals.c, cash_count: S.cashCount,
  }));
  if (!closure) return;
  toast(`Cierre nº ${closure.number} hecho`, 'ok');
  try { await tpvApi.printClosure(closure.id); } catch (e) { toast(`Cierre guardado, pero no se pudo imprimir: ${e.message}`, 'err'); }
  tpvApi.backupNow().catch(() => {});
  viewCash();
}

// ───────────────────────── CLIENTES ─────────────────────────
async function viewCustomers() {
  $('#view').innerHTML = `<h1>Clientes</h1><p class="muted">Sólo hacen falta para hacer facturas.</p><div class="row card"><input id="q" class="grow" placeholder="Buscar por nombre, NIF o teléfono…"><button class="btn gold" data-act="new-customer">+ Nuevo cliente</button></div><div class="card" id="cbody"></div>`;
  const paint = async () => {
    const list = await safe(() => tpvApi.store('listCustomers', $('#q').value)) || [];
    $('#cbody').innerHTML = `<table class="t"><thead><tr><th>Nombre</th><th>NIF/CIF</th><th>Teléfono</th><th>Población</th><th></th></tr></thead><tbody>
      ${list.map((c) => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.nif) || '<span class="tag err">falta</span>'}</td><td>${esc(c.phone)}</td><td>${esc(c.city)}</td>
        <td class="right nowrap"><button class="btn sm" data-act="edit-customer" data-id="${c.id}">Editar</button> <button class="btn sm danger" data-act="del-customer" data-id="${c.id}">Borrar</button></td></tr>`).join('')
        || '<tr><td colspan="5" class="empty">Sin clientes todavía</td></tr>'}</tbody></table>`;
  };
  $('#q').oninput = paint; await paint();
  S.repaint = paint;
}

// ───────────────────────── PRODUCTOS ─────────────────────────
async function viewProducts() {
  const cats = S.cats; const prods = S.prods;
  $('#view').innerHTML = `<h1>Productos</h1>
    <div class="row card"><span class="grow muted">Precios con IVA incluido. <b>A peso</b>: se pone el precio del <b>kilo</b> y al vender se teclean los gramos. <b>Por unidad</b>: precio de cada una.</span>
      <button class="btn" data-act="new-cat">+ Categoría</button><button class="btn gold" data-act="new-prod">+ Producto</button></div>
    ${cats.map((c) => `<div class="card"><div class="row"><h2 class="grow">${esc(c.icon)} ${esc(c.name)}</h2>
        <button class="btn sm" data-act="edit-cat" data-id="${c.id}">Renombrar</button><button class="btn sm danger" data-act="del-cat" data-id="${c.id}">Borrar</button></div>
      <table class="t"><tbody>${prods.filter((p) => p.category_id === c.id).map((p) => `<tr data-act="edit-prod" data-id="${p.id}" class="tap"><td><b>${esc(p.name)}</b></td>
        <td>${p.mode === 'peso' ? '<span class="tag gold">⚖ a peso</span>' : '<span class="tag">por unidad</span>'}</td>
        <td class="right"><b>${eur(p.price_cents)}</b> ${p.mode === 'peso' ? '/kg' : '/ud'}</td><td class="muted">IVA ${p.vat_rate}%</td>
        <td class="right nowrap"><button class="btn sm" data-act="edit-prod" data-id="${p.id}">Editar</button> <button class="btn sm danger" data-act="del-prod" data-id="${p.id}">Retirar</button></td></tr>`).join('')
        || '<tr><td class="muted">Sin productos</td></tr>'}</tbody></table></div>`).join('')}`;
}

function productForm(p = {}) {
  return new Promise((resolve) => {
    let mode = p.mode || 'peso';
    const m = openModal(`<h2>${p.id ? 'Editar producto' : 'Nuevo producto'}</h2>
      <div class="form-grid">
        <label class="f full">Nombre *<input id="p_name" value="${esc(p.name)}"></label>
        <div class="f full">Cómo se vende<div class="seg"><button type="button" data-mode="peso">⚖ A peso (precio por kilo)</button><button type="button" data-mode="unidad">Por unidad</button></div></div>
        <label class="f">Categoría<select id="p_cat">${S.cats.map((c) => `<option value="${c.id}" ${c.id === (p.category_id || S.activeCat) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="f"><span id="p_lbl"></span><input id="p_price" inputmode="decimal" value="${p.id ? inputEur(p.price_cents) : ''}" placeholder="0,00"></label>
        <label class="f">IVA<select id="p_vat">${[10, 4, 21, 0].map((v) => `<option value="${v}" ${v === (p.vat_rate ?? 10) ? 'selected' : ''}>${v} %</option>`).join('')}</select></label>
      </div>
      <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Guardar</button></div>`, { wide: true, onBackdrop: () => {} });
    const paintMode = () => {
      m.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      $('#p_lbl', m).textContent = mode === 'peso' ? 'Precio del KILO con IVA (€)' : 'Precio de cada unidad con IVA (€)';
    };
    paintMode();
    m.addEventListener('click', async (e) => {
      const md = e.target.closest('[data-mode]'); if (md) { mode = md.dataset.mode; paintMode(); return; }
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'no') { closeModal(); resolve(null); return; }
      const price = parseEur($('#p_price', m).value);
      if (price == null) { toast('Precio no válido', 'err'); return; }
      const saved = await safe(() => tpvApi.store('saveProduct', {
        id: p.id, sort: p.sort, name: $('#p_name', m).value, category_id: Number($('#p_cat', m).value), mode,
        price_cents: price, vat_rate: Number($('#p_vat', m).value),
      }));
      if (saved) { closeModal(); resolve(saved); }
    });
  });
}

function categoryForm(c = {}) {
  return new Promise((resolve) => {
    const m = openModal(`<h2>${c.id ? 'Renombrar categoría' : 'Nueva categoría'}</h2>
      <div class="form-grid"><label class="f">Icono (emoji)<input id="k_icon" value="${esc(c.icon)}" maxlength="4"></label>
      <label class="f">Nombre *<input id="k_name" value="${esc(c.name)}"></label></div>
      <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl gold" data-x="ok">Guardar</button></div>`);
    m.addEventListener('click', async (e) => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'no') { closeModal(); resolve(null); return; }
      const saved = await safe(() => tpvApi.store('saveCategory', { id: c.id, sort: c.sort, active: 1, name: $('#k_name', m).value, icon: $('#k_icon', m).value }));
      if (saved) { closeModal(); resolve(saved); }
    });
  });
}

// ───────────────────────── AJUSTES ─────────────────────────
async function viewSettings() {
  const st = S.settings;
  const [printers, info] = await Promise.all([safe(() => tpvApi.printers()).then((r) => r || []), safe(() => tpvApi.appInfo())]);
  const opt = (sel) => `<option value="">Impresora predeterminada de Windows</option>${printers.map((p) => `<option ${p.name === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}`;
  const field = (k, label, extra = '') => `<label class="f ${extra}">${label}<input data-s="${k}" value="${esc(st[k])}"></label>`;
  const sel = (k, label, options) => `<label class="f">${label}<select data-s="${k}">${options.map(([v, t]) => `<option value="${v}" ${String(st[k]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  $('#view').innerHTML = `<h1>Ajustes</h1>
  <div class="card"><h2>Datos de la tienda (salen en tickets y facturas)</h2><div class="form-grid">
    ${field('commercial_name', 'Nombre de la tienda')}${field('business_name', 'Razón social / titular')}${field('nif', 'CIF / NIF')}${field('phone', 'Teléfono')}
    ${field('address', 'Dirección', 'full')}${field('zip', 'C. postal')}${field('city', 'Población')}${field('email', 'Email', 'full')}
    <label class="f full">Pie del ticket<textarea data-s="ticket_footer" rows="2">${esc(st.ticket_footer)}</textarea></label></div></div>
  <div class="card"><h2>Tickets e impresora</h2><div class="form-grid">
    <label class="f">Impresora de tickets<select data-s="ticket_printer">${opt(st.ticket_printer)}</select></label>
    ${sel('ticket_width_mm', 'Ancho del rollo', [['80', '80 mm'], ['58', '58 mm']])}
    ${sel('ticket_mode', 'Al cobrar', [['preguntar', 'Preguntar si quiere ticket'], ['siempre', 'Imprimir siempre'], ['nunca', 'No imprimir (sólo si lo pido)']])}
    <label class="f">Dinero que se deja para empezar (€)<input id="s_float" inputmode="decimal" value="${inputEur(Number(st.default_float_cents || 0))}"></label>
  </div><div class="row"><button class="btn" data-act="test-print">🖨 Probar impresora</button><span class="muted">Las facturas se guardan en PDF en Documentos\\TiendaCasera\\Facturas</span></div></div>
  <div class="card"><h2>Cajón portamonedas</h2><div class="form-grid">
    ${sel('drawer_mode', 'Abrir el cajón al cobrar', [['efectivo', 'Sólo si pagan en efectivo'], ['siempre', 'Siempre (también con tarjeta)'], ['nunca', 'Nunca (sólo con el botón)']])}
    ${sel('drawer_pin', 'Conector del cajón', [['2', 'Normal (pin 2)'], ['5', 'Segundo conector (pin 5)']])}
  </div><div class="row"><button class="btn" data-act="test-drawer">💰 Probar cajón</button><span class="muted">El cajón va enchufado a la impresora de tickets (clavija «DK»). Si no se abre, prueba el otro conector.</span></div></div>
  <div class="card"><h2>Ordenador</h2><div class="form-grid">
    ${sel('fullscreen_start', 'Al abrir el programa', [['1', 'Pantalla completa'], ['0', 'Ventana normal']])}
    ${sel('open_at_login', 'Abrir al encender el ordenador', [['1', 'Sí'], ['0', 'No']])}
    ${sel('auto_update', 'Actualizaciones automáticas', [['1', 'Sí (se instalan al cerrar)'], ['0', 'No']])}
  </div></div>
  <div class="card"><h2>Copias de seguridad</h2>
    <p class="muted">Se hace una copia al abrir, cada 20 minutos si hay ventas nuevas, al hacer el cierre y al salir.<br>
    Última: <b>${esc(info && info.lastBackup) || '—'}</b></p>
    <div class="row"><span class="grow">Segunda copia en: <b>${esc(st.backup_mirror_dir) || 'sin configurar (recomendado: pendrive u OneDrive)'}</b></span>
      <button class="btn" data-act="pick-mirror">Elegir carpeta</button>${st.backup_mirror_dir ? '<button class="btn" data-act="clear-mirror">Quitar</button>' : ''}</div>
    <div class="row"><button class="btn" data-act="backup">Hacer copia ahora</button><button class="btn" data-act="open-backups">Abrir carpeta</button><button class="btn danger" data-act="restore">Recuperar una copia…</button></div></div>
  <div class="card"><h2>Mantenimiento</h2>
    <div class="row"><button class="btn" data-act="check-db">Comprobar datos</button><button class="btn" data-act="open-logs">Abrir registro de errores</button>
    <span class="muted">Versión ${esc(info && info.version)} · F5 recarga la pantalla sin perder el ticket</span></div></div>
  <div class="row"><button class="btn gold xl" data-act="save-settings">Guardar ajustes</button></div>`;
}

async function saveSettings(quiet = false) {
  const vals = {};
  document.querySelectorAll('[data-s]').forEach((el) => { vals[el.dataset.s] = el.value; });
  const fl = parseEur($('#s_float') && $('#s_float').value);
  vals.default_float_cents = String(fl ?? 0);
  const saved = await safe(() => tpvApi.store('saveSettings', vals));
  if (!saved) return;
  S.settings = saved;
  await safe(() => tpvApi.setLoginItem(saved.open_at_login === '1'));
  $('#brandname').textContent = saved.commercial_name || '';
  if (!quiet) toast('Ajustes guardados', 'ok');
}

// ───────────────────────── Acciones ─────────────────────────
const A = {
  'fullscreen': () => safe(() => tpvApi.toggleFullscreen()),
  'quit': async () => { if (await confirmBox('Salir', '¿Cerrar el programa? Se hará una copia de seguridad.', 'Salir')) tpvApi.quit(); },
  'clear': async () => { if (S.cart.length && await confirmBox('Vaciar ticket', '¿Borrar todo el ticket?', 'Vaciar', true)) setCart([]); },
  'free-line': () => freeLineModal(),
  'pay-cash': () => payCash(),
  'pay-card': () => payCard(),

  'see': (el) => seeSale(Number(el.dataset.id)),
  'reprint': (el) => safe(async () => { await tpvApi.printTicket(Number(el.dataset.id)); toast('Ticket impreso', 'ok'); }),
  'pdf': (el) => safe(() => tpvApi.invoicePdf(Number(el.dataset.id))),
  'invoice': async (el) => { if (await invoiceFlow(Number(el.dataset.id))) viewSales(); },
  'void': (el) => {
    const m = openModal(`<h2>Anular ticket</h2><label class="f">Motivo *<input id="why" placeholder="Ej.: me equivoqué al pesar"></label>
      <div class="actions"><button class="btn xl" data-x="no">Cancelar</button><button class="btn xl danger-fill" data-x="ok">Anular ticket</button></div>`);
    m.addEventListener('click', async (e) => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'no') { closeModal(); return; }
      const r = await safe(() => tpvApi.store('voidSale', Number(el.dataset.id), $('#why', m).value));
      if (r) { closeModal(); toast('Ticket anulado', 'ok'); viewSales(); }
    });
  },

  'cash-count': () => cashCountModal(),
  'close-cash': () => closeCash(),
  'print-closure': (el) => safe(async () => { await tpvApi.printClosure(Number(el.dataset.id)); toast('Impreso', 'ok'); }),

  'new-customer': async () => { if (await customerForm()) S.repaint(); },
  'edit-customer': async (el) => { const c = await safe(() => tpvApi.store('getCustomer', Number(el.dataset.id))); if (c && await customerForm(c)) S.repaint(); },
  'del-customer': async (el) => {
    if (await confirmBox('Borrar cliente', 'Las facturas ya hechas conservan sus datos. ¿Borrar este cliente?', 'Borrar', true)) {
      await safe(() => tpvApi.store('deleteCustomer', Number(el.dataset.id))); S.repaint();
    }
  },

  'new-cat': async () => { if (await categoryForm()) go('products'); },
  'edit-cat': async (el) => { const c = S.cats.find((x) => x.id === Number(el.dataset.id)); if (c && await categoryForm(c)) go('products'); },
  'del-cat': async (el) => {
    if (await confirmBox('Borrar categoría', 'Sólo se puede borrar si no tiene productos.', 'Borrar', true)) {
      if (await safe(() => tpvApi.store('deleteCategory', Number(el.dataset.id)))) go('products');
    }
  },
  'new-prod': async () => { if (await productForm()) go('products'); },
  'edit-prod': async (el) => { const p = S.prods.find((x) => x.id === Number(el.dataset.id)); if (p && await productForm(p)) go('products'); },
  'del-prod': async (el) => {
    if (await confirmBox('Retirar producto', 'Dejará de salir en Vender. Las ventas antiguas no cambian.', 'Retirar', true)) {
      await safe(() => tpvApi.store('deleteProduct', Number(el.dataset.id))); go('products');
    }
  },

  'save-settings': () => saveSettings(),
  'test-print': () => safe(async () => { await saveSettings(true); await tpvApi.printTest(); toast('Prueba enviada a la impresora', 'ok'); }),
  'test-drawer': () => safe(async () => { await saveSettings(true); await tpvApi.openDrawer(); toast('Orden enviada: el cajón debería abrirse', 'ok'); }),
  'open-drawer': () => safe(async () => { await tpvApi.openDrawer(); toast('Cajón abierto', 'ok'); }),
  'backup': () => safe(async () => { await tpvApi.backupNow(); toast('Copia de seguridad hecha', 'ok'); viewSettings(); }),
  'open-backups': () => safe(() => tpvApi.openBackupFolder()),
  'open-logs': () => safe(() => tpvApi.openLogFolder()),
  'pick-mirror': () => safe(async () => {
    const dir = await tpvApi.pickMirrorFolder(); if (!dir) return;
    S.settings = await tpvApi.store('saveSettings', { backup_mirror_dir: dir });
    await tpvApi.backupNow(); toast('Segunda copia configurada y hecha', 'ok'); viewSettings();
  }),
  'clear-mirror': () => safe(async () => { S.settings = await tpvApi.store('saveSettings', { backup_mirror_dir: '' }); viewSettings(); }),
  'restore': async () => {
    if (!(await confirmBox('Recuperar una copia', 'Se sustituirán los datos actuales por los de la copia que elijas (antes se guarda una copia de lo actual). El programa se reiniciará.', 'Elegir copia', true))) return;
    await safe(() => tpvApi.restoreBackup());
  },
  'check-db': () => safe(async () => {
    const r = await tpvApi.checkDb();
    if (r.ok && r.invoices.ok) toast(`✔ Datos correctos (${r.invoices.count} facturas)`, 'ok');
    else toast(`⚠ Problema: ${r.ok ? `facturas alteradas en ${r.invoices.broken_at}` : r.detail}. Avisa al técnico.`, 'err');
  }),
};

document.body.addEventListener('click', (e) => {
  if (e.target.closest('#modal-root')) return; // los modales gestionan sus propios botones
  const el = e.target.closest('[data-act]');
  if (el && A[el.dataset.act]) { e.stopPropagation(); A[el.dataset.act](el); }
});
$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-nav]'); if (!b) return;
  document.onkeydown = null; go(b.dataset.nav);
});
tpvApi.onUpdateReady((v) => toast(`Hay una versión nueva (${v}). Se instalará sola al cerrar el programa.`, 'ok'));

function tick() {
  $('#clock').textContent = new Date().toLocaleString('es-ES', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
setInterval(tick, 20000); tick();

(async () => {
  await safe(loadCatalog);
  await restoreDraft();
  go('tpv');
})();
