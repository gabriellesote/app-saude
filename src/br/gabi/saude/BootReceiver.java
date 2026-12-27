// /home/user/app-saude/src/br/gabi/saude/BootReceiver.java
package br.gabi.saude;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recria os lembretes quando o celular liga ou o app é atualizado. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Notifier.rescheduleAll(c);
    }
}
