package es.viceman.tpv;

import android.content.Context;
import android.content.SharedPreferences;

/** Impresora elegida en la pantalla «Buscar impresora». */
public final class Prefs {
    public static final String SERIAL = "serie", USB = "usb", NET = "red";

    public static SharedPreferences get(Context c) {
        return c.getSharedPreferences("impresora", Context.MODE_PRIVATE);
    }

    public static String mode(Context c) { return get(c).getString("mode", ""); }
    public static String serialPath(Context c) { return get(c).getString("serialPath", ""); }
    public static int baud(Context c) { return get(c).getInt("baud", 115200); }
    public static boolean rtscts(Context c) { return get(c).getBoolean("rtscts", false); }
    public static String usbKey(Context c) { return get(c).getString("usbKey", ""); }
    public static String ip(Context c) { return get(c).getString("ip", "192.168.1.211"); }
    public static int port(Context c) { return get(c).getInt("port", 9100); }

    public static void useSerial(Context c, String path, int baud, boolean rtscts) {
        get(c).edit().putString("mode", SERIAL).putString("serialPath", path)
                .putInt("baud", baud).putBoolean("rtscts", rtscts).apply();
    }

    public static void useUsb(Context c, String key) {
        get(c).edit().putString("mode", USB).putString("usbKey", key).apply();
    }

    public static void useNet(Context c, String ip, int port) {
        get(c).edit().putString("mode", NET).putString("ip", ip).putInt("port", port).apply();
    }

    public static String describe(Context c) {
        String m = mode(c);
        if (SERIAL.equals(m)) return "Puerto serie " + serialPath(c) + " a " + baud(c) + (rtscts(c) ? " (RTS/CTS)" : "");
        if (USB.equals(m)) return "USB " + usbKey(c);
        if (NET.equals(m)) return "Red " + ip(c) + ":" + port(c);
        return "Sin elegir";
    }

    private Prefs() { }
}
