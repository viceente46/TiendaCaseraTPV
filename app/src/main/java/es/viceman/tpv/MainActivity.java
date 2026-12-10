package es.viceman.tpv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.Charset;

/** Muestra el TPV a pantalla completa y le da acceso a la impresora del terminal. */
public class MainActivity extends Activity {
    static final String URL = "https://viceente46.github.io/TiendaCaseraTPV/";
    private static final int PICK_FILE = 7;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private long lastBack;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(online() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK);

        web.addJavascriptInterface(new Bridge(this), "TPVNative");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                // Sin internet: se abre la última copia guardada.
                if (failingUrl != null && failingUrl.startsWith(URL)
                        && v.getSettings().getCacheMode() != WebSettings.LOAD_CACHE_ELSE_NETWORK) {
                    v.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
                    v.loadUrl(URL);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Elegir copia de seguridad"), PICK_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (b != null) web.restoreState(b);
        else web.loadUrl(URL);
    }

    private boolean online() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo();
        return n != null && n.isConnected();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideBars();
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 19) {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == PICK_FILE && fileCallback != null) {
            Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
            fileCallback.onReceiveValue(u == null ? null : new Uri[]{u});
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        // Evita salir del TPV sin querer: hay que pulsar atrás dos veces.
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) {
            super.onBackPressed();
        } else {
            lastBack = now;
            Toast.makeText(this, "Pulsa atrás otra vez para salir del TPV", Toast.LENGTH_SHORT).show();
        }
    }

    /** Funciones que el TPV (JavaScript) puede llamar como window.TPVNative. */
    static class Bridge {
        private final Activity act;

        Bridge(Activity a) { act = a; }

        @JavascriptInterface
        public String print(String base64) {
            try {
                return Printer.send(act, Base64.decode(base64, Base64.DEFAULT));
            } catch (Throwable t) {
                return "Error: " + t.getMessage();
            }
        }

        @JavascriptInterface
        public String status() { return Prefs.describe(act); }

        @JavascriptInterface
        public void openDiag() {
            act.runOnUiThread(new Runnable() {
                @Override
                public void run() { act.startActivity(new Intent(act, DiagActivity.class)); }
            });
        }

        /** Guarda la copia de seguridad en la carpeta Descargas. */
        @JavascriptInterface
        public String saveFile(String name, String text) {
            try {
                byte[] bytes = text.getBytes(Charset.forName("UTF-8"));
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri u = act.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) return "No se pudo crear el archivo";
                    OutputStream o = act.getContentResolver().openOutputStream(u);
                    if (o == null) return "No se pudo crear el archivo";
                    o.write(bytes);
                    o.close();
                } else {
                    File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    File f = new File(dir, name);
                    try {
                        dir.mkdirs();
                        FileOutputStream o = new FileOutputStream(f);
                        o.write(bytes);
                        o.close();
                    } catch (Exception noPermission) {
                        // Sin permiso de almacenamiento: carpeta propia de la app.
                        File own = act.getExternalFilesDir(null);
                        if (own == null) own = act.getFilesDir();
                        f = new File(own, name);
                        FileOutputStream o = new FileOutputStream(f);
                        o.write(bytes);
                        o.close();
                    }
                    return "ok:" + f.getAbsolutePath();
                }
                return "ok:Descargas/" + name;
            } catch (Exception e) {
                return "Error: " + e.getMessage();
            }
        }
    }
}
