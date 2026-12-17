#!/usr/bin/env python3
"""Arranges the flat repository files into a Capacitor Android project.
   python3 setup.py web      -> copies the web files into www/
   python3 setup.py native   -> adds Java code, manifest entries, sounds and icons to android/
"""
import os, re, shutil, sys

APP_ID = "com.mehedi.noornamaz"
JAVA = ["MainActivity", "AdhanPlugin", "AdhanScheduler", "AdhanReceiver", "AdhanService", "BootReceiver", "Notifs", "SurahService", "Updater", "UpdateFileProvider", "DriveBackup"]
BG = "#0A4634"
SURAH_FILES = ["surah_ayatulkursi.mp3", "surah_tinkul.mp3", "surah_yaseen.mp3", "surah_arrahman.mp3",
               "surah_waqiah.mp3", "surah_mulk.mp3", "surah_hashr.mp3"]


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def web():
    os.makedirs("www", exist_ok=True)
    for f in ["index.html", "style.css", "calc.js", "app.js"]:
        shutil.copy(f, os.path.join("www", f))
    print("web files ready")


def patch_manifest(path):
    s = open(path, encoding="utf-8").read()
    if "AdhanReceiver" in s:
        return
    perms = [
        ("POST_NOTIFICATIONS", ""), ("SCHEDULE_EXACT_ALARM", ' android:maxSdkVersion="32"'), ("USE_EXACT_ALARM", ""),
        ("FOREGROUND_SERVICE", ""), ("FOREGROUND_SERVICE_MEDIA_PLAYBACK", ""), ("WAKE_LOCK", ""),
        ("RECEIVE_BOOT_COMPLETED", ""), ("VIBRATE", ""), ("REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", ""),
        ("REQUEST_INSTALL_PACKAGES", ""), ("ACCESS_COARSE_LOCATION", ""), ("ACCESS_FINE_LOCATION", ""),
    ]
    add = "".join('    <uses-permission android:name="android.permission.%s"%s />\n' % (p, x) for p, x in perms)
    comps = (
        '        <receiver android:name=".AdhanReceiver" android:exported="false" />\n'
        '        <receiver android:name=".BootReceiver" android:exported="true">\n'
        '            <intent-filter>\n'
        '                <action android:name="android.intent.action.BOOT_COMPLETED" />\n'
        '                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />\n'
        '                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />\n'
        '            </intent-filter>\n'
        '        </receiver>\n'
        '        <service android:name=".AdhanService" android:exported="false" android:foregroundServiceType="mediaPlayback" />\n'
        '        <service android:name=".SurahService" android:exported="false" android:foregroundServiceType="mediaPlayback" />\n'
        '        <provider android:name=".UpdateFileProvider" android:authorities="${applicationId}.noorupdate" android:exported="false" android:grantUriPermissions="true">\n'
        '            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/noor_update_paths" />\n'
        '        </provider>\n'
    )
    s = re.sub(r"(<manifest[^>]*>)", lambda m: m.group(1) + "\n" + add, s, count=1)
    s = s.replace("</application>", comps + "    </application>", 1)
    if "screenOrientation" not in s:
        s = s.replace("<activity", '<activity android:screenOrientation="portrait"', 1)
    open(path, "w", encoding="utf-8").write(s)


