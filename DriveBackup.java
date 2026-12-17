package com.mehedi.noornamaz;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import org.json.JSONArray;
import org.json.JSONObject;

/** Saves and reads the app's backup in the hidden app-data folder of the user's own Google Drive. */
final class DriveBackup {
    private static final String API = "https://www.googleapis.com/drive/v3/files";
    private static final String UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
    private static final int KEEP = 3;   // keep the newest 3 copies, so one bad backup never replaces the only good one

    private DriveBackup() { }

    private static String read(InputStream in) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        return bo.toString("UTF-8");
    }

    private static String request(String method, String url, String token, String contentType, byte[] body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setRequestMethod(method);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("Authorization", "Bearer " + token);
            if (body != null) {
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", contentType);
                OutputStream os = c.getOutputStream();
                os.write(body);
                os.close();
            }
            int code = c.getResponseCode();
            InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
            String text = in == null ? "" : read(in);
            if (code >= 400) throw new Exception("Google Drive " + code + ": " + text);
            return text;
        } finally {
            c.disconnect();
        }
    }

    static String email(String token) throws Exception {
        String s = request("GET", "https://www.googleapis.com/oauth2/v3/userinfo", token, null, null);
        return new JSONObject(s).optString("email", "");
    }

    /** Newest first. */
    private static JSONArray list(String token) throws Exception {
        String url = API + "?spaces=appDataFolder&orderBy=" + URLEncoder.encode("modifiedTime desc", "UTF-8")
                + "&pageSize=20&fields=" + URLEncoder.encode("files(id,name,modifiedTime)", "UTF-8")
                + "&q=" + URLEncoder.encode("name contains 'noor-namaz-backup'", "UTF-8");
        JSONArray files = new JSONObject(request("GET", url, token, null, null)).optJSONArray("files");
        return files == null ? new JSONArray() : files;
    }

    /** Uploads a new backup and returns its modified time. */
    static String upload(String token, String data) throws Exception {
        String boundary = "noorbackup" + System.currentTimeMillis();
        JSONObject meta = new JSONObject();
        meta.put("name", "noor-namaz-backup-" + System.currentTimeMillis() + ".json");
        meta.put("parents", new JSONArray().put("appDataFolder"));
        String body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + meta.toString()
                + "\r\n--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + data
                + "\r\n--" + boundary + "--";
        String res = request("POST", UPLOAD + "?uploadType=multipart&fields=id,modifiedTime", token,
                "multipart/related; boundary=" + boundary, body.getBytes("UTF-8"));
        String time = new JSONObject(res).optString("modifiedTime", "");
        JSONArray files = list(token);
        for (int i = KEEP; i < files.length(); i++) {
            request("DELETE", API + "/" + files.getJSONObject(i).getString("id"), token, null, null);
        }
        return time;
    }

    /** Returns {found, modified, text} for the newest backup. */
    static JSONObject latest(String token) throws Exception {
        JSONArray files = list(token);
        JSONObject out = new JSONObject();
        if (files.length() == 0) {
            out.put("found", false);
            return out;
        }
        JSONObject f = files.getJSONObject(0);
        out.put("found", true);
        out.put("modified", f.optString("modifiedTime"));
        out.put("text", request("GET", API + "/" + f.getString("id") + "?alt=media", token, null, null));
        return out;
    }
}
