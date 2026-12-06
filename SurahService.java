package com.mehedi.noornamaz;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/** Plays a surah MP3 (play, pause, seek) in a foreground service so it keeps going with the screen off. */
public class SurahService extends Service implements AudioManager.OnAudioFocusChangeListener {
    static final String ACTION_PLAY = "com.mehedi.noornamaz.SURAH_PLAY";
    static final String ACTION_TOGGLE = "com.mehedi.noornamaz.SURAH_TOGGLE";
    static final String ACTION_SEEK = "com.mehedi.noornamaz.SURAH_SEEK";
    static final String ACTION_PAUSE = "com.mehedi.noornamaz.SURAH_PAUSE";
    static final String ACTION_STOP = "com.mehedi.noornamaz.SURAH_STOP";
    static final int NOTIF_ID = 4102;

    private static MediaPlayer sMp;
    private static String sId = "";
    private static String sTitle = "";
    private static volatile boolean sActive = false;
    private AudioManager audio;

    static boolean isActive() {
        return sActive;
    }

    static String curId() {
        return sActive ? sId : "";
    }

    static boolean isPlaying() {
        try {
            return sMp != null && sMp.isPlaying();
        } catch (Exception e) {
            return false;
        }
    }

    static int pos() {
        try {
            return sMp != null ? sMp.getCurrentPosition() : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    static int dur() {
        try {
            return sMp != null ? sMp.getDuration() : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION_PLAY.equals(a)) {
            sTitle = intent.getStringExtra("title");
            startPlayback(intent.getStringExtra("id"));
        } else if (sMp == null) {
            stopSelf();
        } else if (ACTION_TOGGLE.equals(a)) {
            togglePlay();
        } else if (ACTION_PAUSE.equals(a)) {
            pausePlay();
        } else if (ACTION_SEEK.equals(a)) {
            try {
                sMp.seekTo(intent.getIntExtra("ms", 0));
            } catch (Exception ignored) { }
        } else if (ACTION_STOP.equals(a)) {
            stopAll();
        }
        return START_NOT_STICKY;
    }

    private String titleFor(String id) {
        if (sTitle != null && !sTitle.isEmpty()) return sTitle;
        if ("yaseen".equals(id)) return "সূরা ইয়াসিন / Surah Yasin";
        if ("arrahman".equals(id)) return "সূরা আর রহমান / Surah Ar-Rahman";
        return "Noor Namaz";
    }

    private Notification buildNotif(boolean playing) {
        PendingIntent toggle = PendingIntent.getService(this, 11,
                new Intent(this, SurahService.class).setAction(ACTION_TOGGLE),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 12,
                new Intent(this, SurahService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, Notifs.CH_SURAH)
                .setSmallIcon(Notifs.icon(this))
                .setContentTitle(titleFor(sId))
                .setContentText(playing ? "চলছে / Playing" : "থামানো / Paused")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(Notifs.openAppPi(this))
                .addAction(0, playing ? "পজ / Pause" : "প্লে / Play", toggle)
                .addAction(0, "বন্ধ / Stop", stop)
                .build();
    }

    private void showNotif(boolean playing) {
        try {
            ServiceCompat.startForeground(this, NOTIF_ID, buildNotif(playing),
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } catch (Exception ignored) { }
    }

    private void startPlayback(String requested) {
        String id = requested == null ? "" : requested.replaceAll("[^a-z0-9_]", "");
        Notifs.ensureChannels(this);
        sId = id;
        // Enter the foreground straight away (required after startForegroundService).
        try {
            ServiceCompat.startForeground(this, NOTIF_ID, buildNotif(true),
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } catch (Exception e) {
            stopAll();
            return;
        }
        releasePlayer();
        try {
            int res = getResources().getIdentifier("surah_" + id, "raw", getPackageName());
            if (res == 0) {
                stopAll();
                return;
            }
            AssetFileDescriptor afd = getResources().openRawResourceFd(res);
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer m) {
                    stopAll();
                }
            });
            mp.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                @Override
                public boolean onError(MediaPlayer m, int what, int extra) {
                    stopAll();
                    return true;
                }
            });
            mp.prepare();
            sMp = mp;
            sActive = true;
            requestFocus();
            mp.start();
            showNotif(true);
        } catch (Exception e) {
            stopAll();
        }
    }

    private void requestFocus() {
        try {
            audio = (AudioManager) getSystemService(AUDIO_SERVICE);
            audio.requestAudioFocus(this, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        } catch (Exception ignored) { }
    }

    private void togglePlay() {
        try {
            if (sMp.isPlaying()) {
                sMp.pause();
                showNotif(false);
            } else {
                requestFocus();
                sMp.start();
                showNotif(true);
            }
        } catch (Exception ignored) { }
    }

    private void pausePlay() {
        try {
            if (sMp != null && sMp.isPlaying()) {
                sMp.pause();
                showNotif(false);
            }
        } catch (Exception ignored) { }
    }

    @Override
    public void onAudioFocusChange(int change) {
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            pausePlay();
        }
    }

    private void releasePlayer() {
        if (sMp != null) {
            try {
                if (sMp.isPlaying()) sMp.stop();
            } catch (Exception ignored) { }
            try {
                sMp.release();
            } catch (Exception ignored) { }
            sMp = null;
        }
    }

    private void stopAll() {
        releasePlayer();
        sId = "";
        sTitle = "";
        sActive = false;
        try {
            if (audio != null) audio.abandonAudioFocus(this);
        } catch (Exception ignored) { }
        try {
            stopForeground(Service.STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) { }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        sActive = false;
        super.onDestroy();
    }
}
