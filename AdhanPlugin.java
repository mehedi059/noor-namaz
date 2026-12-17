package com.mehedi.noornamaz;

import android.accounts.Account;
import android.app.Activity;
import android.app.AlarmManager;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.tasks.OnFailureListener;
import com.google.android.gms.tasks.OnSuccessListener;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.pm.PackageInfoCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import android.view.View;
import android.view.Window;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AdhanPlugin")
public class AdhanPlugin extends Plugin {

    static final int REQ_AUTH = 9021;

    interface TokenCb {
        void ok(String token);

        void fail(String msg);
    }

    static TokenCb pendingAuthCb;

    private AuthorizationRequest authRequest(String email) {
        List<Scope> scopes = new ArrayList<Scope>();
        scopes.add(new Scope("https://www.googleapis.com/auth/drive.appdata"));
        scopes.add(new Scope("email"));
        AuthorizationRequest.Builder b = AuthorizationRequest.builder().setRequestedScopes(scopes);
        if (email != null && email.length() > 0) b.setAccount(new Account(email, "com.google"));
        return b.build();
    }

    /** Gets a Google access token. With allowUi the account/consent screen may open; without it only a silent grant works. */
    private void withToken(String email, final boolean allowUi, final TokenCb cb) {
        final Activity act = getActivity();
        Identity.getAuthorizationClient(act).authorize(authRequest(email))
                .addOnSuccessListener(new OnSuccessListener<AuthorizationResult>() {
                    @Override
                    public void onSuccess(AuthorizationResult r) {
                        if (r.hasResolution()) {
                            if (!allowUi) {
                                cb.fail("needs_consent");
                                return;
                            }
                            pendingAuthCb = cb;
                            try {
                                act.startIntentSenderForResult(r.getPendingIntent().getIntentSender(), REQ_AUTH, null, 0, 0, 0);
                            } catch (Exception e) {
                                pendingAuthCb = null;
                                cb.fail(String.valueOf(e.getMessage()));
                            }
                        } else if (r.getAccessToken() == null) {
                            cb.fail("no token");
                        } else {
                            cb.ok(r.getAccessToken());
                        }
                    }
                })
                .addOnFailureListener(new OnFailureListener() {
                    @Override
                    public void onFailure(Exception e) {
                        cb.fail(String.valueOf(e.getMessage()));
                    }
                });
    }

    /** Called by MainActivity when the Google consent screen returns. */
    static void onAuthResult(Activity act, int resultCode, android.content.Intent data) {
        TokenCb cb = pendingAuthCb;
        pendingAuthCb = null;
        if (cb == null) return;
        try {
            AuthorizationResult r = Identity.getAuthorizationClient(act).getAuthorizationResultFromIntent(data);
            String t = r.getAccessToken();
            if (t == null) cb.fail("no token");
            else cb.ok(t);
        } catch (Exception e) {
            cb.fail("cancelled");
        }
    }

