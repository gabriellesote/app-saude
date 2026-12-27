// /home/user/app-saude/src/br/gabi/saude/ReminderReceiver.java
package br.gabi.saude;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recebe o alarme na hora marcada e mostra a notificação. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int id = i.getIntExtra("id", 0);
        Notifier.show(c, id, i.getStringExtra("title"), i.getStringExtra("body"));
        Notifier.forget(c, id);
    }
}
