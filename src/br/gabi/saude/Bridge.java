// /home/user/app-saude/src/br/gabi/saude/Bridge.java
package br.gabi.saude;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;

/** Funções nativas que a interface chama pelo objeto window.Android. */
public class Bridge {
    private final MainActivity act;

    Bridge(MainActivity act) { this.act = act; }

    @JavascriptInterface
    public void schedule(int id, double atMillis, String title, String body) {
        Notifier.schedule(act.getApplicationContext(), id, (long) atMillis, title, body);
    }

    @JavascriptInterface
    public void cancel(int id) {
        Notifier.cancel(act.getApplicationContext(), id);
    }

    @JavascriptInterface
    public void cancelAll() {
        Notifier.cancelAll(act.getApplicationContext());
    }

    @JavascriptInterface
    public boolean notificationsAllowed() {
        if (Build.VERSION.SDK_INT >= 33) {
            return act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    @JavascriptInterface
    public void askNotifications() {
        act.runOnUiThread(new Runnable() {
            public void run() { act.askNotificationPermission(); }
        });
    }

    @JavascriptInterface
    public void testNotification() {
        Notifier.show(act.getApplicationContext(), 999999, "Teste do lembrete", "Assim seus lembretes de remédio vão aparecer.");
    }

    /** Texto como literal JSON seguro para passar ao JS. */
    static String q(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder("\"");
        for (char ch : s.toCharArray()) {
            if (ch == '"' || ch == '\\') b.append('\\').append(ch);
            else if (ch < 0x20 || ch == 0x2028 || ch == 0x2029 || ch == '<' || ch == '>') b.append(String.format("\\u%04x", (int) ch));
            else b.append(ch);
        }
        return b.append('"').toString();
    }

    @JavascriptInterface
    public int versionCode() {
        try {
            PackageInfo pi = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            return pi.versionCode;
        } catch (Exception e) { return 0; }
    }

    @JavascriptInterface
    public String versionName() {
        try {
            return act.getPackageManager().getPackageInfo(act.getPackageName(), 0).versionName;
        } catch (Exception e) { return ""; }
    }

    /** Lê o arquivo de versão em segundo plano; responde em window.onUpdateInfo(texto). */
    @JavascriptInterface
    public void checkUpdate(final String url) {
        new Thread(new Runnable() {
            public void run() {
                try { act.callJs("onUpdateInfo", Updater.fetchText(url)); }
                catch (Exception e) { act.callJs("onUpdateInfo", "ERRO:" + e.getMessage()); }
            }
        }).start();
    }

    /** GET https genérico; responde em window.onHttp(id, texto) ou "ERRO:...". */
    @JavascriptInterface
    public void httpGet(final String reqId, final String url) {
        new Thread(new Runnable() {
            public void run() {
                String r;
                try { r = Updater.fetchText(url); } catch (Exception e) { r = "ERRO:" + e.getMessage(); }
                act.callJs2("onHttp", reqId, r);
            }
        }).start();
    }

    @JavascriptInterface
    public boolean canInstall() { return Updater.canInstall(act); }

    @JavascriptInterface
    public void openInstallPermission() { Updater.openInstallPermissionScreen(act); }

    /** Baixa o APK novo e abre o instalador do Android; o andamento chega em window.onUpdateStatus. */
    @JavascriptInterface
    public void installUpdate(final String apkUrl) {
        new Thread(new Runnable() {
            public void run() {
                try {
                    Updater.download(act.getApplicationContext(), apkUrl, new Updater.Progress() {
                        public void update(int pct) { MainActivity.report("baixando", String.valueOf(pct)); }
                    });
                    act.runOnUiThread(new Runnable() {
                        public void run() {
                            try {
                                Updater.launchInstaller(act);
                                MainActivity.report("abrindo", "");
                            } catch (Exception e) {
                                MainActivity.report("erro", "não consegui abrir o instalador (" + e.getMessage() + ")");
                            }
                        }
                    });
                } catch (Exception e) {
                    MainActivity.report("erro", String.valueOf(e.getMessage()));
                }
            }
        }).start();
    }

    /** Pinta a barra de status e a de navegação com a cor de fundo da paleta escolhida. */
    @JavascriptInterface
    public void setBarColor(final String hex) {
        act.runOnUiThread(new Runnable() {
            public void run() {
                try {
                    int c = android.graphics.Color.parseColor(hex);
                    act.getWindow().setStatusBarColor(c);
                    act.getWindow().setNavigationBarColor(c);
                    act.getWindow().getDecorView().setBackgroundColor(c);
                } catch (Exception e) { }
            }
        });
    }

    /** Abre um endereço https no navegador do celular (plano B da atualização). */
    @JavascriptInterface
    public void openUrl(final String url) {
        if (url == null || !url.startsWith("https://")) return;
        act.runOnUiThread(new Runnable() {
            public void run() {
                try { act.startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))); } catch (Exception e) { }
            }
        });
    }

    /** Abre o menu de compartilhar do Android com um texto (backup dos dados). */
    @JavascriptInterface
    public void share(final String subject, final String text) {
        act.runOnUiThread(new Runnable() {
            public void run() {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, subject);
                i.putExtra(Intent.EXTRA_TEXT, text);
                act.startActivity(Intent.createChooser(i, subject));
            }
        });
    }
}