    @PluginMethod
    public void googleSignIn(final PluginCall call) {
        withToken(call.getString("email", ""), true, new TokenCb() {
            @Override
            public void ok(final String token) {
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            JSObject o = new JSObject();
                            o.put("email", DriveBackup.email(token));
                            call.resolve(o);
                        } catch (Exception e) {
                            call.reject(String.valueOf(e.getMessage()));
                        }
                    }
                }).start();
            }

            @Override
            public void fail(String msg) {
                call.reject(msg);
            }
        });
    }

    @PluginMethod
    public void driveBackup(final PluginCall call) {
        final String data = call.getString("data", "");
        withToken(call.getString("email", ""), false, new TokenCb() {
            @Override
            public void ok(final String token) {
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            JSObject o = new JSObject();
                            o.put("time", DriveBackup.upload(token, data));
                            call.resolve(o);
                        } catch (Exception e) {
                            call.reject(String.valueOf(e.getMessage()));
                        }
                    }
                }).start();
            }

            @Override
            public void fail(String msg) {
                call.reject(msg);
            }
        });
    }

    @PluginMethod
    public void driveRestore(final PluginCall call) {
        withToken(call.getString("email", ""), false, new TokenCb() {
            @Override
            public void ok(final String token) {
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            call.resolve(new JSObject(DriveBackup.latest(token).toString()));
                        } catch (Exception e) {
                            call.reject(String.valueOf(e.getMessage()));
                        }
                    }
                }).start();
            }

            @Override
            public void fail(String msg) {
                call.reject(msg);
            }
        });
    }

    @PluginMethod
    public void shareBackup(PluginCall call) {
        try {
            String name = call.getString("name", "Noor-Namaz-backup.json").replaceAll("[^A-Za-z0-9._-]", "_");
            File dir = new File(getContext().getCacheDir(), "backup");
            dir.mkdirs();
            File f = new File(dir, name);
            FileOutputStream fo = new FileOutputStream(f);
            fo.write(call.getString("text", "").getBytes("UTF-8"));
            fo.close();
            android.net.Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".noorupdate", f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("application/json");
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(i, "Noor Namaz backup"));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        try {
            JSArray arr = call.getArray("alarms");
            AdhanScheduler.apply(getContext(), arr == null ? "[]" : arr.toString());
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void playNow(PluginCall call) {
        try {
            Intent s = new Intent(getContext(), AdhanService.class);
            s.putExtra("prayer", call.getString("prayer", "dhuhr"));
            s.putExtra("title", call.getString("title", "Noor Namaz"));
            s.putExtra("text", call.getString("text", ""));
            ContextCompat.startForegroundService(getContext(), s);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /** Height of the status bar and navigation bar in CSS pixels, so the page can keep clear of them. */
    @PluginMethod
    public void insets(PluginCall call) {
        JSObject o = new JSObject();
        int top = 0, bottom = 0;
        try {
            View v = getActivity().getWindow().getDecorView();
            WindowInsetsCompat w = ViewCompat.getRootWindowInsets(v);
            if (w != null) {
                Insets i = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                float d = getContext().getResources().getDisplayMetrics().density;
                top = Math.round(i.top / d);
                bottom = Math.round(i.bottom / d);
            }
        } catch (Exception ignored) { }
        o.put("top", top);
        o.put("bottom", bottom);
        call.resolve(o);
    }

    /** Dark theme = light status bar icons; light theme = dark icons. */
    @PluginMethod
    public void setBars(final PluginCall call) {
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", true));
        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    Window win = getActivity().getWindow();
                    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(win, win.getDecorView());
                    c.setAppearanceLightStatusBars(!dark);
                    c.setAppearanceLightNavigationBars(!dark);
                } catch (Exception ignored) { }
                call.resolve();
            }
        });
    }

    @PluginMethod
    public void surahPlay(PluginCall call) {
        try {
            Intent i = new Intent(getContext(), SurahService.class);
            i.setAction(SurahService.ACTION_PLAY);
            i.putExtra("id", call.getString("id", ""));
            i.putExtra("title", call.getString("title", ""));
            ContextCompat.startForegroundService(getContext(), i);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    private void surahCmd(String action, int ms) {
        if (!SurahService.isActive()) return;
        try {
            Intent i = new Intent(getContext(), SurahService.class);
            i.setAction(action);
            i.putExtra("ms", ms);
            getContext().startService(i);
        } catch (Exception ignored) { }
    }

    @PluginMethod
    public void surahToggle(PluginCall call) {
        surahCmd(SurahService.ACTION_TOGGLE, 0);
        call.resolve();
    }

    @PluginMethod
    public void surahSeek(PluginCall call) {
        Integer ms = call.getInt("ms", 0);
        surahCmd(SurahService.ACTION_SEEK, ms == null ? 0 : ms);
        call.resolve();
    }

    @PluginMethod
    public void surahStop(PluginCall call) {
        surahCmd(SurahService.ACTION_STOP, 0);
        call.resolve();
    }

    @PluginMethod
    public void surahState(PluginCall call) {
        JSObject o = new JSObject();
        o.put("id", SurahService.curId());
        o.put("playing", SurahService.isPlaying());
        o.put("pos", SurahService.pos());
        o.put("dur", SurahService.dur());
        call.resolve(o);
    }

    /** Rings the adhan after a few seconds through the real alarm path, to test with the screen off. */
    @PluginMethod
    public void scheduleTest(PluginCall call) {
        Integer sec = call.getInt("sec", 60);
        AdhanScheduler.scheduleTest(getContext(), System.currentTimeMillis() + (sec == null ? 60 : sec) * 1000L);
        call.resolve();
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(i);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void adhanState(PluginCall call) {
        JSObject o = new JSObject();
        o.put("playing", AdhanService.isPlaying());
        call.resolve(o);
    }

    @PluginMethod
    public void appInfo(PluginCall call) {
        try {
            PackageInfo p = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject o = new JSObject();
            o.put("versionName", p.versionName == null ? "" : p.versionName);
            o.put("versionCode", PackageInfoCompat.getLongVersionCode(p));
            call.resolve(o);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void checkUpdate(final PluginCall call) {
        final String url = call.getString("url", "");
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    JSObject o = new JSObject();
                    o.put("text", Updater.httpGet(url));
                    call.resolve(o);
                } catch (Exception e) {
                    call.reject(String.valueOf(e.getMessage()));
                }
            }
        }).start();
    }

    @PluginMethod
    public void downloadUpdate(PluginCall call) {
        Updater.start(getContext().getApplicationContext(), call.getString("url", ""), call.getString("sha256", ""));
        call.resolve();
    }

    @PluginMethod
    public void updateState(PluginCall call) {
        JSObject o = new JSObject();
        o.put("state", Updater.state);
        o.put("done", Updater.done);
        o.put("total", Updater.total);
        o.put("error", Updater.error);
        call.resolve(o);
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        JSObject o = new JSObject();
        try {
            if (!Updater.canInstall(getContext())) {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(i);
                o.put("needPermission", true);
            } else {
                Updater.install(getActivity());
                o.put("needPermission", false);
            }
            call.resolve(o);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), AdhanService.class));
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        o.put("exact", Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
        o.put("battery", pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        o.put("notif", NotificationManagerCompat.from(c).areNotificationsEnabled());
        call.resolve(o);
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                ActivityCompat.requestPermissions(getActivity(), new String[]{"android.permission.POST_NOTIFICATIONS"}, 7001);
            }
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                Intent i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(i);
            }
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(i);
        } catch (Exception e) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            } catch (Exception ignored) { }
        }
        call.resolve();
    }
}
