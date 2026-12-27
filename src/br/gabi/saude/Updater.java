// /home/user/app-saude/src/br/gabi/saude/Updater.java
package br.gabi.saude;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Atualização dentro do app: lê um arquivo de versão (JSON) num endereço https,
 * baixa o APK novo e abre a tela do Android para confirmar a instalação.
 * Como todas as versões são assinadas com a mesma chave, o Android instala por cima
 * e os dados continuam no celular.
 */
public class Updater {
    static final int FLAG_MUTABLE = 0x02000000; // PendingIntent.FLAG_MUTABLE (API 31)

    static HttpURLConnection open(String url) throws Exception {
        String u = url;
        for (int i = 0; i < 6; i++) { // segue redirecionamentos (o GitHub usa vários)
            if (!u.startsWith("https://")) throw new Exception("endereço precisa ser https");
            HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "JabuSaude-Android");
            c.setRequestProperty("Cache-Control", "no-cache");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new Exception("redirecionamento sem destino");
                u = new URL(new URL(u), loc).toString();
                continue;
            }
            if (code != 200) throw new Exception("resposta " + code);
            return c;
        }
        throw new Exception("redirecionamentos demais");
    }

    /** Baixa o texto do arquivo de versão. */
    static String fetchText(String url) throws Exception {
        HttpURLConnection c = open(url);
        InputStream in = c.getInputStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            out.write(buf, 0, n);
            total += n;
            if (total > 2000000) break;
        }
        in.close();
        c.disconnect();
        return out.toString("UTF-8");
    }

    /** O Android 8+ pede que a pessoa permita "instalar apps desconhecidos" para este app. */
    static boolean canInstall(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return true;
        try {
            return (Boolean) ctx.getPackageManager().getClass().getMethod("canRequestPackageInstalls").invoke(ctx.getPackageManager());
        } catch (Exception e) {
            return true;
        }
    }

    static void openInstallPermissionScreen(Context ctx) {
        Intent i;
        if (Build.VERSION.SDK_INT >= 26) {
            i = new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + ctx.getPackageName()));
        } else {
            i = new Intent(Settings.ACTION_SECURITY_SETTINGS);
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(i);
    }

    public interface Progress { void update(int percent, String status); }

    /** Baixa o APK direto para uma sessão de instalação do Android e pede a confirmação. */
    static void downloadAndInstall(Context ctx, String apkUrl, Progress p) throws Exception {
        PackageInstaller pi = ctx.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(ctx.getPackageName());
        int sid = pi.createSession(params);
        PackageInstaller.Session s = pi.openSession(sid);
        try {
            HttpURLConnection c = open(apkUrl);
            long len = c.getContentLength();
            InputStream in = c.getInputStream();
            OutputStream out = s.openWrite("app.apk", 0, len > 0 ? len : -1);
            byte[] buf = new byte[65536];
            long done = 0;
            int n, last = -1;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                done += n;
                int pct = len > 0 ? (int) (done * 100 / len) : -1;
                if (pct != last) { last = pct; p.update(pct, "baixando"); }
            }
            s.fsync(out);
            out.close();
            in.close();
            c.disconnect();
            p.update(100, "instalando");
            Intent cb = new Intent(ctx, UpdateReceiver.class);
            PendingIntent pend = PendingIntent.getBroadcast(ctx, sid, cb, PendingIntent.FLAG_UPDATE_CURRENT | FLAG_MUTABLE);
            s.commit(pend.getIntentSender());
            s.close();
        } catch (Exception e) {
            s.abandon();
            throw e;
        }
    }
}
