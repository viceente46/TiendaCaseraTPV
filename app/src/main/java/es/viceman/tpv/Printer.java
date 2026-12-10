package es.viceman.tpv;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.Build;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.Charset;

/** Envía bytes ESC/POS a la impresora por serie, USB o red. Devuelve "ok" o el error. */
public final class Printer {
    public static final String ACTION_USB = "es.viceman.tpv.USB_PERMISSION";
    private static final Object LOCK = new Object();

    public static String send(Context c, byte[] data) {
        String m = Prefs.mode(c);
        synchronized (LOCK) {
            if (Prefs.SERIAL.equals(m)) return serial(Prefs.serialPath(c), Prefs.baud(c), Prefs.rtscts(c), data);
            if (Prefs.USB.equals(m)) return usb(c, Prefs.usbKey(c), data);
            if (Prefs.NET.equals(m)) return net(Prefs.ip(c), Prefs.port(c), data);
        }
        return "No hay impresora elegida. En Ajustes pulsa «Buscar impresora».";
    }

    public static String serial(String path, int baud, boolean rtscts, byte[] data) {
        try {
            String e = SerialPort.write(path, baud, rtscts, data, 6000);
            return e == null ? "ok" : e;
        } catch (Throwable t) {
            return "Error en " + path + ": " + t.getMessage();
        }
    }

    public static String net(String ip, int port, byte[] data) {
        Socket s = new Socket();
        try {
            s.connect(new InetSocketAddress(ip, port), 3000);
            s.setSoTimeout(5000);
            OutputStream o = s.getOutputStream();
            o.write(data);
            o.flush();
            return "ok";
        } catch (Exception e) {
            return "No conecta con " + ip + ":" + port + " (" + e.getMessage() + ")";
        } finally {
            try { s.close(); } catch (Exception ignored) { }
        }
    }

    public static String key(UsbDevice d) {
        return String.format("%04x:%04x", d.getVendorId(), d.getProductId());
    }

    public static UsbDevice findUsb(Context c, String key) {
        UsbManager um = (UsbManager) c.getSystemService(Context.USB_SERVICE);
        if (um == null) return null;
        for (UsbDevice d : um.getDeviceList().values()) if (key(d).equals(key)) return d;
        return null;
    }

    /** Pide permiso para usar el dispositivo USB (Android muestra un aviso). */
    public static void askUsb(Context c, UsbDevice d) {
        UsbManager um = (UsbManager) c.getSystemService(Context.USB_SERVICE);
        int flags = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
        Intent i = new Intent(ACTION_USB).setPackage(c.getPackageName());
        um.requestPermission(d, PendingIntent.getBroadcast(c, 0, i, flags));
    }

    public static String usb(Context c, String key, byte[] data) {
        UsbManager um = (UsbManager) c.getSystemService(Context.USB_SERVICE);
        UsbDevice d = findUsb(c, key);
        if (um == null || d == null) return "No se encuentra la impresora USB " + key;
        if (!um.hasPermission(d)) {
            askUsb(c, d);
            return "Acepta el permiso USB en la pantalla y vuelve a probar";
        }
        UsbInterface intf = null;
        UsbEndpoint out = null;
        for (int i = 0; i < d.getInterfaceCount() && out == null; i++) {
            UsbInterface it = d.getInterface(i);
            for (int j = 0; j < it.getEndpointCount(); j++) {
                UsbEndpoint ep = it.getEndpoint(j);
                if (ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK && ep.getDirection() == UsbConstants.USB_DIR_OUT) {
                    intf = it;
                    out = ep;
                    break;
                }
            }
        }
        if (out == null) return "Ese USB no parece una impresora";
        UsbDeviceConnection con = um.openDevice(d);
        if (con == null) return "No se pudo abrir el USB";
        try {
            if (!con.claimInterface(intf, true)) return "El USB está ocupado por otra app";
            int off = 0;
            while (off < data.length) {
                int n = Math.min(4096, data.length - off);
                byte[] chunk = new byte[n];
                System.arraycopy(data, off, chunk, 0, n);
                int w = con.bulkTransfer(out, chunk, n, 5000);
                if (w <= 0) return "La impresora USB no recibe";
                off += w;
            }
            return "ok";
        } finally {
            try { con.releaseInterface(intf); } catch (Exception ignored) { }
            con.close();
        }
    }

    /** Ticket corto para las pruebas: texto, avance y corte. */
    public static byte[] testTicket(String text) {
        byte[] t = ("\u001b@" + "\n" + text + "\n\n\n\n\n").getBytes(Charset.forName("US-ASCII"));
        byte[] cut = {0x1d, 0x56, 0x42, 0x00};
        byte[] all = new byte[t.length + cut.length];
        System.arraycopy(t, 0, all, 0, t.length);
        System.arraycopy(cut, 0, all, t.length, cut.length);
        return all;
    }

    /** Orden de abrir cajón (pin 2 o 5). */
    public static byte[] drawer(int pin) {
        return new byte[]{0x1b, 0x40, 0x1b, 0x70, (byte) (pin == 5 ? 1 : 0), 25, (byte) 250};
    }

    private Printer() { }
}
