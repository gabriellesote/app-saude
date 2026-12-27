// /home/user/app-saude/src/br/gabi/saude/Updater.java
package br.gabi.saude;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Atualização dentro do app: lê um arquivo de versão (JSON) num endereço https,
 * baixa o APK novo para a pasta do app e abre o instalador do próprio Android.
 * Como todas as versões são assinadas com a mesma chave, o Android instala por cima
 * e os dados continuam no celular.
 */
public class Updater {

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
            if (code != 200) throw new Exception("o servidor respondeu " + code);
            return c;
        }
        throw new Exception("redirecionamentos demais");
    }

    /** Baixa um texto curto (arquivo de versão, busca de alimentos). */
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
        try { ctx.startActivity(i); }
        catch (Exception e) {
            Intent j = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(j);
        }
    }

    public interface Progress { void update(int percent); }

    static File apkFile(Context ctx) {
        File dir = new File(ctx.getCacheDir(), "update");
        dir.mkdirs();
        return new File(dir, ApkProvider.NAME);
    }

    /** Baixa o APK e confere se é mesmo uma versão mais nova deste app. */
    static File download(Context ctx, String apkUrl, Progress p) throws Exception {
        File f = apkFile(ctx);
        File tmp = new File(f.getPath() + ".part");
        HttpURLConnection c = open(apkUrl);
        long len = c.getContentLength();
        InputStream in = c.getInputStream();
        OutputStream out = new FileOutputStream(tmp);
        byte[] buf = new byte[65536];
        long done = 0;
        int n, last = -1;
        try {
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                done += n;
                int pct = len > 0 ? (int) (done * 100 / len) : -1;
                if (pct != last) { last = pct; p.update(pct); }
            }
        } finally {
            out.close();
            in.close();
            c.disconnect();
        }
        if (len > 0 && done != len) throw new Exception("o download veio incompleto");
        PackageInfo info = ctx.getPackageManager().getPackageArchiveInfo(tmp.getPath(), 0);
        if (info == null) throw new Exception("o arquivo baixado não é um APK válido");
        if (!ctx.getPackageName().equals(info.packageName)) throw new Exception("o arquivo baixado é de outro app");
        PackageInfo mine = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
        if (info.versionCode <= mine.versionCode) throw new Exception("o arquivo baixado não é mais novo que o app instalado");
        if (f.exists()) f.delete();
        if (!tmp.renameTo(f)) throw new Exception("não consegui salvar o arquivo");
        f.setReadable(true, false);
        return f;
    }

    /** Abre a tela de instalação do Android para o APK baixado. */
    static void launchInstaller(Context ctx) {
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(ApkProvider.uri(), "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(i);
    }
}
