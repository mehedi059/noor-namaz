package com.mehedi.noornamaz;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;
import androidx.core.content.ContextCompat;

public class AdhanReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        // Keep the CPU awake for a few seconds so the adhan service can start with the screen off.
        try {
            PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
            PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "noornamaz:adhan");
            wl.acquire(20000L);
        } catch (Exception ignored) { }

        String mode = i.getStringExtra("mode");
        String prayer = i.getStringExtra("prayer");
        String title = i.getStringExtra("title");
        String text = i.getStringExtra("text");
        String id = i.getStringExtra("id");
        if (title == null) title = "Noor Namaz";
        if (text == null) text = "";
        boolean started = false;
        if ("adhan".equals(mode)) {
            try {
                Intent s = new Intent(c, AdhanService.class);
                s.putExtra("prayer", prayer);
                s.putExtra("title", title);
                s.putExtra("text", text);
                ContextCompat.startForegroundService(c, s);
                started = true;
            } catch (Exception e) {
                started = false;
            }
        }
        if (!started) {
            int nid = 5000 + (id == null ? 0 : Math.abs(id.hashCode() % 90000));
            if ("adhan".equals(mode)) {
                // Backup: a notification that carries the adhan sound itself.
                Notifs.show(c, "fajr".equals(prayer) ? Notifs.CH_FB_FAJR : Notifs.CH_FB_AZAN, nid, title, text);
            } else {
                Notifs.show(c, Notifs.CH_NOTIFY, nid, title, text);
            }
        }
        Notifs.maybeRefill(c);
    }
}
