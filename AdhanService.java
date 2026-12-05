package com.mehedi.noornamaz;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/** Plays the adhan MP3 in a foreground service so it keeps playing with the screen off. */
public class AdhanService extends Service {
    static final String ACTION_STOP = "com.mehedi.noornamaz.STOP";
    static final int NOTIF_ID = 4101;
    private MediaPlayer mp;
    private static volatile boolean sPlaying = false;

    static boolean isPlaying() {
        return sPlaying;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopAll();
            return START_NOT_STICKY;
        }
        String prayer = intent != null ? intent.getStringExtra("prayer") : null;
        String title = intent != null ? intent.getStringExtra("title") : null;
        String text = intent != null ? intent.getStringExtra("text") : null;
        if (title == null) title = "Noor Namaz";
        if (text == null) text = "";

        if (SurahService.isActive()) {
            try {
                startService(new Intent(this, SurahService.class).setAction(SurahService.ACTION_PAUSE));
            } catch (Exception ignored) { }
        }
        Notifs.ensureChannels(this);
        Intent stop = new Intent(this, AdhanService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(this, Notifs.CH_ADHAN)
                .setSmallIcon(Notifs.icon(this))
                .setContentTitle(title)
                .setContentText(text)
                .setOngoing(true)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setContentIntent(Notifs.openAppStopPi(this))
                .addAction(0, "থামান / Stop", stopPi)
                .build();
        try {
            ServiceCompat.startForeground(this, NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } catch (Exception e) {
            Notifs.show(this, "fajr".equals(prayer) ? Notifs.CH_FB_FAJR : Notifs.CH_FB_AZAN, NOTIF_ID + 1, title, text);
            stopSelf();
            return START_NOT_STICKY;
        }
        startPlayback(prayer);
        return START_NOT_STICKY;
    }

    private void startPlayback(String prayer) {
        stopPlayer();
        try {
            String name = "fajr".equals(prayer) ? "fajr_azan" : "azan";
            int res = getResources().getIdentifier(name, "raw", getPackageName());
            AssetFileDescriptor afd = getResources().openRawResourceFd(res);
            mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setOnCompletionListener(m -> stopAll());
            mp.setOnErrorListener((m, what, extra) -> {
                stopAll();
                return true;
            });
            mp.prepare();
            mp.start();
            sPlaying = true;
        } catch (Exception e) {
            stopAll();
        }
    }

    private void stopPlayer() {
        sPlaying = false;
        if (mp != null) {
            try {
                if (mp.isPlaying()) mp.stop();
            } catch (Exception ignored) { }
            try {
                mp.release();
            } catch (Exception ignored) { }
            mp = null;
        }
    }

    private void stopAll() {
        stopPlayer();
        try {
            stopForeground(Service.STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) { }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        stopPlayer();
        super.onDestroy();
    }
}
