/* Funciones que faltan en navegadores Android antiguos. Escrito en ES5. */
(function () {
  function def(o, k, f) { if (o && !o[k]) { try { Object.defineProperty(o, k, { value: f, configurable: true, writable: true }); } catch (e) { o[k] = f; } } }
  def(Object, 'assign', function (t) { for (var i = 1; i < arguments.length; i++) { var s = arguments[i]; if (s != null) for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) t[k] = s[k]; } return t; });
  def(Object, 'keys', function (o) { var r = []; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r.push(k); return r; });
  def(Object, 'entries', function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); });
  def(Object, 'values', function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
  def(Array.prototype, 'find', function (f, t) { for (var i = 0; i < this.length; i++) if (f.call(t, this[i], i, this)) return this[i]; });
  def(Array.prototype, 'findIndex', function (f, t) { for (var i = 0; i < this.length; i++) if (f.call(t, this[i], i, this)) return i; return -1; });
  def(Array.prototype, 'includes', function (x) { for (var i = 0; i < this.length; i++) if (this[i] === x || (x !== x && this[i] !== this[i])) return true; return false; });
  def(Array.prototype, 'flatMap', function (f, t) { var r = []; for (var i = 0; i < this.length; i++) { var v = f.call(t, this[i], i, this); if (Array.isArray(v)) r.push.apply(r, v); else r.push(v); } return r; });
  def(Array.prototype, 'fill', function (v) { for (var i = 0; i < this.length; i++) this[i] = v; return this; });
  def(Array, 'from', function (a, f) { var r = []; for (var i = 0; i < a.length; i++) r.push(f ? f(a[i], i) : a[i]); return r; });
  def(String.prototype, 'includes', function (s, p) { return this.indexOf(s, p || 0) !== -1; });
  def(String.prototype, 'startsWith', function (s, p) { p = p || 0; return this.substr(p, s.length) === s; });
  def(String.prototype, 'endsWith', function (s) { return this.slice(-s.length) === s; });
  def(String.prototype, 'repeat', function (n) { var r = ''; for (var i = 0; i < n; i++) r += this; return r; });
  def(String.prototype, 'padStart', function (n, c) { var s = String(this); c = c == null ? ' ' : String(c); while (s.length < n) s = c + s; return s.length > n ? s.slice(s.length - n) : s; });
  def(String.prototype, 'padEnd', function (n, c) { var s = String(this); c = c == null ? ' ' : String(c); while (s.length < n) s += c; return s.slice(0, n); });
  def(String.prototype, 'trim', function () { return this.replace(/^\s+|\s+$/g, ''); });
  if (window.NodeList) def(NodeList.prototype, 'forEach', Array.prototype.forEach);
  if (window.Element) {
    def(Element.prototype, 'matches', Element.prototype.webkitMatchesSelector || Element.prototype.msMatchesSelector);
    def(Element.prototype, 'closest', function (s) { var el = this; while (el && el.nodeType === 1) { if (el.matches(s)) return el; el = el.parentNode; } return null; });
  }
})();