def icons(res):
    from PIL import Image, ImageDraw
    full = Image.open("icon.png").convert("RGBA")
    fg = Image.open("icon_fg.png").convert("RGBA")
    sizes = {"mdpi": (48, 108), "hdpi": (72, 162), "xhdpi": (96, 216), "xxhdpi": (144, 324), "xxxhdpi": (192, 432)}
    for d, (legacy, adaptive) in sizes.items():
        folder = os.path.join(res, "mipmap-" + d)
        os.makedirs(folder, exist_ok=True)
        for old in os.listdir(folder):
            if old.startswith("ic_launcher"):
                os.remove(os.path.join(folder, old))
        full.resize((legacy, legacy), Image.LANCZOS).save(os.path.join(folder, "ic_launcher.png"))
        big = full.resize((legacy * 4, legacy * 4), Image.LANCZOS)
        mask = Image.new("L", big.size, 0)
        ImageDraw.Draw(mask).ellipse([0, 0, big.size[0] - 1, big.size[1] - 1], fill=255)
        rnd = Image.new("RGBA", big.size, (0, 0, 0, 0))
        rnd.paste(big, (0, 0), mask)
        rnd.resize((legacy, legacy), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_round.png"))
        fg.resize((adaptive, adaptive), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_foreground.png"))
    adaptive_xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                    '    <background android:drawable="@color/ic_launcher_background"/>\n'
                    '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
    write(os.path.join(res, "mipmap-anydpi-v26", "ic_launcher.xml"), adaptive_xml)
    write(os.path.join(res, "mipmap-anydpi-v26", "ic_launcher_round.xml"), adaptive_xml)
    write(os.path.join(res, "values", "ic_launcher_background.xml"),
          '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">%s</color>\n</resources>\n' % BG)


def splash(res):
    for root, _, files in os.walk(res):
        for f in files:
            if f.startswith("splash") and f.endswith(".png"):
                os.remove(os.path.join(root, f))
    write(os.path.join(res, "drawable", "splash.xml"),
          '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
          '    <item><color android:color="@color/ic_launcher_background"/></item>\n'
          '    <item android:width="220dp" android:height="220dp" android:gravity="center" android:drawable="@mipmap/ic_launcher_foreground"/>\n</layer-list>\n')
    sp = os.path.join(res, "values", "styles.xml")
    if os.path.exists(sp):
        t = open(sp, encoding="utf-8").read()
        if "Theme.SplashScreen" in t and "windowSplashScreenBackground" not in t:
            t = re.sub(r'(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)',
                       r'\1\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>'
                       r'\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>', t, count=1)
            open(sp, "w", encoding="utf-8").write(t)


def gradle_and_rules(main):
    """Version code/name from the workflow, relaxed release checks, and keep-rules for our classes."""
    vc, vn = os.environ.get("VERSION_CODE"), os.environ.get("VERSION_NAME")
    found = False
    for g in ("android/app/build.gradle", "android/app/build.gradle.kts"):
        if not os.path.exists(g):
            continue
        found = True
        s = open(g, encoding="utf-8").read()
        if vc:
            s, c1 = re.subn(r"(versionCode\s*=?\s*)\d+", lambda m: m.group(1) + vc, s, count=1)
            if not c1:
                print("WARNING: versionCode not found in", g)
        if vn:
            s, c2 = re.subn(r'(versionName\s*=?\s*)"[^"]*"', lambda m: m.group(1) + '"' + vn + '"', s, count=1)
            if not c2:
                print("WARNING: versionName not found in", g)
        s = re.sub(r"(minifyEnabled\s*=?\s*)true", r"\1false", s)
        s = re.sub(r"(isMinifyEnabled\s*=\s*)true", r"\1false", s)
        s = re.sub(r"(shrinkResources\s*=?\s*)true", r"\1false", s)
        s = re.sub(r"(isShrinkResources\s*=\s*)true", r"\1false", s)
        if "play-services-auth" not in s:
            kts = g.endswith(".kts")
            dep = '    implementation("com.google.android.gms:play-services-auth:22.0.0")\n' if kts else '    implementation "com.google.android.gms:play-services-auth:22.0.0"\n'
            s, c3 = re.subn(r"(?m)^(dependencies\s*\{\n)", lambda m: m.group(1) + dep, s, count=1)
            if not c3:
                print("WARNING: dependencies block not found in", g)
        if "checkReleaseBuilds" not in s:
            s = re.sub(r"(\bandroid\s*\{)", r"\1\n    lint {\n        checkReleaseBuilds = false\n        abortOnError = false\n    }", s, count=1)
        open(g, "w", encoding="utf-8").write(s)
        print("patched", g, "versionCode", vc, "versionName", vn)
    if not found:
        print("WARNING: android/app/build.gradle not found")
    pr = "android/app/proguard-rules.pro"
    old = open(pr, encoding="utf-8").read() if os.path.exists(pr) else ""
    if "mehedi.noornamaz" not in old:
        with open(pr, "a", encoding="utf-8") as f:
            f.write("\n-keep class com.mehedi.noornamaz.** { *; }\n-keepattributes *Annotation*\n")


def native():
    main = "android/app/src/main"
    res = main + "/res"
    jdir = os.path.join(main, "java", *APP_ID.split("."))
    os.makedirs(jdir, exist_ok=True)
    for j in JAVA:
        shutil.copy(j + ".java", os.path.join(jdir, j + ".java"))
    patch_manifest(main + "/AndroidManifest.xml")
    os.makedirs(res + "/raw", exist_ok=True)
    shutil.copy("azan.mp3", res + "/raw/azan.mp3")
    shutil.copy("fazr_azan.mp3", res + "/raw/fajr_azan.mp3")
    for name in SURAH_FILES:
        shutil.copy(name, res + "/raw/" + name)
    write(res + "/xml/noor_update_paths.xml",
          '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="update" path="update/" />\n    <cache-path name="backup" path="backup/" />\n</paths>\n')
    write(res + "/drawable/ic_stat_noor.xml",
          '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">\n'
          '    <path android:fillColor="#FFFFFFFF" android:pathData="M12,3c-4.97,0 -9,4.03 -9,9s4.03,9 9,9 9,-4.03 9,-9c0,-0.46 -0.04,-0.92 -0.1,-1.36 -0.98,1.37 -2.58,2.26 -4.4,2.26 -2.98,0 -5.4,-2.42 -5.4,-5.4 0,-1.81 0.89,-3.42 2.26,-4.4C12.92,3.04 12.46,3 12,3z"/>\n</vector>\n')
    icons(res)
    splash(res)
    gradle_and_rules(main)
    print("native files ready")


if __name__ == "__main__":
    {"web": web, "native": native}[sys.argv[1]]()
