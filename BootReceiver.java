package com.mehedi.noornamaz;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Re-creates the alarms after a reboot or an app update. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String json = c.getSharedPreferences(AdhanScheduler.PREFS, Context.MODE_PRIVATE).getString(AdhanScheduler.KEY, "[]");
        AdhanScheduler.scheduleAll(c, json);
    }
}
