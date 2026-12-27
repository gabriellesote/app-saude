// /home/user/app-saude/src/br/gabi/saude/Notifier.java
package br.gabi.saude;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Map;

/** Agenda e mostra os lembretes de remédio. */
public class Notifier {
    static final String CHANNEL = "lembretes";
    static final String PREFS = "lembretes";
    static final int FLAG_IMMUTABLE = 0x04000000; // PendingIntent.FLAG_IMMUTABLE (API 23+)

    /** Cria o canal de notificações (Android 8+), por reflexão para compilar com a API 23. */
    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            Class<?> ch = Class.forName("android.app.NotificationChannel");
            Object channel = ch.getConstructor(String.class, CharSequence.class, int.class)
                    .newInstance(CHANNEL, "Lembretes de remédio", 4 /* IMPORTANCE_HIGH */);
            ch.getMethod("setDescription", String.class).invoke(channel, "Avisos da próxima dose");
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, channel);
        } catch (Exception e) { }
    }

    static PendingIntent alarmIntent(Context c, int id, String title, String body) {
        Intent i = new Intent(c, ReminderReceiver.class);
        i.putExtra("id", id);
        i.putExtra("title", title);
        i.putExtra("body", body);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | FLAG_IMMUTABLE);
    }

    static void schedule(Context c, int id, long at, String title, String body) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putString(String.valueOf(id), at + "\u0001" + title + "\u0001" + body).apply();
        setAlarm(c, id, at, title, body);
    }

    static void setAlarm(Context c, int id, long at, String title, String body) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = alarmIntent(c, id, title, body);
        try {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    static void cancel(Context c, int id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.cancel(alarmIntent(c, id, "", ""));
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(String.valueOf(id)).apply();
    }

    static void cancelAll(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        for (String k : p.getAll().keySet()) {
            try { cancel(c, Integer.parseInt(k)); } catch (NumberFormatException e) { }
        }
        p.edit().clear().apply();
    }

    /** Depois de reiniciar o celular, os alarmes somem: este método os recria. */
    static void rescheduleAll(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        for (Map.Entry<String, ?> e : p.getAll().entrySet()) {
            try {
                String[] parts = String.valueOf(e.getValue()).split("\u0001", 3);
                int id = Integer.parseInt(e.getKey());
                long at = Long.parseLong(parts[0]);
                if (at > now) setAlarm(c, id, at, parts[1], parts[2]);
                else if (now - at < 24L * 3600 * 1000) { show(c, id, parts[1], parts[2]); forget(c, id); }
                else forget(c, id);
            } catch (Exception ex) { }
        }
    }

    static void forget(Context c, int id) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(String.valueOf(id)).apply();
    }

    @SuppressWarnings("deprecation")
    static void show(Context c, int id, String title, String body) {
        ensureChannel(c);
        Notification.Builder b;
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, CHANNEL);
            } else {
                b = new Notification.Builder(c);
            }
        } catch (Exception e) {
            b = new Notification.Builder(c);
        }
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | FLAG_IMMUTABLE);
        b.setSmallIcon(R.drawable.ic_notif)
         .setContentTitle(title)
         .setContentText(body)
         .setStyle(new Notification.BigTextStyle().bigText(body))
         .setColor(0xFFF9876F)
         .setAutoCancel(true)
         .setPriority(Notification.PRIORITY_HIGH)
         .setDefaults(Notification.DEFAULT_ALL)
         .setContentIntent(pi);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(id, b.build()); } catch (SecurityException e) { }
    }
}
