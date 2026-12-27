// /home/user/app-saude/src/br/gabi/saude/MainActivity.java
package br.gabi.saude;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Tela única do app: mostra a interface (HTML/JS dentro do APK) num WebView. */
public class MainActivity extends Activity {
    private WebView web;
    static MainActivity current;

    /** Envia para a interface o andamento da atualização. */
    static void report(final String status, final String detail) {
        final MainActivity a = current;
        if (a == null || a.web == null) return;
        a.runOnUiThread(new Runnable() {
            public void run() {
                a.web.evaluateJavascript("window.onUpdateStatus && window.onUpdateStatus(" + Bridge.q(status) + "," + Bridge.q(detail) + ")", null);
            }
        });
    }

    /** Executa uma função JS com dois textos como argumentos. */
    void callJs2(final String fn, final String a, final String b) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (web != null) web.evaluateJavascript("window." + fn + " && window." + fn + "(" + Bridge.q(a) + "," + Bridge.q(b) + ")", null);
            }
        });
    }

    /** Executa uma função JS com um texto como argumento. */
    void callJs(final String fn, final String arg) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (web != null) web.evaluateJavascript("window." + fn + " && window." + fn + "(" + Bridge.q(arg) + ")", null);
            }
        });
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        current = this;
        Notifier.ensureChannel(this);

        web = new WebView(this);
        web.setBackgroundColor(0xFFFFF8F4);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("file:///android_asset/")) return false;
                // links externos (fontes, etc.) abrem no navegador do celular
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(this), "Android");
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("file:///android_asset/www/index.html");
        setContentView(web);
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
    }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
        super.onDestroy();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.appResume && window.appResume()", null);
    }

    /** O botão voltar fecha janelas abertas no app antes de sair. */
    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.appBack ? String(window.appBack()) : 'false'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (v == null || !v.contains("true")) MainActivity.super.onBackPressed();
            }
        });
    }

    /** Pede a permissão de notificações (Android 13+). */
    void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 7);
        }
    }
}
