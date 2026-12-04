package com.mehedi.noornamaz;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;

final class Notifs {
    static final String CH_ADHAN = "noor_adhan";
    static final String CH_NOTIFY = "noor_notify";
    static final String CH_INFO = "noor_info";

    private Notifs() { }

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel a = new NotificationChannel(CH_ADHAN, "Adhan playing", NotificationManager.IMPORTANCE_LOW);
        a.setSound(null, null);
        nm.createNotificationChannel(a);
        NotificationChannel n = new NotificationChannel(CH_NOTIFY, "Prayer time alerts", NotificationManager.IMPORTANCE_HIGH);
        nm.createNotificationChannel(n);
        NotificationChannel i = new NotificationChannel(CH_INFO, "Reminders", NotificationManager.IMPORTANCE_DEFAULT);
        nm.createNotificationChannel(i);
    }

    static int icon(Context c) {
        int r = c.getResources().getIdentifier("ic_stat_noor", "drawable", c.getPackageName());
        return r != 0 ? r : android.R.drawable.ic_lock_idle_alarm;
    }

    static PendingIntent openAppPi(Context c) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i == null) i = new Intent();
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void show(Context c, String channel, int id, String title, String text) {
        try {
            ensureChannels(c);
            NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
                    .setSmallIcon(icon(c))
                    .setContentTitle(title)
                    .setContentText(text)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                    .setAutoCancel(true)
                    .setContentIntent(openAppPi(c))
                    .setPriority(CH_NOTIFY.equals(channel) ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
                    .setCategory(NotificationCompat.CATEGORY_REMINDER);
            NotificationManagerCompat.from(c).notify(id, b.build());
        } catch (Exception ignored) { }
    }

    /** When only a few scheduled alarms are left, ask the user to open the app so it can schedule more. */
    static void maybeRefill(Context c) {
        try {
            String json = c.getSharedPreferences(AdhanScheduler.PREFS, Context.MODE_PRIVATE).getString(AdhanScheduler.KEY, "[]");
            JSONArray a = new JSONArray(json);
            long now = System.currentTimeMillis();
            int left = 0;
            for (int k = 0; k < a.length(); k++) {
                if (a.getJSONObject(k).getLong("t") > now + 60000L) left++;
            }
            if (left < 15) {
                show(c, CH_INFO, 4300, "Noor Namaz",
                        "আজান চালু রাখতে অ্যাপটি একবার খুলুন / Open the app once to keep the adhan alarms running");
            }
        } catch (Exception ignored) { }
    }
}
