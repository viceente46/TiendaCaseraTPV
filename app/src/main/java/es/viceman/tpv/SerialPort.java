package es.viceman.tpv;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Puertos serie del terminal (donde suelen ir las impresoras de los TPV). */
public final class SerialPort {
    static { System.loadLibrary("serial_port"); }

    /** Devuelve null si se envió bien, o el texto del error. */
    public static native String write(String path, int baud, boolean rtscts, byte[] data, int timeoutMs);

    private static final String[] PREFIXES = {
            "ttyS", "ttyMT", "ttyHS", "ttyHSL", "ttyMSM", "ttyUSB", "ttyACM", "ttyAMA",
            "ttyO", "ttySAC", "ttyFIQ", "ttyGS", "ttyWCH", "ttyXR", "ttysWK", "ttyGD", "ttyAS"
    };

    public static List<File> list() {
        List<File> out = new ArrayList<File>();
        File[] all = new File("/dev").listFiles();
        if (all == null) {
            // Si no se puede listar /dev, probamos los nombres más habituales.
            for (int i = 0; i < 8; i++) {
                File f = new File("/dev/ttyS" + i);
                if (f.exists()) out.add(f);
            }
            return out;
        }
        Arrays.sort(all);
        for (File f : all) {
            String n = f.getName();
            for (String p : PREFIXES) {
                if (n.startsWith(p) && n.length() > p.length() && Character.isDigit(n.charAt(p.length()))) {
                    out.add(f);
                    break;
                }
            }
        }
        return out;
    }

    private SerialPort() { }
}
