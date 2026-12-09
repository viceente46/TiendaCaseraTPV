'use strict';
/**
 * Apertura del cajón portamonedas.
 *
 * El cajón va enchufado a la impresora de tickets (clavija RJ11/RJ12 marcada "DK" o "Drawer").
 * Para abrirlo se manda a la impresora el comando ESC/POS "ESC p": un pulso eléctrico
 * por el conector del cajón. Casi todas las impresoras térmicas (Epson, Xprinter, Approx,
 * PcCom, Premier…) lo entienden.
 *
 * En Windows se envía en modo RAW a través del spooler (winspool.drv), con la misma
 * impresora que se elige en Ajustes: no hace falta compartirla ni instalar nada más.
 *
 * Regla de oro: abrir el cajón NUNCA puede impedir cobrar. Si falla, se avisa y ya.
 */
const { execFile } = require('child_process');

/**
 * ESC p m t1 t2
 *   m  = conector: 0 → pin 2 (el habitual), 1 → pin 5 (segundo cajón)
 *   t1 = tiempo de pulso encendido (×2 ms) → 25 = 50 ms
 *   t2 = tiempo de pulso apagado   (×2 ms) → 250 = 500 ms
 */
function drawerCommand(pin = '2') {
  const m = String(pin) === '5' ? 1 : 0;
  return Buffer.from([0x1b, 0x70, m, 25, 250]);
}

// Script de PowerShell: compila una pequeña clase que habla con el spooler de Windows.
// La impresora y los bytes llegan por variables de entorno (nunca dentro del texto del script).
const PS_SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class TpvRawPrinter {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFO { public string pDocName; public string pOutputFile; public string pDataType; }
  [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool OpenPrinter(string name, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)] public static extern int StartDocPrinter(IntPtr h, int level, DOCINFO di);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int written);
  public static void Send(string name, byte[] data) {
    IntPtr h;
    if (!OpenPrinter(name, out h, IntPtr.Zero)) throw new Exception("No se encuentra la impresora: " + name);
    try {
      DOCINFO di = new DOCINFO(); di.pDocName = "Abrir cajon"; di.pDataType = "RAW";
      if (StartDocPrinter(h, 1, di) == 0) throw new Exception("La impresora no acepta la orden");
      try {
        StartPagePrinter(h);
        int w;
        if (!WritePrinter(h, data, data.Length, out w)) throw new Exception("No se pudo enviar la orden a la impresora");
        EndPagePrinter(h);
      } finally { EndDocPrinter(h); }
    } finally { ClosePrinter(h); }
  }
}
"@
$name = $env:TPV_PRINTER
if (-not $name) { $name = (Get-CimInstance Win32_Printer -Filter "Default=TRUE").Name }
if (-not $name) { throw "No hay impresora elegida ni impresora predeterminada" }
[TpvRawPrinter]::Send($name, [Convert]::FromBase64String($env:TPV_BYTES))
`;

/**
 * Abre el cajón. printerName vacío = impresora predeterminada de Windows.
 * Devuelve una promesa que se resuelve al enviar la orden (o falla con un mensaje en español).
 */
function openDrawer(printerName, pin, { platform = process.platform, run = execFile, timeoutMs = 15000 } = {}) {
  if (platform !== 'win32') return Promise.reject(new Error('Abrir el cajón sólo funciona en el ordenador de la tienda (Windows)'));
  const bytes = drawerCommand(pin).toString('base64');
  const encoded = Buffer.from(PS_SCRIPT, 'utf16le').toString('base64');
  return new Promise((resolve, reject) => {
    run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {
      windowsHide: true,
      timeout: timeoutMs,
      env: { ...process.env, TPV_PRINTER: printerName || '', TPV_BYTES: bytes },
    }, (err, _stdout, stderr) => {
      if (!err) { resolve(true); return; }
      const detail = String(stderr || err.message || '').split('\n').map((s) => s.trim()).find((s) => s && !s.startsWith('At line')) || '';
      reject(new Error(`No se pudo abrir el cajón${detail ? `: ${detail}` : ''}. Comprueba que el cajón está enchufado a la impresora.`));
    });
  });
}

/** ¿Hay que abrir el cajón tras esta venta? mode: efectivo | siempre | nunca */
function shouldOpenAfterSale(mode, paymentMethod) {
  if (mode === 'siempre') return true;
  if (mode === 'nunca') return false;
  return paymentMethod === 'efectivo';
}

module.exports = { drawerCommand, openDrawer, shouldOpenAfterSale, PS_SCRIPT };
