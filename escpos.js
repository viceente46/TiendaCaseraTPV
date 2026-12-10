var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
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
/* ESC/POS: tickets y apertura de cajón para impresoras térmicas.
   Se usa en la tablet (enviado a la app RawBT) y en las pruebas con Node. */
(function (root) {
    'use strict';
    var ESC = 0x1b, GS = 0x1d;
    // Tabla PC858 (ESC t 19): la de casi todas las térmicas, con acentos, ñ y €.
    var CP858 = { 'á': 0xa0, 'é': 0x82, 'í': 0xa1, 'ó': 0xa2, 'ú': 0xa3, 'ñ': 0xa4, 'Ñ': 0xa5, 'ü': 0x81, 'Ü': 0x9a,
        'Á': 0xb5, 'É': 0x90, 'Í': 0xd6, 'Ó': 0xe0, 'Ú': 0xe9, '¿': 0xa8, '¡': 0xad, 'º': 0xa7, 'ª': 0xa6, '€': 0xd5, 'ç': 0x87, 'Ç': 0x80, '·': 0xfa };
    var PLAIN = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', 'Ñ': 'N', 'ü': 'u', 'Ü': 'U', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U',
        '¿': '?', '¡': '!', 'º': 'o', 'ª': 'a', '€': 'EUR', 'ç': 'c', 'Ç': 'C', '·': '-' };
    function drawerKick(pin) { return [ESC, 0x70, String(pin) === '5' ? 1 : 0, 25, 250]; }
    function Builder(opts) {
        var o = Object.assign({ width: 48, plain: false }, opts || {});
        var out = [];
        var enc = function (s) {
            var e_1, _a, e_2, _b;
            try {
                for (var _c = __values(String(s == null ? '' : s)), _d = _c.next(); !_d.done; _d = _c.next()) {
                    var ch = _d.value;
                    var c = ch.charCodeAt(0);
                    if (c >= 32 && c < 127)
                        out.push(c);
                    else if (!o.plain && CP858[ch] != null)
                        out.push(CP858[ch]);
                    else if (PLAIN[ch])
                        try {
                            for (var _e = (e_2 = void 0, __values(PLAIN[ch])), _f = _e.next(); !_f.done; _f = _e.next()) {
                                var p = _f.value;
                                out.push(p.charCodeAt(0));
                            }
                        }
                        catch (e_2_1) { e_2 = { error: e_2_1 }; }
                        finally {
                            try {
                                if (_f && !_f.done && (_b = _e.return)) _b.call(_e);
                            }
                            finally { if (e_2) throw e_2.error; }
                        }
                    else if (ch === '\n')
                        out.push(10);
                    else
                        out.push(0x3f);
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
                }
                finally { if (e_1) throw e_1.error; }
            }
        };
        var len = function (s) { return (o.plain ? __spreadArray([], __read(String(s)), false).reduce(function (n, ch) { return n + (PLAIN[ch] ? PLAIN[ch].length : 1); }, 0) : __spreadArray([], __read(String(s)), false).length); };
        var b = {
            bytes: out,
            raw: function (arr) { out.push.apply(out, __spreadArray([], __read(arr), false)); return b; },
            init: function () { out.push(ESC, 0x40); if (!o.plain)
                out.push(ESC, 0x74, 19); return b; },
            align: function (a) { out.push(ESC, 0x61, a === 'center' ? 1 : a === 'right' ? 2 : 0); return b; },
            bold: function (on) { out.push(ESC, 0x45, on ? 1 : 0); return b; },
            size: function (big) { out.push(GS, 0x21, big ? 0x11 : 0x00); return b; },
            text: function (s) { enc(s); return b; },
            line: function (s) {
                if (s === void 0) { s = ''; }
                enc(s);
                out.push(10);
                return b;
            },
            // Una línea con texto a la izquierda y a la derecha; si no cabe, el texto largo baja.
            lr: function (l, r, w) {
                var W = w || o.width;
                l = String(l);
                r = String(r);
                if (len(l) + len(r) + 1 > W) {
                    b.line(l);
                    return b.line(' '.repeat(Math.max(0, W - len(r))) + r);
                }
                return b.line(l + ' '.repeat(W - len(l) - len(r)) + r);
            },
            sep: function (ch) {
                if (ch === void 0) { ch = '-'; }
                return b.line(ch.repeat(o.width));
            },
            feed: function (n) {
                if (n === void 0) { n = 1; }
                out.push(ESC, 0x64, n);
                return b;
            },
            cut: function () { out.push(GS, 0x56, 66, 0); return b; },
            drawer: function (pin) { out.push.apply(out, __spreadArray([], __read(drawerKick(pin)), false)); return b; },
            width: o.width,
        };
        return b;
    }
    function toBase64(bytes) {
        var s = '';
        for (var i = 0; i < bytes.length; i += 4096)
            s += String.fromCharCode.apply(null, bytes.slice(i, i + 4096));
        return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64');
    }
    // La app RawBT (Google Play) recibe los bytes y los manda a la impresora (interna, USB, Bluetooth o red).
    function rawbtUrl(bytes) { return 'intent:base64,' + toBase64(bytes) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; }
    var api = { Builder: Builder, drawerKick: drawerKick, toBase64: toBase64, rawbtUrl: rawbtUrl, CP858: CP858 };
    if (typeof module !== 'undefined' && module.exports)
        module.exports = api;
    else
        root.ESCPOS = api;
})(typeof self !== 'undefined' ? self : this);
