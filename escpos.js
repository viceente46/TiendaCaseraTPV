/* ESC/POS: tickets y apertura de cajón para impresoras térmicas.
   Se usa en la tablet (enviado a la app RawBT) y en las pruebas con Node. */
(function (root) {
  'use strict';
  const ESC = 0x1b, GS = 0x1d;
  // Tabla PC858 (ESC t 19): la de casi todas las térmicas, con acentos, ñ y €.
  const CP858 = { 'á': 0xa0, 'é': 0x82, 'í': 0xa1, 'ó': 0xa2, 'ú': 0xa3, 'ñ': 0xa4, 'Ñ': 0xa5, 'ü': 0x81, 'Ü': 0x9a,
    'Á': 0xb5, 'É': 0x90, 'Í': 0xd6, 'Ó': 0xe0, 'Ú': 0xe9, '¿': 0xa8, '¡': 0xad, 'º': 0xa7, 'ª': 0xa6, '€': 0xd5, 'ç': 0x87, 'Ç': 0x80, '·': 0xfa };
  const PLAIN = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', 'Ñ': 'N', 'ü': 'u', 'Ü': 'U', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U',
    '¿': '?', '¡': '!', 'º': 'o', 'ª': 'a', '€': 'EUR', 'ç': 'c', 'Ç': 'C', '·': '-' };

  function drawerKick(pin) { return [ESC, 0x70, String(pin) === '5' ? 1 : 0, 25, 250]; }

  function Builder(opts) {
    const o = Object.assign({ width: 48, plain: false }, opts || {});
    const out = [];
    const enc = (s) => {
      for (const ch of String(s == null ? '' : s)) {
        const c = ch.charCodeAt(0);
        if (c >= 32 && c < 127) out.push(c);
        else if (!o.plain && CP858[ch] != null) out.push(CP858[ch]);
        else if (PLAIN[ch]) for (const p of PLAIN[ch]) out.push(p.charCodeAt(0));
        else if (ch === '\n') out.push(10);
        else out.push(0x3f);
      }
    };
    const len = (s) => (o.plain ? [...String(s)].reduce((n, ch) => n + (PLAIN[ch] ? PLAIN[ch].length : 1), 0) : [...String(s)].length);
    const b = {
      bytes: out,
      raw(arr) { out.push(...arr); return b; },
      init() { out.push(ESC, 0x40); if (!o.plain) out.push(ESC, 0x74, 19); return b; },
      align(a) { out.push(ESC, 0x61, a === 'center' ? 1 : a === 'right' ? 2 : 0); return b; },
      bold(on) { out.push(ESC, 0x45, on ? 1 : 0); return b; },
      size(big) { out.push(GS, 0x21, big ? 0x11 : 0x00); return b; },
      text(s) { enc(s); return b; },
      line(s = '') { enc(s); out.push(10); return b; },
      // Una línea con texto a la izquierda y a la derecha; si no cabe, el texto largo baja.
      lr(l, r, w) {
        const W = w || o.width; l = String(l); r = String(r);
        if (len(l) + len(r) + 1 > W) { b.line(l); return b.line(' '.repeat(Math.max(0, W - len(r))) + r); }
        return b.line(l + ' '.repeat(W - len(l) - len(r)) + r);
      },
      sep(ch = '-') { return b.line(ch.repeat(o.width)); },
      feed(n = 1) { out.push(ESC, 0x64, n); return b; },
      cut() { out.push(GS, 0x56, 66, 0); return b; },
      drawer(pin) { out.push(...drawerKick(pin)); return b; },
      width: o.width,
    };
    return b;
  }

  function toBase64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.slice(i, i + 4096));
    return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64');
  }
  // La app RawBT (Google Play) recibe los bytes y los manda a la impresora (interna, USB, Bluetooth o red).
  function rawbtUrl(bytes) { return 'intent:base64,' + toBase64(bytes) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; }

  const api = { Builder, drawerKick, toBase64, rawbtUrl, CP858 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ESCPOS = api;
})(typeof self !== 'undefined' ? self : this);
