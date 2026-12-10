package com.mehedi.noornamaz;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import androidx.core.content.FileProvider;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Checks for a new version on GitHub, downloads the APK and hands it to the system installer. */
final class Updater {
    static volatile String state = "idle";   // idle, downloading, done, error
    static volatile long done = 0;
    static volatile long total = 0;
    static volatile String error = "";

    private Updater() { }

    private static void check(String u) throws Exception {
        if (u == null || !u.startsWith("https://github.com/")) throw new Exception("bad url");
    }

    private static HttpURLConnection open(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "NoorNamaz");
        return c;
    }

    static String httpGet(String u) throws Exception {
        check(u);
        HttpURLConnection c = open(u);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("HTTP " + code);
            InputStream in = c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return bo.toString("UTF-8");
        } finally {
            c.disconnect();
        }
    }

    static void start(final Context ctx, final String url, final String sha) {
        if ("downloading".equals(state)) return;
        state = "downloading";
        done = 0;
        total = 0;
        error = "";
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection c = null;
                try {
                    check(url);
                    File dir = new File(ctx.getCacheDir(), "update");
                    dir.mkdirs();
                    File out = new File(dir, "Noor-Namaz.apk");
                    if (out.exists()) out.delete();
                    c = open(url);
                    int code = c.getResponseCode();
                    if (code != 200) throw new Exception("HTTP " + code);
                    total = c.getContentLengthLong();
                    InputStream in = c.getInputStream();
                    FileOutputStream fo = new FileOutputStream(out);
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        fo.write(buf, 0, n);
                        done += n;
                    }
                    fo.close();
                    in.close();
                    if (sha != null && sha.length() == 64 && !sha256(out).equalsIgnoreCase(sha)) {
                        out.delete();
                        throw new Exception("file check failed");
                    }
                    state = "done";
                } catch (Exception e) {
                    error = String.valueOf(e.getMessage());
                    state = "error";
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        }).start();
    }

    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        FileInputStream in = new FileInputStream(f);
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        in.close();
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    static boolean canInstall(Context c) {
        return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls();
    }

    static void install(Activity a) {
        File f = new File(new File(a.getCacheDir(), "update"), "Noor-Namaz.apk");
        Uri uri = FileProvider.getUriForFile(a, a.getPackageName() + ".noorupdate", f);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        a.startActivity(i);
    }
}
