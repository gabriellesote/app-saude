// /home/user/app-saude/src/br/gabi/saude/UpdateReceiver.java
package br.gabi.saude;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Recebe o andamento da instalação e abre a tela "Atualizar?" do Android. */
public class UpdateReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { c.startActivity(confirm); } catch (Exception e) { MainActivity.report("erro", "Não consegui abrir a tela de instalação."); }
            }
        } else if (status == PackageInstaller.STATUS_SUCCESS) {
            MainActivity.report("ok", "");
        } else {
            String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            MainActivity.report(status == PackageInstaller.STATUS_FAILURE_ABORTED ? "cancelado" : "erro", msg == null ? "" : msg);
        }
    }
}
