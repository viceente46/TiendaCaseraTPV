// Convierte src/app.js y src/escpos.js a JavaScript antiguo (ES5) para que
// funcionen en navegadores Android viejos. Uso: node build.js
const fs = require('fs');
let ts; try { ts = require('typescript'); } catch (e) { ts = require('/opt/npm-tools/node_modules/typescript'); }
const opts = { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.CommonJS, downlevelIteration: true, allowJs: true,
  lib: ['es2019', 'dom'], removeComments: false, ignoreDeprecations: '6.0', noEmitHelpers: false, importHelpers: false };
for (const [src, out] of [['src/app.js', 'app.js'], ['src/escpos.js', 'escpos.js']]) {
  const r = ts.transpileModule(fs.readFileSync(src, 'utf8'), { compilerOptions: opts, fileName: src, reportDiagnostics: true });
  if (r.diagnostics && r.diagnostics.length) { console.error(src, r.diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))); process.exit(1); }
  fs.writeFileSync(out, r.outputText.replace(/^"use strict";\n/, ''));
  console.log(src, '->', out, r.outputText.length, 'bytes');
}
