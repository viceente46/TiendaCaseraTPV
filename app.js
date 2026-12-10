var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
{
    var $_1 = function (id) { return document.getElementById(id); };
    var esc_1 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
    var eur_1 = function (c) { return (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
    var kg_1 = function (g) { return (g / 1000).toLocaleString('es-ES', { minimumFractionDigits: 3 }) + ' kg'; };
    var cents_1 = function (v) { var s = String(v == null ? '' : v).trim(); if (s.includes(','))
        s = s.replace(/\./g, '').replace(',', '.'); return Math.round((parseFloat(s) || 0) * 100); };
    var cin_1 = function (c) { return c ? (c / 100).toFixed(2).replace('.', ',') : ''; };
    var hm_1 = function (d) { return new Date(d).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); };
    var dt_1 = function (d) { return new Date(d).toLocaleDateString('es-ES'); };
    var lineTxt_1 = function (l) { return l.g ? "".concat(kg_1(l.g), " \u00D7 ").concat(eur_1(l.price), "/kg") : "".concat(l.q, " \u00D7 ").concat(eur_1(l.price)); };
    var amtOf_1 = function (l) { return l.g ? Math.round(l.price * l.g / 1000) : l.q * l.price; };
    var toastT_1;
    function toast(t, err) { var el = $_1('toast'); el.textContent = t; el.className = 'toast on' + (err ? ' err' : ''); clearTimeout(toastT_1); toastT_1 = setTimeout(function () { return el.className = 'toast'; }, err ? 5000 : 2500); }
    /* Productos de la carta de precios (Alimentación Viceman S.L.). check:1 = dudoso, revisar en Productos. */
    var SEED_1 = [
        ['Guisos y comidas', 'Espinacas', 1400, 'kg'], ['Guisos y comidas', 'Menestra con pollo', 1100, 'kg'], ['Guisos y comidas', 'Pisto', 1200, 'kg'], ['Guisos y comidas', 'Macarrones con carne', 1100, 'kg'],
        ['Guisos y comidas', 'Garbanzos con menudo', 1400, 'kg'], ['Guisos y comidas', 'Arroz marisco', 1590, 'kg'], ['Guisos y comidas', 'Arroz con carne', 1450, 'kg'], ['Guisos y comidas', 'Guiso del día', 1200, 'kg'],
        ['Guisos y comidas', 'Sangre encebollada', 900, 'kg'], ['Guisos y comidas', 'Champiñón', 1300, 'kg'], ['Guisos y comidas', 'Lasaña (porción)', 520, 'ud'], ['Guisos y comidas', 'Musaca', 1500, 'kg'],
        ['Guisos y comidas', 'Guisantes', 1400, 'kg'], ['Guisos y comidas', 'Alcauciles', 1500, 'kg'], ['Guisos y comidas', 'Patatas guarnición', 1200, 'kg'], ['Guisos y comidas', 'Calabacín con gambas', 1200, 'kg'],
        ['Guisos y comidas', 'Arroz guarnición', 1300, 'kg'], ['Guisos y comidas', 'Migas', 2000, 'kg'], ['Guisos y comidas', 'Cabrillas', 1100, 'kg'],
        ['Aliños', 'Huevas aliñadas (unidad)', 1500, 'ud'], ['Aliños', 'Pulpo aliñado', 1400, 'kg'], ['Aliños', 'Salpicón especial', 1500, 'kg'], ['Aliños', 'Salpicón de marisco', 1200, 'kg'],
        ['Aliños', 'Ensalada de pasta', 1200, 'kg'], ['Aliños', 'Pimientos asados (tarrina 300 g)', 490, 'ud'], ['Aliños', 'Papas aliñadas', 1100, 'kg'], ['Aliños', 'Ensaladilla', 1200, 'kg'],
        ['Aliños', 'Ensaladilla de pulpo', 1200, 'kg'], ['Aliños', 'Cóctel de marisco', 500, 'ud', 10, 1], ['Aliños', 'Salmorejo (tarrina 300 g)', 350, 'ud'], ['Aliños', 'Gazpacho (litro)', 500, 'ud'],
        ['Aliños', 'Huevos rellenos (unidad)', 135, 'ud'], ['Aliños', 'Papas alioli (tarrina 300 g)', 550, 'ud'], ['Aliños', 'Remolacha', 1000, 'kg'], ['Aliños', 'Zanahoria aliñá', 1000, 'kg'],
        ['Aliños', 'Pastel vegetal', 1800, 'kg'], ['Aliños', 'Pastel de berenjenas', 1600, 'kg'], ['Aliños', 'Coliflores aliñadas', 1100, 'kg'],
        ['Tortillas y otros', 'Tortilla pequeña', 600, 'ud'], ['Tortillas y otros', 'Tortilla mediana', 750, 'ud'], ['Tortillas y otros', 'Tortilla grande', 950, 'ud'], ['Tortillas y otros', 'Ingrediente extra', 100, 'ud'],
        ['Tortillas y otros', 'Pepito', 400, 'ud'], ['Tortillas y otros', 'Pepito de verdura', 350, 'ud'], ['Tortillas y otros', 'Croquetas', 1300, 'kg', 10, 1], ['Tortillas y otros', 'Filetes empanados', 1100, 'kg', 10, 1],
        ['Tortillas y otros', 'Mini hamburguesas', 350, 'ud'], ['Tortillas y otros', 'Mini serranitos', 350, 'ud'],
        ['Carnes y platos', 'Carrillada', 2200, 'kg'], ['Carnes y platos', 'Carne con tomate', 1400, 'kg'], ['Carnes y platos', 'Solomillo al whisky', 2200, 'kg'], ['Carnes y platos', 'Carne mechá', 1800, 'kg'],
        ['Carnes y platos', 'Pollo al ajillo', 1600, 'kg'], ['Carnes y platos', 'Pollos asados', 1250, 'ud', 10, 1], ['Carnes y platos', 'Pollo con patatas', 1350, 'kg'], ['Carnes y platos', 'Salchichas al vino', 1300, 'kg'],
        ['Carnes y platos', 'Pollo a la mostaza', 1700, 'kg'], ['Carnes y platos', 'Solomillo roquefort', 2200, 'kg'], ['Carnes y platos', 'Higadito de pollo', 1100, 'kg'], ['Carnes y platos', 'Solomillo al Pedro Ximénez', 2200, 'kg'],
        ['Carnes y platos', 'Medio pollo', 700, 'ud', 10, 1], ['Carnes y platos', 'Muslo de pollo', 1250, 'kg'], ['Carnes y platos', 'Albóndigas de carne', 1550, 'kg'], ['Carnes y platos', 'Pechuga empanada', 1500, 'kg'],
        ['Carnes y platos', 'Pollo carbonara', 1550, 'kg'], ['Carnes y platos', 'Cordero', 7000, 'ud', 10, 1], ['Carnes y platos', 'Lechón', 11000, 'ud', 10, 1], ['Carnes y platos', 'Roti de pavo', 2500, 'kg']
    ];
    var CATS_1 = ['Guisos y comidas', 'Aliños', 'Tortillas y otros', 'Carnes y platos'];
    function fresh() {
        return { v: 2, cats: __spreadArray([], __read(CATS_1), false), products: SEED_1.map(function (r, i) { return ({ id: i + 1, cat: r[0], name: r[1], price: r[2], unit: r[3], vat: r[4] || 10, on: true, check: !!r[5] }); }),
            customers: [], sales: [], parked: [], closures: [], ids: { p: SEED_1.length, c: 0 }, cnt: { ticket: 0, closure: 0, inv: {} }, fondo: 5000, lastBackup: null,
            set: { name: 'Alimentación Viceman', owner: '', nif: '', address: '', phone: '', footer: '¡Gracias por su visita!',
                printMode: 'rawbt', width: '48', chars: 'cp858', ticket: 'preguntar', drawer: 'efectivo', pin: '2' } };
    }
    var KEY_1 = 'viceman-tpv-v1';
    /* Los datos se guardan en IndexedDB (sin el límite de ~5 MB de localStorage). */
    var S_1 = fresh();
    var DB_1 = { db: null, open: function () { return new Promise(function (res) { try {
            var r_1 = indexedDB.open('viceman-tpv', 1);
            r_1.onupgradeneeded = function () { return r_1.result.createObjectStore('kv'); };
            r_1.onsuccess = function () { DB_1.db = r_1.result; res(true); };
            r_1.onerror = function () { return res(false); };
        }
        catch (e) {
            res(false);
        } }); }, get: function (k) { return new Promise(function (res) { try {
            var q_1 = DB_1.db.transaction('kv').objectStore('kv').get(k);
            q_1.onsuccess = function () { return res(q_1.result || null); };
            q_1.onerror = function () { return res(null); };
        }
        catch (e) {
            res(null);
        } }); }, put: function (k, v) { return new Promise(function (res, rej) { try {
            var t_1 = DB_1.db.transaction('kv', 'readwrite');
            t_1.objectStore('kv').put(v, k);
            t_1.oncomplete = function () { return res(true); };
            t_1.onerror = function () { return rej(t_1.error); };
            t_1.onabort = function () { return rej(t_1.error); };
        }
        catch (e) {
            rej(e);
        } }); } };
    function save() {
        if (DB_1.db) {
            DB_1.put('state', S_1).catch(function (e) { return toast('No se pudo guardar en la tablet: ' + ((e && e.message) || e), true); });
            return;
        }
        try {
            localStorage.setItem(KEY_1, JSON.stringify(S_1));
        }
        catch (e) {
            toast('No se pudo guardar en la tablet: ' + e.message, true);
        }
    }
    function loadState() {
        return __awaiter(this, void 0, void 0, function () {
            var ok, d, fromLS, _a, e_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, DB_1.open()];
                    case 1:
                        ok = _b.sent();
                        if (!ok) return [3 /*break*/, 3];
                        return [4 /*yield*/, DB_1.get('state')];
                    case 2:
                        _a = _b.sent();
                        return [3 /*break*/, 4];
                    case 3:
                        _a = null;
                        _b.label = 4;
                    case 4:
                        d = _a, fromLS = false;
                        if (!d) {
                            try {
                                d = JSON.parse(localStorage.getItem(KEY_1) || 'null');
                                fromLS = !!d;
                            }
                            catch (e) {
                                d = null;
                            }
                        }
                        if (!d || d.v !== 2)
                            d = fresh();
                        d.set = Object.assign(fresh().set, d.set);
                        S_1 = d;
                        if (!ok) return [3 /*break*/, 9];
                        _b.label = 5;
                    case 5:
                        _b.trys.push([5, 7, , 8]);
                        return [4 /*yield*/, DB_1.put('state', S_1)];
                    case 6:
                        _b.sent();
                        if (fromLS)
                            localStorage.removeItem(KEY_1);
                        return [3 /*break*/, 8];
                    case 7:
                        e_1 = _b.sent();
                        toast('No se pudo guardar en la tablet', true);
                        return [3 /*break*/, 8];
                    case 8: return [3 /*break*/, 10];
                    case 9:
                        save();
                        _b.label = 10;
                    case 10:
                        try {
                            navigator.storage && navigator.storage.persist && navigator.storage.persist();
                        }
                        catch (e) { }
                        return [2 /*return*/];
                }
            });
        });
    }
    var view_1 = 'vender', cat_1 = S_1.cats[0], q_2 = '', lines_1 = [];
    var TABS_1 = [['vender', 'Vender'], ['ventas', 'Ventas'], ['caja', 'Caja'], ['productos', 'Productos'], ['clientes', 'Clientes'], ['ajustes', 'Ajustes']];
    var total_1 = function () { return lines_1.reduce(function (s, l) { return s + l.amt; }, 0); };
    var vatBk_1 = function (ls) { var m = {}; ls.forEach(function (l) { var b = Math.round(l.amt / (1 + l.vat / 100)); m[l.vat] = m[l.vat] || { b: 0, v: 0 }; m[l.vat].b += b; m[l.vat].v += l.amt - b; }); return m; };
    var openSales_1 = function () { return S_1.sales.filter(function (s) { return s.closure === null; }); };
    function open(html) { $_1('sheet').innerHTML = html; $_1('scrim').classList.add('on'); }
    function close() { $_1('scrim').classList.remove('on'); }
    function msg(t, d) { open("<h2>".concat(esc_1(t), "</h2>").concat(d ? "<p class=\"sub\">".concat(d, "</p>") : '', "<div class=\"acts\" style=\"margin-top:8px\"><button class=\"cta\" data-close>Vale</button></div>")); }
    function confirmBox(t, d, yes, fn) { open("<h2>".concat(esc_1(t), "</h2><p class=\"sub\">").concat(d, "</p><div class=\"acts\" style=\"margin-top:8px\"><button class=\"ghost\" data-close>Cancelar</button><button class=\"cta\" data-yes>").concat(esc_1(yes), "</button></div>")); $_1('sheet').querySelector('[data-yes]').onclick = function () { close(); fn(); }; }
    /* ---------- Impresora y cajón ---------- */
    /* App Android propia: expone window.TPVNative para imprimir directo por serie, USB o red. */
    var NATIVE_1 = typeof window.TPVNative !== 'undefined' && window.TPVNative;
    function isRaw() { return S_1.set.printMode === 'rawbt' || (S_1.set.printMode === 'app' && NATIVE_1); }
    function sendRaw(bytes) {
        if (!isRaw())
            return false;
        if (S_1.set.printMode === 'app') {
            try {
                var r = String(NATIVE_1.print(ESCPOS.toBase64(bytes)));
                if (r === 'ok')
                    return true;
                toast('Impresora: ' + r, true);
                return false;
            }
            catch (e) {
                toast('No se pudo enviar a la impresora: ' + e.message, true);
                return false;
            }
        }
        try {
            location.href = ESCPOS.rawbtUrl(bytes);
            return true;
        }
        catch (e) {
            toast('No se pudo enviar a la impresora: ' + e.message, true);
            return false;
        }
    }
    function openDrawer(manual) {
        if (!isRaw()) {
            if (manual)
                msg('Cajón', 'Para abrir el cajón desde aquí, en Ajustes elige la impresora del terminal o «RawBT».');
            return;
        }
        var b = ESCPOS.Builder({ plain: S_1.set.chars === 'plain' }).init().drawer(S_1.set.pin);
        sendRaw(b.bytes);
    }
    function escposTicket(s, _a) {
        var _b = _a === void 0 ? {} : _a, kick = _b.kick;
        var st = S_1.set, W = +st.width || 48, b = ESCPOS.Builder({ width: W, plain: st.chars === 'plain' }).init();
        if (kick)
            b.drawer(st.pin);
        b.align('center').bold(true).size(true).line(st.name).size(false).bold(false);
        [st.owner, st.nif && 'NIF ' + st.nif, st.address, st.phone && 'Tel. ' + st.phone].filter(Boolean).forEach(function (x) { return b.line(x); });
        b.align('left').sep();
        if (s.invoice) {
            var iv = s.invoice;
            b.bold(true).lr('FACTURA', iv.num).bold(false).lr('Fecha', dt_1(iv.at)).line('Cliente: ' + iv.cust.name).line('NIF: ' + iv.cust.nif);
            var ad = [iv.cust.address, iv.cust.zip, iv.cust.city].filter(Boolean).join(', ');
            if (ad)
                b.line(ad);
            b.line('Ref. ticket nº ' + s.n);
        }
        else
            b.lr('Ticket nº ' + s.n, dt_1(s.at) + ' ' + hm_1(s.at));
        b.sep();
        s.lines.forEach(function (l) { b.lr(l.name, eur_1(l.amt)); b.line('  ' + lineTxt_1(l)); });
        b.sep();
        Object.entries(vatBk_1(s.lines)).forEach(function (_a) {
            var _b = __read(_a, 2), r = _b[0], v = _b[1];
            return b.lr("Base ".concat(r, "%  ").concat(eur_1(v.b)), "IVA ".concat(eur_1(v.v)));
        });
        b.bold(true).size(true).lr('TOTAL', eur_1(s.total), Math.floor(W / 2)).size(false).bold(false);
        b.lr(s.pm === 'efectivo' ? 'Efectivo' : 'Tarjeta', s.given ? eur_1(s.given) : '');
        if (s.given)
            b.lr('Cambio', eur_1(s.given - s.total));
        if (s.status === 'anulada')
            b.sep().bold(true).line('ANULADO: ' + s.void).bold(false);
        b.sep().align('center');
        String(st.footer || '').split('\n').forEach(function (x) { return b.line(x); });
        b.line('Ticket de prueba - sin validez fiscal').feed(4).cut();
        return b.bytes;
    }
    function escposClosure(c) {
        var st = S_1.set, W = +st.width || 48, b = ESCPOS.Builder({ width: W, plain: st.chars === 'plain' }).init();
        b.align('center').bold(true).line(st.name).line('CIERRE DE CAJA nº ' + c.n).bold(false).line(dt_1(c.at) + ' ' + hm_1(c.at)).align('left').sep();
        b.lr('Tickets', String(c.count) + (c.an ? " (+".concat(c.an, " anulados)") : '')).lr('Efectivo', eur_1(c.ef)).lr('Tarjeta', eur_1(c.tj)).bold(true).lr('TOTAL', eur_1(c.ef + c.tj)).bold(false).sep();
        b.lr('Fondo', eur_1(c.fondo)).lr('Esperado en cajón', eur_1(c.fondo + c.ef)).lr('Contado', eur_1(c.counted)).lr('Descuadre', eur_1(c.dif)).sep();
        Object.entries(c.bk).forEach(function (_a) {
            var _b = __read(_a, 2), r = _b[0], v = _b[1];
            return b.lr("Base ".concat(r, "%  ").concat(eur_1(v.b)), "IVA ".concat(eur_1(v.v)));
        });
        b.feed(4).cut();
        return b.bytes;
    }
    function browserPrint(html) {
        var f = $_1('printframe');
        var d = f.contentDocument;
        d.open();
        d.write("<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>@page{margin:2mm}body{font:12px/1.35 monospace;width:".concat(S_1.set.width === '32' ? '48mm' : '72mm', ";margin:0}.c{text-align:center}.r{display:flex;justify-content:space-between;gap:6px}hr{border:0;border-top:1px dashed #000}h3{margin:0;text-align:center}.T{font-size:16px;font-weight:bold}.sm{font-size:11px}img{display:none}</style></head><body>").concat(html, "</body></html>"));
        d.close();
        setTimeout(function () { try {
            f.contentWindow.focus();
            f.contentWindow.print();
        }
        catch (e) {
            toast('No se pudo imprimir: ' + e.message, true);
        } }, 100);
    }
    function printSale(s, opts) {
        if (opts === void 0) { opts = {}; }
        if (isRaw())
            return sendRaw(escposTicket(s, opts));
        if (S_1.set.printMode === 'navegador') {
            browserPrint(paper(s));
            return true;
        }
        return false;
    }
    /* ---------- Pantallas ---------- */
    function renderTabs() { $_1('tabs').innerHTML = TABS_1.map(function (_a) {
        var _b = __read(_a, 2), k = _b[0], t = _b[1];
        return "<button data-v=\"".concat(k, "\" aria-pressed=\"").concat(k === view_1, "\">").concat(t, "</button>");
    }).join(''); document.querySelectorAll('.view').forEach(function (v) { return v.classList.toggle('on', v.id === view_1); }); $_1('bar').style.display = view_1 === 'vender' ? '' : 'none'; }
    function renderCats() { if (!S_1.cats.includes(cat_1))
        cat_1 = S_1.cats[0]; $_1('cats').innerHTML = S_1.cats.map(function (c) { return "<button aria-pressed=\"".concat(!q_2 && c === cat_1, "\" data-c=\"").concat(esc_1(c), "\">").concat(esc_1(c), "</button>"); }).join(''); }
    function renderGrid() {
        var term = q_2.trim().toLowerCase();
        var ps = S_1.products.filter(function (p) { return p.on && (term ? p.name.toLowerCase().includes(term) : p.cat === cat_1); });
        $_1('grid').innerHTML = ps.length ? ps.map(function (p) { return "<button class=\"p\" data-p=\"".concat(p.id, "\"><b>").concat(esc_1(p.name), "</b><span class=\"num\">").concat(eur_1(p.price), " ").concat(p.unit === 'kg' ? '<em>/kg</em>' : '/ud', "</span></button>"); }).join('') : "<p class=\"empty\" style=\"grid-column:1/-1\">".concat(term ? 'Ningún producto con ese nombre' : 'Esta categoría no tiene productos. Añádelos en Productos.', "</p>");
    }
    function ticketList() {
        if (!lines_1.length)
            return '<p class="empty">Toca un producto para empezar</p>';
        return lines_1.map(function (l, i) { return "<div class=\"ln\"><div><b>".concat(esc_1(l.name), "</b><small class=\"num\">").concat(lineTxt_1(l), "</small></div>").concat(l.g ? "<span class=\"num\">".concat(eur_1(l.amt), "</span>") : "<div class=\"qty\"><button data-dec=\"".concat(i, "\" aria-label=\"Menos\">\u2212</button><span class=\"num\" style=\"min-width:70px;text-align:right\">").concat(eur_1(l.amt), "</span><button data-inc=\"").concat(i, "\" aria-label=\"M\u00E1s\">+</button></div>"), "<button class=\"x\" data-del=\"").concat(i, "\" aria-label=\"Quitar ").concat(esc_1(l.name), "\">\u00D7</button></div>"); }).join('');
    }
    function parkLinks() { return "<span>".concat(lines_1.length ? '<button class="lk" data-park>En espera</button>' : '').concat(S_1.parked.length ? "<button class=\"lk\" data-parked>Recuperar (".concat(S_1.parked.length, ")</button>") : '', "</span>"); }
    function renderTicket() {
        var t = total_1(), n = lines_1.length, pk = S_1.parked.length;
        $_1('side').innerHTML = "<div class=\"hd\"><h2>Ticket</h2>".concat(parkLinks(), "</div><div class=\"lines\">").concat(ticketList(), "</div><div class=\"tot\"><div class=\"row\"><span>").concat(n, " l\u00EDnea").concat(n === 1 ? '' : 's', "</span><span class=\"big num\">").concat(eur_1(t), "</span></div><button class=\"cta\" data-cobrar ").concat(n ? '' : 'disabled', ">Cobrar</button></div>");
        $_1('bar').innerHTML = "<button class=\"tk\" data-verticket><small>".concat(n ? n + ' línea' + (n === 1 ? '' : 's') + ' · ver ticket' : pk ? pk + ' en espera · ver' : 'Ticket vacío', "</small><strong class=\"num\">").concat(eur_1(t), "</strong></button><button class=\"cta\" data-cobrar ").concat(n ? '' : 'disabled', ">Cobrar</button>");
    }
    function ticketSheet() { open("<div class=\"hd\"><h2>Ticket</h2>".concat(parkLinks(), "</div><div class=\"lines\">").concat(ticketList(), "</div><div class=\"acts\" style=\"margin-top:12px\"><button class=\"ghost\" data-close>Seguir</button><button class=\"cta\" data-cobrar ").concat(lines_1.length ? '' : 'disabled', ">Cobrar ").concat(eur_1(total_1()), "</button></div>")); }
    var refreshTicket_1 = function () { renderTicket(); if ($_1('scrim').classList.contains('on') && $_1('sheet').querySelector('.lines'))
        ticketSheet(); };
    /* Venta por peso: gramos de la báscula o «dame X € de…» */
    var wp_1 = null, ws_1 = '', wmode_1 = 'g';
    function drawW() {
        var g, amt;
        if (wmode_1 === 'g') {
            g = +ws_1 || 0;
            amt = Math.round(wp_1.price * g / 1000);
        }
        else {
            var c = cents_1(ws_1);
            g = c ? Math.round(c * 1000 / wp_1.price) : 0;
            amt = c ? Math.round(wp_1.price * g / 1000) : 0;
        }
        var shown = wmode_1 === 'g' ? "".concat(g ? g.toLocaleString('es-ES') : '0', " g") : (ws_1 ? ws_1 + ' €' : '0 €');
        open("<h2>".concat(esc_1(wp_1.name), "</h2><p class=\"sub num\">").concat(eur_1(wp_1.price), "/kg</p>\n  <div class=\"seg\"><button data-wm=\"g\" aria-pressed=\"").concat(wmode_1 === 'g', "\">Gramos de la b\u00E1scula</button><button data-wm=\"e\" aria-pressed=\"").concat(wmode_1 === 'e', "\">Dame \u2026 \u20AC</button></div>\n  <div class=\"disp\"><span class=\"g num\">").concat(shown, "</span><span class=\"e num\">").concat(wmode_1 === 'g' ? eur_1(amt) : (g ? g.toLocaleString('es-ES') + ' g' : '—'), "</span></div>\n  <div class=\"quick\">").concat(wmode_1 === 'g' ? [250, 500, 750, 1000].map(function (x) { return "<button data-qw=\"".concat(x, "\">").concat(x === 1000 ? '1 kg' : x + ' g', "</button>"); }).join('') : [3, 5, 10, 20].map(function (x) { return "<button data-qw=\"".concat(x, "\">").concat(x, " \u20AC</button>"); }).join(''), "</div>\n  <div class=\"pad\">").concat(['1', '2', '3', '4', '5', '6', '7', '8', '9', wmode_1 === 'g' ? 'C' : ',', '0', '⌫'].map(function (k) { return "<button data-k=\"".concat(k, "\" aria-label=\"").concat(k === '⌫' ? 'Borrar' : k === 'C' ? 'Limpiar' : k, "\">").concat(k, "</button>"); }).join(''), "</div>\n  <div class=\"acts\"><button class=\"ghost\" data-close>Cancelar</button><button class=\"cta\" data-addw data-g=\"").concat(g, "\" ").concat(g ? '' : 'disabled', ">A\u00F1adir ").concat(eur_1(amt), "</button></div>"));
    }
    function addUnit(p) { var l = lines_1.find(function (x) { return x.pid === p.id && !x.g; }); if (l) {
        l.q++;
        l.amt = amtOf_1(l);
    }
    else
        lines_1.push({ pid: p.id, name: p.name, price: p.price, vat: p.vat, q: 1, amt: p.price }); renderTicket(); }
    var pm_1 = 'efectivo', given_1 = '', printT_1 = true, inv_1 = false, invC_1 = null;
    function drawPay() {
        var t = total_1(), gv = cents_1(given_1), cu = S_1.customers.find(function (c) { return c.id === invC_1; }), ask = S_1.set.ticket === 'preguntar';
        var notes = [500, 1000, 2000, 5000].filter(function (n) { return n >= t; }).slice(0, 3);
        open("<h2>Cobrar</h2><div class=\"disp\"><span class=\"lb\">Total</span><span class=\"g num\">".concat(eur_1(t), "</span></div>\n  <div class=\"pay\"><button data-pm=\"efectivo\" aria-pressed=\"").concat(pm_1 === 'efectivo', "\">Efectivo</button><button data-pm=\"tarjeta\" aria-pressed=\"").concat(pm_1 === 'tarjeta', "\">Tarjeta</button></div>\n  ").concat(pm_1 === 'efectivo' ? "<div class=\"quick\"><button data-gv=\"".concat(cin_1(t), "\">Justo</button>").concat(notes.map(function (x) { return "<button data-gv=\"".concat(x / 100, "\">").concat(x / 100, " \u20AC</button>"); }).join(''), "</div>\n  <div class=\"disp\"><span><span class=\"lb\">Me da</span><span class=\"e num\">").concat(given_1 ? eur_1(gv) : '—', "</span></span><span style=\"text-align:right\"><span class=\"lb\">Cambio</span><span class=\"e num\" style=\"color:#4f6b1f\">").concat(given_1 && gv >= t ? eur_1(gv - t) : '—', "</span></span></div>\n  <div class=\"pad\">").concat(['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map(function (k) { return "<button data-gk=\"".concat(k, "\" aria-label=\"").concat(k === '⌫' ? 'Borrar' : k, "\">").concat(k, "</button>"); }).join(''), "</div>")
            : "<p class=\"sub\">Teclea ".concat(eur_1(t), " en el dat\u00E1fono y que el cliente pase la tarjeta. Cuando est\u00E9 aprobado, pulsa Cobrar.</p>"), "\n  ").concat(ask ? "<div class=\"tog\"><span>Imprimir ticket</span><button class=\"sw\" role=\"switch\" aria-checked=\"".concat(printT_1, "\" data-tog aria-label=\"Imprimir ticket\"></button></div>") : '', "\n  <div class=\"tog\"><span>Factura a cliente").concat(inv_1 ? "<br><small style=\"font-weight:400;color:#6d655d\">".concat(cu ? esc_1(cu.name) + ' · ' + esc_1(cu.nif) : 'Elige un cliente', "</small>") : '', "</span><span style=\"display:flex;gap:8px;align-items:center\">").concat(inv_1 ? '<button class="lk" data-pickc>Elegir</button>' : '', "<button class=\"sw\" role=\"switch\" aria-checked=\"").concat(inv_1, "\" data-inv aria-label=\"Factura a cliente\"></button></span></div>\n  <div class=\"acts\"><button class=\"ghost\" data-close>Volver</button><button class=\"cta\" data-pay ").concat((pm_1 === 'efectivo' && given_1 && gv < t) || (inv_1 && !cu) ? 'disabled' : '', ">Cobrar ").concat(eur_1(t), "</button></div>"));
    }
    function pickCustomer(after) {
        open("<h2>Elegir cliente</h2><div class=\"srch\" style=\"padding:0 16px 8px\"><input id=\"cq\" type=\"search\" placeholder=\"Nombre o NIF\"></div><div class=\"list\" id=\"cl\" style=\"padding:0 16px 12px\"></div><div class=\"acts\"><button class=\"ghost\" data-newc=\"".concat(after, "\">Nuevo cliente</button><button class=\"ghost\" data-backpay=\"").concat(after, "\">Volver</button></div>"));
        var draw = function () { var t = $_1('cq').value.trim().toLowerCase(); $_1('cl').innerHTML = S_1.customers.filter(function (c) { return !t || c.name.toLowerCase().includes(t) || c.nif.toLowerCase().includes(t); }).map(function (c) { return "<button class=\"it\" data-usec=\"".concat(c.id, "\" data-after=\"").concat(after, "\"><span></span><span><b>").concat(esc_1(c.name), "</b><br><small>").concat(esc_1(c.nif) || 'Sin NIF', "</small></span><span></span></button>"); }).join('') || '<p class="empty">No hay clientes todavía</p>'; };
        $_1('cq').oninput = draw;
        draw();
    }
    function issueInvoice(s, cid) { var c = S_1.customers.find(function (x) { return x.id === cid; }); var y = new Date().getFullYear(); S_1.cnt.inv[y] = (S_1.cnt.inv[y] || 0) + 1; s.invoice = { num: "F-".concat(y, "-").concat(String(S_1.cnt.inv[y]).padStart(4, '0')), at: Date.now(), cust: __assign({}, c) }; }
    function paper(s) {
        var bk = vatBk_1(s.lines), st = S_1.set, iv = s.invoice;
        return "<div class=\"paper\"><img src=\"logo-ticket.png\" alt=\"\" width=\"200\" height=\"138\" style=\"display:block;margin:0 auto 6px;background:#000;border-radius:6px\"><h3>".concat(esc_1(st.name), "</h3>\n  <div class=\"c\">").concat([st.owner, st.nif && 'NIF ' + st.nif, st.address, st.phone && 'Tel. ' + st.phone].filter(Boolean).map(esc_1).join('<br>'), "</div><hr>\n  ").concat(iv ? "<div class=\"r T\"><span>FACTURA</span><span class=\"num\">".concat(esc_1(iv.num), "</span></div><div class=\"r\"><span>Fecha</span><span class=\"num\">").concat(dt_1(iv.at), "</span></div><div class=\"sm\">Cliente: ").concat(esc_1(iv.cust.name), " \u00B7 NIF ").concat(esc_1(iv.cust.nif), "<br>").concat(esc_1([iv.cust.address, iv.cust.zip, iv.cust.city].filter(Boolean).join(', ')), "</div><div class=\"sm\">Ref. ticket n\u00BA ").concat(s.n, "</div>") : "<div class=\"r\"><span>Ticket n\u00BA ".concat(s.n, "</span><span class=\"num\">").concat(dt_1(s.at), " ").concat(hm_1(s.at), "</span></div>"), "<hr>\n  ").concat(s.lines.map(function (l) { return "<div class=\"r\"><span>".concat(esc_1(l.name), "</span><span class=\"num\">").concat(eur_1(l.amt), "</span></div><div class=\"sm\">").concat(lineTxt_1(l), "</div>"); }).join(''), "<hr>\n  ").concat(Object.entries(bk).map(function (_a) {
            var _b = __read(_a, 2), r = _b[0], v = _b[1];
            return "<div class=\"r sm\"><span>Base ".concat(r, " % \u00B7 IVA ").concat(eur_1(v.v), "</span><span class=\"num\">").concat(eur_1(v.b), "</span></div>");
        }).join(''), "\n  <div class=\"r T\"><span>TOTAL</span><span class=\"num\">").concat(eur_1(s.total), "</span></div>\n  <div class=\"r\"><span>").concat(s.pm === 'efectivo' ? 'Efectivo' : 'Tarjeta', "</span><span class=\"num\">").concat(s.given ? eur_1(s.given) : '', "</span></div>").concat(s.given ? "<div class=\"r\"><span>Cambio</span><span class=\"num\">".concat(eur_1(s.given - s.total), "</span></div>") : '', "\n  ").concat(s.status === 'anulada' ? "<hr><div class=\"c\" style=\"color:#c8102e;font-weight:700\">ANULADO \u00B7 ".concat(esc_1(s.void), "</div>") : '', "\n  <hr><div class=\"c\">").concat(esc_1(st.footer).replace(/\n/g, '<br>'), "<br>Ticket de prueba \u00B7 sin validez fiscal</div></div>");
    }
    function doPay() {
        var t = total_1(), gv = cents_1(given_1);
        var s = { n: ++S_1.cnt.ticket, at: Date.now(), lines: lines_1.map(function (l) { return (__assign({}, l)); }), total: t, pm: pm_1, given: pm_1 === 'efectivo' && gv ? gv : 0, status: 'ok', closure: null };
        if (inv_1 && invC_1)
            issueInvoice(s, invC_1);
        S_1.sales.push(s);
        save();
        lines_1 = [];
        renderTicket();
        renderVentas();
        renderCaja();
        var kick = S_1.set.drawer === 'siempre' || (S_1.set.drawer === 'efectivo' && pm_1 === 'efectivo');
        var wantPrint = s.invoice || S_1.set.ticket === 'siempre' || (S_1.set.ticket === 'preguntar' && printT_1);
        if (wantPrint)
            printSale(s, { kick: kick });
        else if (kick)
            openDrawer(false);
        open("<h2>Cobrado ".concat(eur_1(t), "</h2>").concat(s.given ? "<div class=\"disp\"><span class=\"lb\">Cambio</span><span class=\"g num\" style=\"color:#4f6b1f\">".concat(eur_1(s.given - t), "</span></div>") : '').concat(wantPrint ? paper(s) : '<p class="sub">Sin ticket.</p>', "<div class=\"acts\">").concat(wantPrint ? '' : "<button class=\"ghost\" data-reprint=\"".concat(s.n, "\">Imprimir ticket</button>"), "<button class=\"cta\" data-close>Siguiente cliente</button></div>"));
    }
    function renderVentas() {
        var os = openSales_1().slice().reverse(), invs = S_1.sales.filter(function (s) { return s.invoice; }).slice(-30).reverse();
        $_1('ventas').innerHTML = "<h2 class=\"h\">Ventas de hoy</h2><p class=\"sub\" style=\"padding:0\">Las de la caja abierta, hasta que hagas el cierre.</p>".concat(os.length ? "<div class=\"list\">".concat(os.map(function (s) { return "<button class=\"it\" data-sale=\"".concat(s.n, "\"><span class=\"t num\">").concat(hm_1(s.at), "</span><span><b class=\"").concat(s.status === 'anulada' ? 'off' : '', "\">Ticket ").concat(s.n, "</b><br><small>").concat(s.lines.length, " l\u00EDnea").concat(s.lines.length === 1 ? '' : 's').concat(s.invoice ? ' · ' + esc_1(s.invoice.num) : '', "</small></span><span style=\"text-align:right\"><span class=\"t num ").concat(s.status === 'anulada' ? 'off' : '', "\">").concat(eur_1(s.total), "</span><br><span class=\"tag ").concat(s.status === 'anulada' ? 'an' : '', "\">").concat(s.status === 'anulada' ? 'anulado' : s.pm, "</span></span></button>"); }).join(''), "</div>") : '<p class="empty">Todavía no hay ventas en esta caja.</p>', "\n  <h3 class=\"h3\">Facturas</h3>").concat(invs.length ? "<div class=\"list\">".concat(invs.map(function (s) { return "<button class=\"it\" data-sale=\"".concat(s.n, "\"><span class=\"t num\">").concat(dt_1(s.invoice.at), "</span><span><b>").concat(esc_1(s.invoice.num), "</b><br><small>").concat(esc_1(s.invoice.cust.name), "</small></span><span class=\"t num\">").concat(eur_1(s.total), "</span></button>"); }).join(''), "</div>") : '<p class="empty">Ninguna factura todavía.</p>');
    }
    function saleSheet(n) {
        var s = S_1.sales.find(function (x) { return x.n === n; });
        var canVoid = s.status === 'ok' && s.closure === null && !s.invoice, canInv = s.status === 'ok' && !s.invoice;
        open("<h2>".concat(s.invoice ? esc_1(s.invoice.num) : 'Ticket ' + s.n, "</h2>").concat(paper(s), "<div class=\"acts\"><button class=\"ghost\" data-reprint=\"").concat(n, "\">Imprimir</button>").concat(canInv ? "<button class=\"ghost\" data-invlater=\"".concat(n, "\">Factura</button>") : '').concat(canVoid ? "<button class=\"ghost\" data-void=\"".concat(n, "\" style=\"color:#c8102e\">Anular</button>") : '', "<button class=\"cta\" data-close>Cerrar</button></div>"));
    }
    function summary(ss) {
        var ok = ss.filter(function (s) { return s.status === 'ok'; }), sum = function (m) { return ok.filter(function (s) { return s.pm === m; }).reduce(function (a, s) { return a + s.total; }, 0); };
        var all = ok.flatMap(function (s) { return s.lines; }), rk = {};
        all.forEach(function (l) { rk[l.name] = rk[l.name] || { n: l.name, t: 0 }; rk[l.name].t += l.amt; });
        return { ef: sum('efectivo'), tj: sum('tarjeta'), n: ok.length, an: ss.length - ok.length, bk: vatBk_1(all), top: Object.values(rk).sort(function (a, b) { return b.t - a.t; }).slice(0, 5) };
    }
    function renderCaja() {
        var m = summary(openSales_1()), max = (m.top[0] ? m.top[0].t : 1);
        $_1('caja').innerHTML = "<h2 class=\"h\">Caja</h2><div class=\"figs\">\n  <div class=\"fg\"><small>Total</small><strong class=\"num\">".concat(eur_1(m.ef + m.tj), "</strong></div><div class=\"fg\"><small>Efectivo</small><strong class=\"num\">").concat(eur_1(m.ef), "</strong></div>\n  <div class=\"fg\"><small>Tarjeta</small><strong class=\"num\">").concat(eur_1(m.tj), "</strong></div><div class=\"fg\"><small>Tickets").concat(m.an ? ' · ' + m.an + ' anulados' : '', "</small><strong class=\"num\">").concat(m.n, "</strong></div></div>\n  <div class=\"cols\"><div class=\"form\" style=\"padding:0\">\n  <label class=\"fld\" for=\"fon\">Fondo de caja <small>Dinero que se deja en el caj\u00F3n al abrir</small><input id=\"fon\" inputmode=\"decimal\" placeholder=\"0,00\" value=\"").concat(cin_1(S_1.fondo), "\"></label>\n  <label class=\"fld\" for=\"cnt\">Efectivo contado al cerrar<input id=\"cnt\" inputmode=\"decimal\" placeholder=\"0,00\"></label>\n  <div class=\"dif\" id=\"dif\"></div><button class=\"cta\" data-cerrar ").concat(m.n + m.an ? '' : 'disabled', ">Cerrar caja</button></div>\n  <div><h3 class=\"h3\" style=\"margin-top:0\">M\u00E1s vendido</h3><div class=\"rank\">").concat(m.top.map(function (t) { return "<div class=\"rk\"><span>".concat(esc_1(t.n), "</span><span class=\"num\">").concat(eur_1(t.t), "</span><i style=\"width:").concat(Math.max(4, t.t / max * 100), "%\"></i></div>"); }).join('') || '<p class="empty">Sin ventas</p>', "</div>\n  <h3 class=\"h3\">IVA</h3><div class=\"rank\">").concat(Object.entries(m.bk).map(function (_a) {
            var _b = __read(_a, 2), r = _b[0], v = _b[1];
            return "<div class=\"rk\"><span>IVA ".concat(r, " % \u00B7 base ").concat(eur_1(v.b), "</span><span class=\"num\">").concat(eur_1(v.v), "</span></div>");
        }).join('') || '<p class="empty">Sin ventas</p>', "</div></div></div>\n  <h3 class=\"h3\">Cierres anteriores</h3>").concat(S_1.closures.length ? "<div class=\"list\">".concat(S_1.closures.slice(-30).reverse().map(function (c) { return "<button class=\"it\" data-clo=\"".concat(c.n, "\"><span class=\"t\">N\u00BA ").concat(c.n, "</span><span><b class=\"num\">").concat(dt_1(c.at), " ").concat(hm_1(c.at), "</b><br><small>").concat(c.count, " tickets \u00B7 descuadre <span class=\"num\">").concat(eur_1(c.dif), "</span></small></span><span class=\"t num\">").concat(eur_1(c.ef + c.tj), "</span></button>"); }).join(''), "</div>") : '<p class="empty">Todavía no hay cierres.</p>');
        var upd = function () { var exp = S_1.fondo + m.ef, c = $_1('cnt').value.trim(); var h = "En el caj\u00F3n deber\u00EDa haber <span class=\"num\">".concat(eur_1(exp), "</span><br><small style=\"color:#6d655d;font-weight:500\">fondo ").concat(eur_1(S_1.fondo), " + efectivo ").concat(eur_1(m.ef), "</small>"); if (c) {
            var d = cents_1(c) - exp;
            h += "<br>Descuadre: <span class=\"num\" style=\"color:".concat(d === 0 ? '#4f6b1f' : '#c8102e', "\">").concat(d > 0 ? '+' : '').concat(eur_1(d), "</span>");
        } $_1('dif').innerHTML = h; };
        $_1('fon').oninput = function (e) { S_1.fondo = cents_1(e.target.value); save(); upd(); };
        $_1('cnt').oninput = upd;
        upd();
    }
    function closureSheet(c) {
        open("<h2>Cierre n\u00BA ".concat(c.n, "</h2><div class=\"paper\"><h3>").concat(esc_1(S_1.set.name), "</h3><div class=\"c num\">Cierre de caja \u00B7 ").concat(dt_1(c.at), " ").concat(hm_1(c.at), "</div><hr>\n  <div class=\"r\"><span>Tickets</span><span>").concat(c.count).concat(c.an ? ' (+' + c.an + ' anulados)' : '', "</span></div><div class=\"r\"><span>Efectivo</span><span class=\"num\">").concat(eur_1(c.ef), "</span></div><div class=\"r\"><span>Tarjeta</span><span class=\"num\">").concat(eur_1(c.tj), "</span></div><div class=\"r T\"><span>Total</span><span class=\"num\">").concat(eur_1(c.ef + c.tj), "</span></div><hr>\n  <div class=\"r\"><span>Fondo</span><span class=\"num\">").concat(eur_1(c.fondo), "</span></div><div class=\"r\"><span>Esperado</span><span class=\"num\">").concat(eur_1(c.fondo + c.ef), "</span></div><div class=\"r\"><span>Contado</span><span class=\"num\">").concat(eur_1(c.counted), "</span></div><div class=\"r\"><span>Descuadre</span><span class=\"num\">").concat(eur_1(c.dif), "</span></div><hr>\n  ").concat(Object.entries(c.bk).map(function (_a) {
            var _b = __read(_a, 2), r = _b[0], v = _b[1];
            return "<div class=\"r sm\"><span>Base ".concat(r, " % \u00B7 IVA ").concat(eur_1(v.v), "</span><span class=\"num\">").concat(eur_1(v.b), "</span></div>");
        }).join(''), "</div><div class=\"acts\"><button class=\"ghost\" data-printclo=\"").concat(c.n, "\">Imprimir</button><button class=\"cta\" data-close>Cerrar</button></div>"));
    }
    function renderProductos() {
        var rev = S_1.products.filter(function (p) { return p.check && p.on; }).length;
        $_1('productos').innerHTML = "<div class=\"hrow\"><h2 class=\"h\">Productos</h2><button class=\"cta\" data-editp=\"0\">Nuevo producto</button></div>\n  ".concat(rev ? "<p class=\"sub\" style=\"padding:0;color:#c8102e;font-weight:700\">".concat(rev, " productos marcados \u00ABrevisar\u00BB: comprueba si van por kilo o por unidad y su precio.</p>") : '', "\n  ").concat(S_1.cats.map(function (c) { var ps = S_1.products.filter(function (p) { return p.cat === c; }); return "<div><div class=\"hrow\"><h3 class=\"h3\">".concat(esc_1(c), "</h3><button class=\"lk\" data-rencat=\"").concat(esc_1(c), "\">Renombrar</button></div><div class=\"list\" style=\"margin-top:8px\">").concat(ps.map(function (p) { return "<button class=\"it\" data-editp=\"".concat(p.id, "\"><span class=\"tag\">").concat(p.unit === 'kg' ? 'por kg' : 'unidad', "</span><span><b class=\"").concat(p.on ? '' : 'off', "\">").concat(esc_1(p.name), "</b><br><small>IVA ").concat(p.vat, " %").concat(p.on ? '' : ' · retirado').concat(p.check && p.on ? ' · <b style="color:#c8102e">revisar</b>' : '', "</small></span><span class=\"t num\">").concat(eur_1(p.price)).concat(p.unit === 'kg' ? '/kg' : '', "</span></button>"); }).join('') || '<p class="empty">Sin productos</p>', "</div></div>"); }).join(''));
    }
    function prodSheet(id) {
        var p = S_1.products.find(function (x) { return x.id === id; }) || { name: '', cat: cat_1, price: 0, unit: 'kg', vat: 10, on: true };
        open("<h2>".concat(id ? 'Editar producto' : 'Nuevo producto', "</h2><form class=\"form\" id=\"pf\">\n  <label class=\"fld\" for=\"pn\">Nombre<input id=\"pn\" value=\"").concat(esc_1(p.name), "\"></label>\n  <div class=\"cols\"><label class=\"fld\" for=\"pc\">Categor\u00EDa<select id=\"pc\">").concat(S_1.cats.map(function (c) { return "<option ".concat(c === p.cat ? 'selected' : '', ">").concat(esc_1(c), "</option>"); }).join(''), "<option value=\"__new\">+ Nueva categor\u00EDa\u2026</option></select></label>\n  <label class=\"fld\" for=\"pnc\" id=\"pncw\" hidden>Nueva categor\u00EDa<input id=\"pnc\"></label></div>\n  <div class=\"cols\"><label class=\"fld\" for=\"pu\">Se vende<select id=\"pu\"><option value=\"kg\" ").concat(p.unit === 'kg' ? 'selected' : '', ">Por kilo</option><option value=\"ud\" ").concat(p.unit === 'ud' ? 'selected' : '', ">Por unidad</option></select></label>\n  <label class=\"fld\" for=\"pp\">Precio con IVA (\u20AC)<input id=\"pp\" inputmode=\"decimal\" value=\"").concat(cin_1(p.price), "\" placeholder=\"0,00\"></label>\n  <label class=\"fld\" for=\"pv\">IVA<select id=\"pv\">").concat([4, 10, 21].map(function (v) { return "<option value=\"".concat(v, "\" ").concat(v === p.vat ? 'selected' : '', ">").concat(v, " %</option>"); }).join(''), "</select></label></div>\n  <p class=\"err\" id=\"pe\"></p>\n  <div class=\"acts\" style=\"padding:0\">").concat(id ? "<button type=\"button\" class=\"ghost\" data-togp=\"".concat(id, "\">").concat(p.on ? 'Retirar' : 'Volver a vender', "</button>") : '', "<button type=\"button\" class=\"ghost\" data-close>Cancelar</button><button class=\"cta\">Guardar</button></div></form>"));
        $_1('pc').onchange = function (e) { $_1('pncw').hidden = e.target.value !== '__new'; };
        $_1('pf').onsubmit = function (e) {
            e.preventDefault();
            var name = $_1('pn').value.trim(), price = cents_1($_1('pp').value);
            var c = $_1('pc').value;
            if (c === '__new') {
                c = $_1('pnc').value.trim();
                if (!c) {
                    $_1('pe').textContent = 'Escribe el nombre de la categoría';
                    return;
                }
                if (!S_1.cats.includes(c))
                    S_1.cats.push(c);
            }
            if (!name) {
                $_1('pe').textContent = 'El producto necesita un nombre';
                return;
            }
            if (price <= 0) {
                $_1('pe').textContent = 'Pon un precio mayor que 0';
                return;
            }
            var d = { name: name, cat: c, price: price, unit: $_1('pu').value, vat: +$_1('pv').value, check: false };
            if (id)
                Object.assign(S_1.products.find(function (x) { return x.id === id; }), d);
            else
                S_1.products.push(__assign({ id: ++S_1.ids.p, on: true }, d));
            save();
            close();
            renderProductos();
            renderCats();
            renderGrid();
        };
    }
    function renderClientes() {
        $_1('clientes').innerHTML = "<div class=\"hrow\"><h2 class=\"h\">Clientes</h2><button class=\"cta\" data-editc=\"0\">Nuevo cliente</button></div><p class=\"sub\" style=\"padding:0\">Para hacer facturas con nombre y NIF.</p>\n  <div class=\"list\">".concat(S_1.customers.map(function (c) { return "<button class=\"it\" data-editc=\"".concat(c.id, "\"><span></span><span><b>").concat(esc_1(c.name), "</b><br><small>").concat(esc_1(c.nif)).concat(c.city ? ' · ' + esc_1(c.city) : '', "</small></span><span class=\"lk\">Editar</span></button>"); }).join('') || '<p class="empty">No hay clientes todavía</p>', "</div>");
    }
    function custSheet(id, after) {
        var c = S_1.customers.find(function (x) { return x.id === id; }) || { name: '', nif: '', address: '', zip: '', city: 'Sevilla', phone: '', email: '' };
        var F = [['name', 'Nombre o razón social'], ['nif', 'NIF / CIF'], ['address', 'Dirección'], ['zip', 'Código postal'], ['city', 'Localidad'], ['phone', 'Teléfono'], ['email', 'Email']];
        open("<h2>".concat(id ? 'Editar cliente' : 'Nuevo cliente', "</h2><form class=\"form\" id=\"cf\"><div class=\"cols\">").concat(F.map(function (_a) {
            var _b = __read(_a, 2), k = _b[0], t = _b[1];
            return "<label class=\"fld\" for=\"c_".concat(k, "\">").concat(t, "<input id=\"c_").concat(k, "\" value=\"").concat(esc_1(c[k]), "\"></label>");
        }).join(''), "</div><p class=\"err\" id=\"ce\"></p>\n  <div class=\"acts\" style=\"padding:0\"><button type=\"button\" class=\"ghost\" data-close>Cancelar</button><button class=\"cta\">Guardar</button></div></form>"));
        $_1('cf').onsubmit = function (e) {
            e.preventDefault();
            var d = {};
            F.forEach(function (_a) {
                var _b = __read(_a, 1), k = _b[0];
                return d[k] = $_1('c_' + k).value.trim();
            });
            d.nif = d.nif.toUpperCase().replace(/\s+/g, '');
            if (!d.name) {
                $_1('ce').textContent = 'El cliente necesita un nombre';
                return;
            }
            if (!d.nif) {
                $_1('ce').textContent = 'Para facturar hace falta el NIF o CIF';
                return;
            }
            var cid = id;
            if (id)
                Object.assign(S_1.customers.find(function (x) { return x.id === id; }), d);
            else {
                cid = ++S_1.ids.c;
                S_1.customers.push(__assign({ id: cid }, d));
            }
            save();
            renderClientes();
            if (after === 'pay') {
                invC_1 = cid;
                drawPay();
            }
            else if (after && after.startsWith('sale'))
                finishLater(+after.slice(4), cid);
            else
                close();
        };
    }
    function finishLater(n, cid) { var s = S_1.sales.find(function (x) { return x.n === n; }); issueInvoice(s, cid); save(); renderVentas(); printSale(s); saleSheet(n); }
    function renderAjustes() {
        var st = S_1.set;
        var F = [['name', 'Nombre en el ticket'], ['owner', 'Titular (nombre o razón social)'], ['nif', 'NIF / CIF'], ['address', 'Dirección'], ['phone', 'Teléfono']];
        var sel = function (k, label, opts) { return "<label class=\"fld\" for=\"s_".concat(k, "\">").concat(label, "<select id=\"s_").concat(k, "\">").concat(opts.map(function (_a) {
            var _b = __read(_a, 2), v = _b[0], t = _b[1];
            return "<option value=\"".concat(v, "\" ").concat(String(st[k]) === v ? 'selected' : '', ">").concat(t, "</option>");
        }).join(''), "</select></label>"); };
        var lb = S_1.lastBackup ? "".concat(dt_1(S_1.lastBackup), " ").concat(hm_1(S_1.lastBackup)) : 'nunca';
        $_1('ajustes').innerHTML = "<h2 class=\"h\">Ajustes</h2><form class=\"form\" id=\"sf\" style=\"padding:0\">\n  <div class=\"card\"><h3>Datos del negocio (salen en tickets y facturas)</h3><div class=\"cols\">".concat(F.map(function (_a) {
            var _b = __read(_a, 2), k = _b[0], t = _b[1];
            return "<label class=\"fld\" for=\"s_".concat(k, "\">").concat(t, "<input id=\"s_").concat(k, "\" value=\"").concat(esc_1(st[k]), "\"></label>");
        }).join(''), "</div>\n  <label class=\"fld\" for=\"s_footer\">Pie del ticket<input id=\"s_footer\" value=\"").concat(esc_1(st.footer), "\"></label></div>\n  <div class=\"card\"><h3>Impresora y caj\u00F3n</h3><div class=\"cols\">\n  ").concat(sel('printMode', 'Impresora', (NATIVE_1 ? [['app', 'Impresora del terminal (app Viceman)']] : []).concat([['rawbt', 'Térmica con la app RawBT'], ['navegador', 'Impresión de Android'], ['ninguna', 'Sin impresora']])), "\n  ").concat(sel('width', 'Ancho del papel', [['48', '80 mm'], ['32', '58 mm']]), "\n  ").concat(sel('ticket', 'Al cobrar', [['preguntar', 'Preguntar si quiere ticket'], ['siempre', 'Imprimir siempre'], ['nunca', 'No imprimir']]), "\n  ").concat(sel('drawer', 'Abrir el cajón', [['efectivo', 'Al cobrar en efectivo'], ['siempre', 'Siempre al cobrar'], ['nunca', 'Sólo con el botón']]), "\n  ").concat(sel('pin', 'Conector del cajón', [['2', 'Normal (pin 2)'], ['5', 'Segundo (pin 5)']]), "\n  ").concat(sel('chars', 'Acentos y €', [['cp858', 'Con acentos (normal)'], ['plain', 'Sin acentos (si salen símbolos raros)']]), "\n  </div><div class=\"acts\" style=\"padding:0\"><button type=\"button\" class=\"ghost\" data-testprint>Probar impresora</button><button type=\"button\" class=\"ghost\" data-testdrawer>Probar caj\u00F3n</button>").concat(NATIVE_1 ? '<button type="button" class="ghost" data-nativediag>Buscar impresora</button>' : '', "</div></div>\n  <div class=\"acts\" style=\"padding:0\"><button class=\"cta\" style=\"max-width:300px\">Guardar ajustes</button></div></form>\n  <div class=\"card\"><h3>Copia de seguridad</h3><p class=\"sub\" style=\"padding:0\">Los datos se guardan en esta tablet. Haz una copia cada semana y gu\u00E1rdala en el correo o en Drive. \u00DAltima copia: <b>").concat(lb, "</b>.</p>\n  <div class=\"acts\" style=\"padding:0\"><button class=\"ghost\" data-export>Descargar copia</button><button class=\"ghost\" data-import>Recuperar una copia\u2026</button></div></div>\n  <div class=\"card\"><h3>Empezar de cero</h3><p class=\"sub\" style=\"padding:0\">Borra ventas, cierres, clientes y cambios de esta tablet.</p><div><button class=\"ghost\" data-reset style=\"color:#c8102e\">Borrar todo</button></div></div>");
        $_1('sf').onsubmit = function (e) { e.preventDefault(); __spreadArray(__spreadArray([], __read(F), false), [['footer'], ['printMode'], ['width'], ['ticket'], ['drawer'], ['pin'], ['chars']], false).forEach(function (_a) {
            var _b = __read(_a, 1), k = _b[0];
            return st[k] = $_1('s_' + k).value.trim();
        }); save(); msg('Ajustes guardados', 'Saldrán en los próximos tickets.'); };
    }
    function saveFormSettings() { var f = $_1('sf'); if (!f)
        return; ['printMode', 'width', 'ticket', 'drawer', 'pin', 'chars'].forEach(function (k) { var el = $_1('s_' + k); if (el)
        S_1.set[k] = el.value; }); save(); }
    function exportBackup() {
        if (NATIVE_1 && NATIVE_1.saveFile) {
            var d_1 = new Date(), name = "tpv-viceman-copia-".concat(d_1.getFullYear(), "-").concat(String(d_1.getMonth() + 1).padStart(2, '0'), "-").concat(String(d_1.getDate()).padStart(2, '0'), ".json");
            var r = String(NATIVE_1.saveFile(name, JSON.stringify(S_1)));
            if (r.indexOf('ok') !== 0) {
                toast('No se pudo guardar la copia: ' + r, true);
                return;
            }
            S_1.lastBackup = Date.now();
            save();
            renderAjustes();
            toast('Copia guardada: ' + r.slice(3));
            return;
        }
        var blob = new Blob([JSON.stringify(S_1)], { type: 'application/json' });
        var a = document.createElement('a');
        var d = new Date();
        a.href = URL.createObjectURL(blob);
        a.download = "tpv-viceman-copia-".concat(d.getFullYear(), "-").concat(String(d.getMonth() + 1).padStart(2, '0'), "-").concat(String(d.getDate()).padStart(2, '0'), ".json");
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        S_1.lastBackup = Date.now();
        save();
        renderAjustes();
        toast('Copia descargada en la carpeta Descargas');
    }
    $_1('importfile').onchange = function (e) {
        var f = e.target.files[0];
        if (!f)
            return;
        var r = new FileReader();
        r.onload = function () {
            try {
                var d_2 = JSON.parse(r.result);
                if (!d_2 || d_2.v !== 2 || !Array.isArray(d_2.sales))
                    throw new Error('no es una copia de este TPV');
                confirmBox('Recuperar copia', "La copia tiene ".concat(d_2.sales.length, " ventas y ").concat(d_2.products.length, " productos. Se sustituyen los datos actuales."), 'Recuperar', function () { S_1 = d_2; S_1.set = Object.assign(fresh().set, S_1.set); save(); lines_1 = []; renderAll(); toast('Copia recuperada'); });
            }
            catch (err) {
                msg('No se pudo recuperar', esc_1(err.message));
            }
        };
        r.readAsText(f);
        e.target.value = '';
    };
    function renderAll() { renderTabs(); renderCats(); renderGrid(); renderTicket(); renderVentas(); renderCaja(); renderProductos(); renderClientes(); renderAjustes(); }
    $_1('q').oninput = function (e) { q_2 = e.target.value; renderCats(); renderGrid(); };
    document.addEventListener('click', function (e) {
        if (e.target === $_1('scrim')) {
            close();
            return;
        }
        var b = e.target.closest('button');
        if (!b)
            return;
        var d = b.dataset;
        if (d.v) {
            view_1 = d.v;
            renderTabs();
            return;
        }
        if ('opendrawer' in d) {
            openDrawer(true);
            return;
        }
        if (d.c) {
            cat_1 = d.c;
            q_2 = '';
            $_1('q').value = '';
            renderCats();
            renderGrid();
            return;
        }
        if (d.p) {
            var p = S_1.products.find(function (x) { return x.id === +d.p; });
            if (p.unit === 'kg') {
                wp_1 = p;
                ws_1 = '';
                wmode_1 = 'g';
                drawW();
            }
            else
                addUnit(p);
            return;
        }
        if (d.wm) {
            wmode_1 = d.wm;
            ws_1 = '';
            drawW();
            return;
        }
        if (d.qw) {
            ws_1 = d.qw;
            drawW();
            return;
        }
        if (d.k) {
            if (d.k === 'C')
                ws_1 = '';
            else if (d.k === '⌫')
                ws_1 = ws_1.slice(0, -1);
            else if (d.k === ',') {
                if (!ws_1.includes(','))
                    ws_1 = (ws_1 || '0') + ',';
            }
            else if (ws_1.length < 6)
                ws_1 = (ws_1 + d.k).replace(/^0+(?=\d)/, '');
            drawW();
            return;
        }
        if ('addw' in d) {
            var g = +d.g;
            if (!g)
                return;
            lines_1.push({ pid: wp_1.id, name: wp_1.name, price: wp_1.price, vat: wp_1.vat, g: g, amt: Math.round(wp_1.price * g / 1000) });
            close();
            renderTicket();
            return;
        }
        if (d.inc !== undefined) {
            var l = lines_1[+d.inc];
            l.q++;
            l.amt = amtOf_1(l);
            refreshTicket_1();
            return;
        }
        if (d.dec !== undefined) {
            var l = lines_1[+d.dec];
            if (l.q > 1) {
                l.q--;
                l.amt = amtOf_1(l);
            }
            else
                lines_1.splice(+d.dec, 1);
            refreshTicket_1();
            return;
        }
        if (d.del !== undefined) {
            lines_1.splice(+d.del, 1);
            refreshTicket_1();
            return;
        }
        if ('verticket' in d) {
            ticketSheet();
            return;
        }
        if ('park' in d) {
            S_1.parked.push({ at: Date.now(), lines: lines_1 });
            lines_1 = [];
            save();
            renderTicket();
            close();
            toast('Ticket en espera');
            return;
        }
        if ('parked' in d) {
            open("<h2>Tickets en espera</h2><div class=\"list\" style=\"padding:0 16px 12px\">".concat(S_1.parked.map(function (p, i) { return "<button class=\"it\" data-unpark=\"".concat(i, "\"><span class=\"t num\">").concat(hm_1(p.at), "</span><span><b>").concat(p.lines.length, " l\u00EDnea").concat(p.lines.length === 1 ? '' : 's', "</b><br><small>").concat(esc_1(p.lines.map(function (l) { return l.name; }).join(', ')), "</small></span><span class=\"t num\">").concat(eur_1(p.lines.reduce(function (a, l) { return a + l.amt; }, 0)), "</span></button>"); }).join(''), "</div><div class=\"acts\"><button class=\"ghost\" data-close>Cerrar</button></div>"));
            return;
        }
        if (d.unpark !== undefined) {
            var p = S_1.parked.splice(+d.unpark, 1)[0];
            if (lines_1.length)
                S_1.parked.push({ at: Date.now(), lines: lines_1 });
            lines_1 = p.lines;
            save();
            renderTicket();
            close();
            return;
        }
        if ('cobrar' in d) {
            pm_1 = 'efectivo';
            given_1 = '';
            inv_1 = false;
            invC_1 = null;
            printT_1 = S_1.set.ticket !== 'nunca';
            drawPay();
            return;
        }
        if (d.pm) {
            pm_1 = d.pm;
            drawPay();
            return;
        }
        if (d.gv) {
            given_1 = String(d.gv).replace('.', ',');
            drawPay();
            return;
        }
        if (d.gk) {
            if (d.gk === '⌫')
                given_1 = given_1.slice(0, -1);
            else if (!(d.gk === ',' && given_1.includes(',')) && given_1.length < 7)
                given_1 += d.gk;
            drawPay();
            return;
        }
        if ('tog' in d) {
            printT_1 = !printT_1;
            drawPay();
            return;
        }
        if ('inv' in d) {
            inv_1 = !inv_1;
            if (inv_1 && !invC_1)
                pickCustomer('pay');
            else
                drawPay();
            return;
        }
        if ('pickc' in d) {
            pickCustomer('pay');
            return;
        }
        if ('backpay' in d) {
            if (d.backpay === 'pay')
                drawPay();
            else
                saleSheet(+d.backpay.slice(4));
            return;
        }
        if (d.usec) {
            var cid = +d.usec;
            if (d.after === 'pay') {
                invC_1 = cid;
                drawPay();
            }
            else
                finishLater(+d.after.slice(4), cid);
            return;
        }
        if (d.newc !== undefined) {
            custSheet(0, d.newc);
            return;
        }
        if ('pay' in d) {
            doPay();
            return;
        }
        if (d.reprint) {
            var s = S_1.sales.find(function (x) { return x.n === +d.reprint; });
            if (!printSale(s))
                msg('Sin impresora', 'Elige una impresora en Ajustes.');
            return;
        }
        if (d.sale) {
            saleSheet(+d.sale);
            return;
        }
        if (d.invlater) {
            pickCustomer('sale' + d.invlater);
            return;
        }
        if (d.void) {
            var n_1 = +d.void;
            open("<h2>Anular ticket ".concat(n_1, "</h2><form class=\"form\" id=\"vf\"><label class=\"fld\" for=\"vr\">Motivo<input id=\"vr\" placeholder=\"Por ejemplo: me equivoqu\u00E9 al pesar\"></label><p class=\"err\" id=\"ve\"></p><div class=\"acts\" style=\"padding:0\"><button type=\"button\" class=\"ghost\" data-sale=\"").concat(n_1, "\">Volver</button><button class=\"cta\">Anular</button></div></form>"));
            $_1('vf').onsubmit = function (ev) { ev.preventDefault(); var r = $_1('vr').value.trim(); if (!r) {
                $_1('ve').textContent = 'Escribe el motivo';
                return;
            } var s = S_1.sales.find(function (x) { return x.n === n_1; }); s.status = 'anulada'; s.void = r; save(); renderVentas(); renderCaja(); saleSheet(n_1); };
            return;
        }
        if ('cerrar' in d) {
            var m_1 = summary(openSales_1()), cv = $_1('cnt').value.trim();
            if (!cv) {
                msg('Falta el efectivo contado', 'Cuenta el dinero del cajón y escríbelo antes de cerrar.');
                return;
            }
            var counted_1 = cents_1(cv);
            confirmBox('Cerrar caja', "Total del d\u00EDa ".concat(eur_1(m_1.ef + m_1.tj), ". Descuadre ").concat(eur_1(counted_1 - (S_1.fondo + m_1.ef)), "."), 'Cerrar caja', function () {
                var c = { n: ++S_1.cnt.closure, at: Date.now(), count: m_1.n, an: m_1.an, ef: m_1.ef, tj: m_1.tj, fondo: S_1.fondo, counted: counted_1, dif: counted_1 - (S_1.fondo + m_1.ef), bk: m_1.bk };
                S_1.closures.push(c);
                openSales_1().forEach(function (s) { return s.closure = c.n; });
                save();
                renderVentas();
                renderCaja();
                closureSheet(c);
            });
            return;
        }
        if (d.clo) {
            closureSheet(S_1.closures.find(function (c) { return c.n === +d.clo; }));
            return;
        }
        if (d.printclo) {
            var c = S_1.closures.find(function (x) { return x.n === +d.printclo; });
            if (isRaw())
                sendRaw(escposClosure(c));
            else if (S_1.set.printMode === 'navegador')
                browserPrint($_1('sheet').querySelector('.paper').outerHTML);
            return;
        }
        if (d.editp !== undefined) {
            prodSheet(+d.editp);
            return;
        }
        if (d.togp) {
            var p = S_1.products.find(function (x) { return x.id === +d.togp; });
            p.on = !p.on;
            p.check = false;
            save();
            close();
            renderProductos();
            renderGrid();
            return;
        }
        if (d.rencat) {
            var old_1 = d.rencat;
            open("<h2>Renombrar categor\u00EDa</h2><form class=\"form\" id=\"rf\"><label class=\"fld\" for=\"rn\">Nombre<input id=\"rn\" value=\"".concat(esc_1(old_1), "\"></label><div class=\"acts\" style=\"padding:0\"><button type=\"button\" class=\"ghost\" data-close>Cancelar</button><button class=\"cta\">Guardar</button></div></form>"));
            $_1('rf').onsubmit = function (ev) { ev.preventDefault(); var nw = $_1('rn').value.trim(); if (nw && nw !== old_1 && !S_1.cats.includes(nw)) {
                S_1.cats[S_1.cats.indexOf(old_1)] = nw;
                S_1.products.forEach(function (p) { if (p.cat === old_1)
                    p.cat = nw; });
                if (cat_1 === old_1)
                    cat_1 = nw;
                save();
            } close(); renderAll(); };
            return;
        }
        if (d.editc !== undefined) {
            custSheet(+d.editc);
            return;
        }
        if ('testprint' in d) {
            saveFormSettings();
            var s = { n: 0, at: Date.now(), lines: [{ name: 'Prueba de impresión', price: 100, vat: 10, q: 1, amt: 100 }], total: 100, pm: 'efectivo', given: 0, status: 'ok' };
            if (!printSale(s))
                msg('Sin impresora', 'Elige una impresora arriba.');
            return;
        }
        if ('testdrawer' in d) {
            saveFormSettings();
            openDrawer(true);
            return;
        }
        if ('nativediag' in d) {
            if (NATIVE_1)
                NATIVE_1.openDiag();
            return;
        }
        if ('export' in d) {
            exportBackup();
            return;
        }
        if ('import' in d) {
            $_1('importfile').click();
            return;
        }
        if ('reset' in d) {
            confirmBox('¿Borrar todo?', 'Se borran ventas, cierres, clientes y cambios de productos de esta tablet. Haz antes una copia de seguridad.', 'Borrar todo', function () { S_1 = fresh(); lines_1 = []; cat_1 = S_1.cats[0]; save(); renderAll(); });
            return;
        }
        if ('close' in d) {
            close();
            return;
        }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape')
        close(); });
    loadState().then(function () { if (NATIVE_1 && !S_1.set.appSet) {
        S_1.set.appSet = true;
        S_1.set.printMode = 'app';
        save();
    } cat_1 = S_1.cats[0]; renderAll(); });
    if ('serviceWorker' in navigator && location.protocol === 'https:')
        navigator.serviceWorker.register('sw.js').catch(function () { });
}
