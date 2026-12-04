package com.mehedi.noornamaz;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

final class AdhanScheduler {
    static final String PREFS = "noor_prefs";
    static final String KEY = "alarms";
    static final String ACTION = "com.mehedi.noornamaz.ALARM";

    private AdhanScheduler() { }

    /** Replace every scheduled alarm with the new list (JSON array from the web app). */
    static void apply(Context c, String json) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        cancelAll(c, sp.getString(KEY, "[]"));
        sp.edit().putString(KEY, json).apply();
        scheduleAll(c, json);
    }

    private static Intent base(Context c, String id) {
        Intent i = new Intent(c, AdhanReceiver.class);
        i.setAction(ACTION);
        i.setData(Uri.parse("noor://alarm/" + id));
        return i;
    }

    static void cancelAll(Context c, String json) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) {
                String id = a.getJSONObject(k).getString("id");
                PendingIntent pi = PendingIntent.getBroadcast(c, id.hashCode(), base(c, id),
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                }
            }
        } catch (Exception ignored) { }
    }

    static void scheduleAll(Context c, String json) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            JSONArray a = new JSONArray(json);
            long now = System.currentTimeMillis();
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                long t = o.getLong("t");
                if (t <= now + 1000L) continue;
                String id = o.getString("id");
                Intent i = base(c, id);
                i.putExtra("id", id);
                i.putExtra("prayer", o.optString("prayer"));
                i.putExtra("mode", o.optString("mode"));
                i.putExtra("title", o.optString("title"));
                i.putExtra("text", o.optString("text"));
                PendingIntent pi = PendingIntent.getBroadcast(c, id.hashCode(), i,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                setExact(c, am, t, pi);
            }
        } catch (Exception ignored) { }
    }

    /**
     * Alarm-clock alarms (the same kind a clock app uses) are not delayed by Doze, standby or most
     * phone-maker battery savers, so the adhan fires on time even when the phone is asleep in a pocket.
     */
    private static void setExact(Context c, AlarmManager am, long t, PendingIntent pi) {
        try {
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(t, Notifs.openAppPi(c)), pi);
        } catch (Exception e) {
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
            } catch (Exception ignored) { }
        }
    }

    /** One-off test alarm (not saved), used by the in-app "test in 1 minute" button. */
    static void scheduleTest(Context c, long t) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = base(c, "test");
        i.putExtra("id", "test");
        i.putExtra("prayer", "dhuhr");
        i.putExtra("mode", "adhan");
        i.putExtra("title", "আজান পরীক্ষা / Adhan test");
        i.putExtra("text", "Noor Namaz");
        PendingIntent pi = PendingIntent.getBroadcast(c, "test".hashCode(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        setExact(c, am, t, pi);
    }
}
