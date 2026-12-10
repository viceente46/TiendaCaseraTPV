package es.viceman.tpv;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Pantalla «Buscar impresora»: lista los puertos serie, los USB y la red,
 * deja probar cada uno (imprime un papel con su nombre) y guardar el que funcione.
 */
public class DiagActivity extends Activity {
    private static final int[] BAUDS = {115200, 9600, 19200, 38400, 57600};
    private static final int RED = Color.rgb(200, 16, 46);

    private LinearLayout root;
    private Spinner baudSpin;
    private CheckBox rtsBox;
    private EditText ipEdit, portEdit;
    private TextView current, log;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView sv = new ScrollView(this);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int p = dp(20);
        root.setPadding(p, p, p, p);
        sv.addView(root);
        setContentView(sv);
        build();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (current != null) current.setText("Impresora elegida ahora: " + Prefs.describe(this));
    }

    private void build() {
        root.removeAllViews();
        title("Buscar impresora", 26);
        text("Terminal: " + Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE
                + " (API " + Build.VERSION.SDK_INT + ")");
        current = text("Impresora elegida ahora: " + Prefs.describe(this));
        current.setTypeface(null, Typeface.BOLD);
        text("Pulsa «Probar» en cada opción y mira cuál saca un papel. Esa es la buena: pulsa «Usar esta».");

        log = text("");
        log.setTextColor(RED);

        // ---- Puertos serie ----
        title("1. Puertos serie (lo más probable)", 20);
        LinearLayout opts = row();
        TextView lb = new TextView(this);
        lb.setText("Velocidad: ");
        opts.addView(lb);
        baudSpin = new Spinner(this);
        String[] names = new String[BAUDS.length];
        for (int i = 0; i < BAUDS.length; i++) names[i] = String.valueOf(BAUDS[i]);
        baudSpin.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, names));
        int saved = Prefs.baud(this);
        for (int i = 0; i < BAUDS.length; i++) if (BAUDS[i] == saved) baudSpin.setSelection(i);
        opts.addView(baudSpin);
        rtsBox = new CheckBox(this);
        rtsBox.setText("Control de flujo RTS/CTS");
        rtsBox.setChecked(Prefs.rtscts(this));
        opts.addView(rtsBox);
        root.addView(opts);
        text("La hoja de la impresora dice 115200. Si nada imprime, marca RTS/CTS y prueba otra vez.");

        final List<File> ports = SerialPort.list();
        boolean anyLocked = false;
        if (ports.isEmpty()) text("No se encontró ningún puerto serie.");
        LinearLayout allRow = row();
        allRow.addView(button("Probar TODOS los puertos", new View.OnClickListener() {
            @Override
            public void onClick(View v) { testAllSerial(ports); }
        }));
        root.addView(allRow);
        for (final File f : ports) {
            boolean ok = f.canRead() && f.canWrite();
            if (!ok) anyLocked = true;
            LinearLayout r = row();
            TextView t = new TextView(this);
            t.setText(f.getAbsolutePath() + (ok ? "  · accesible" : "  · sin permiso"));
            t.setTextSize(17);
            t.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            r.addView(t);
            r.addView(button("Probar", new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    final String path = f.getAbsolutePath();
                    final int baud = baud();
                    final boolean rts = rtsBox.isChecked();
                    work("Probando " + path + "…", new Job() {
                        @Override
                        public String run() {
                            return Printer.serial(path, baud, rts, Printer.testTicket("PRUEBA TPV VICEMAN\nPuerto: " + path + "\nVelocidad: " + baud));
                        }
                    });
                }
            }));
            r.addView(button("Usar esta", new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    Prefs.useSerial(DiagActivity.this, f.getAbsolutePath(), baud(), rtsBox.isChecked());
                    chosen();
                }
            }));
            root.addView(r);
        }
        if (anyLocked) {
            text("Algunos puertos no tienen permiso para apps normales. Si el terminal tiene acceso «root», este botón puede abrirlos:");
            LinearLayout r = row();
            r.addView(button("Intentar abrir permisos (root)", new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    work("Pidiendo permisos…", new Refresh() {
                        @Override
                        public String run() { return tryRoot(); }
                    });
                }
            }));
            root.addView(r);
        }

        // ---- USB ----
        title("2. Impresoras USB", 20);
        UsbManager um = (UsbManager) getSystemService(Context.USB_SERVICE);
        int count = 0;
        if (um != null) {
            for (final UsbDevice d : um.getDeviceList().values()) {
                count++;
                final String key = Printer.key(d);
                LinearLayout r = row();
                TextView t = new TextView(this);
                String name = Build.VERSION.SDK_INT >= 21 && d.getProductName() != null ? d.getProductName() : "Dispositivo";
                t.setText(name + " (" + key + ")" + (um.hasPermission(d) ? "" : " · falta permiso"));
                t.setTextSize(17);
                t.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
                r.addView(t);
                r.addView(button("Probar", new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        work("Probando USB " + key + "…", new Job() {
                            @Override
                            public String run() { return Printer.usb(DiagActivity.this, key, Printer.testTicket("PRUEBA TPV VICEMAN\nUSB " + key)); }
                        });
                    }
                }));
                r.addView(button("Usar esta", new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        Prefs.useUsb(DiagActivity.this, key);
                        chosen();
                    }
                }));
                root.addView(r);
            }
        }
        if (count == 0) text("No hay dispositivos USB conectados.");

        // ---- Red ----
        title("3. Impresora en red", 20);
        LinearLayout nr = row();
        ipEdit = new EditText(this);
        ipEdit.setText(Prefs.ip(this));
        ipEdit.setInputType(InputType.TYPE_CLASS_TEXT);
        ipEdit.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 2));
        nr.addView(ipEdit);
        portEdit = new EditText(this);
        portEdit.setText(String.valueOf(Prefs.port(this)));
        portEdit.setInputType(InputType.TYPE_CLASS_NUMBER);
        portEdit.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        nr.addView(portEdit);
        root.addView(nr);
        LinearLayout nb = row();
        nb.addView(button("Probar", new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                final String ip = ipEdit.getText().toString().trim();
                final int port = portNum();
                work("Conectando con " + ip + "…", new Job() {
                    @Override
                    public String run() { return Printer.net(ip, port, Printer.testTicket("PRUEBA TPV VICEMAN\nRed " + ip)); }
                });
            }
        }));
        nb.addView(button("Usar esta", new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Prefs.useNet(DiagActivity.this, ipEdit.getText().toString().trim(), portNum());
                chosen();
            }
        }));
        root.addView(nb);

        // ---- Cajón ----
        title("Cajón", 20);
        text("Con la impresora ya elegida, prueba a abrir el cajón:");
        LinearLayout cr = row();
        cr.addView(button("Abrir cajón (pin 2)", new View.OnClickListener() {
            @Override
            public void onClick(View v) { drawerTest(2); }
        }));
        cr.addView(button("Abrir cajón (pin 5)", new View.OnClickListener() {
            @Override
            public void onClick(View v) { drawerTest(5); }
        }));
        root.addView(cr);
        text("El pin que abra es el que hay que poner en Ajustes del TPV.");

        LinearLayout end = row();
        end.addView(button("Volver al TPV", new View.OnClickListener() {
            @Override
            public void onClick(View v) { finish(); }
        }));
        root.addView(end);
    }

    private void drawerTest(final int pin) {
        work("Abriendo cajón (pin " + pin + ")…", new Job() {
            @Override
            public String run() { return Printer.send(DiagActivity.this, Printer.drawer(pin)); }
        });
    }

    private void testAllSerial(final List<File> ports) {
        final int baud = baud();
        final boolean rts = rtsBox.isChecked();
        work("Probando todos los puertos…", new Job() {
            @Override
            public String run() {
                StringBuilder sb = new StringBuilder();
                for (File f : ports) {
                    String path = f.getAbsolutePath();
                    String r = Printer.serial(path, baud, rts, Printer.testTicket("PRUEBA TPV VICEMAN\nPuerto: " + path + "\nVelocidad: " + baud));
                    sb.append(path).append(": ").append("ok".equals(r) ? "enviado" : r).append('\n');
                }
                sb.append("\nEl puerto bueno es el que salga impreso en el papel.");
                return sb.toString();
            }
        });
    }

    private String tryRoot() {
        try {
            Process pr = Runtime.getRuntime().exec(new String[]{"su", "-c", "chmod 666 /dev/tty*"});
            boolean done = waitFor(pr, 10);
            if (!done) {
                pr.destroy();
                return "Sin respuesta: el terminal no tiene root.";
            }
            return pr.exitValue() == 0 ? "ok" : "El terminal no dio permiso (sin root).";
        } catch (Exception e) {
            return "El terminal no tiene root.";
        }
    }

    private static boolean waitFor(Process p, int seconds) throws InterruptedException {
        if (Build.VERSION.SDK_INT >= 26) return p.waitFor(seconds, TimeUnit.SECONDS);
        long end = System.currentTimeMillis() + seconds * 1000L;
        while (System.currentTimeMillis() < end) {
            try {
                p.exitValue();
                return true;
            } catch (IllegalThreadStateException running) {
                Thread.sleep(200);
            }
        }
        return false;
    }

    // ---------- utilidades ----------

    private interface Job { String run(); }

    /** Trabajo que, al acabar, vuelve a dibujar la pantalla (por ejemplo tras cambiar permisos). */
    private abstract static class Refresh implements Job { }

    private void work(String msg, final Job job) {
        log.setText(msg);
        new Thread(new Runnable() {
            @Override
            public void run() {
                final String r = job.run();
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (job instanceof Refresh) build();
                        log.setText("ok".equals(r) ? "Enviado. ¿Ha salido papel / se ha abierto?" : r);
                    }
                });
            }
        }).start();
    }

    private void chosen() {
        Toast.makeText(this, "Guardado: " + Prefs.describe(this), Toast.LENGTH_LONG).show();
        current.setText("Impresora elegida ahora: " + Prefs.describe(this));
    }

    private int baud() { return BAUDS[Math.max(0, baudSpin.getSelectedItemPosition())]; }

    private int portNum() {
        try { return Integer.parseInt(portEdit.getText().toString().trim()); } catch (Exception e) { return 9100; }
    }

    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    private TextView title(String s, int size) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTypeface(null, Typeface.BOLD);
        t.setTextColor(Color.BLACK);
        t.setPadding(0, dp(18), 0, dp(6));
        root.addView(t);
        return t;
    }

    private TextView text(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(16);
        t.setTextColor(Color.DKGRAY);
        t.setPadding(0, dp(4), 0, dp(4));
        root.addView(t);
        return t;
    }

    private LinearLayout row() {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        r.setPadding(0, dp(4), 0, dp(4));
        return r;
    }

    private Button button(String s, View.OnClickListener l) {
        Button btn = new Button(this);
        btn.setText(s);
        btn.setAllCaps(false);
        btn.setOnClickListener(l);
        return btn;
    }
}
