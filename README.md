# Noor Namaz (নূর নামাজ)

A free, ad-free, fully offline prayer times app for Android. It plays a real human-voice adhan at each prayer time.

## Features
- Accurate prayer times for your GPS location or any of the 64 districts of Bangladesh (calculated on the phone, no internet needed)
- Waqt start and adhan shown separately for every prayer. The adhan time is automatic (a typical delay after the waqt starts, adjusted by season so it never gets too close to the end of the waqt). For each prayer you can choose "Match my mosque" (enter today's mosque adhan time once; the app keeps the same delay after the waqt start, so it moves along every day) or "Same time daily"
- Prohibited prayer times (after sunrise, midday, before sunset) with minute adjustments, and a warning while one is active
- Adhan with your own MP3 files: a separate adhan for Fajr and another for the other prayers
- A Stop button on every screen while the adhan plays, plus Stop in the notification (tapping the notification also stops it)
- Per-prayer choice: adhan, notification only, or off. Optional reminder before each prayer
- Surah player (Yasin and Ar-Rahman): play, pause, seek anywhere, skip 10 seconds, keeps playing with the screen off; the adhan pauses it automatically
- Next-prayer countdown, Sehri/Iftar times, Tahajjud time
- Calendar with Hijri dates, Islamic days and a Ramadan countdown
- Tracker for prayers, fasting and qaza prayers
- Qibla compass, tasbih counter and daily duas
- Bangla and English, dark and light themes
- Methods: Karachi (default), MWL, ISNA, Egypt, Umm al-Qura; Hanafi or Shafi'i Asr; minute adjustments for each prayer

## Build the APK with GitHub (no folders needed)
1. Upload every file from this repository root, as separate files.
2. Create the workflow: **Add file > Create new file**, type `.github/workflows/build.yml` as the name (typing `/` makes the folders), paste the contents of `build.yml`, and commit. The plain `build.yml` in the root is only a copy to paste from.
3. Open the **Actions** tab, wait for **Build APK** to finish (about 5 to 8 minutes), then download **Noor-Namaz-APK** from the run's Artifacts. Unzip it and install `app-debug.apk`.

## Make the adhan play on time
On first launch the app asks for three things. Please allow all of them:
1. Notifications
2. Exact alarms
3. Unrestricted battery use (so the phone does not stop the app)

Also keep the phone's **alarm volume** up, because the adhan plays on the alarm volume. Open the app at least once every 3 weeks so it can schedule new alarms.

## Replace the audio files
Replace `azan.mp3` (all prayers), `fazr_azan.mp3` (Fajr), `surah_yaseen.mp3` and `surah_arrahman.mp3` with your own files using the same names, then build again. Keep each file under 25 MB so it can be uploaded from the GitHub website (64 kbps mono is plenty for recitation).

## Notes
- Hijri dates follow Umm al-Qura with a default adjustment of -1 day, since Bangladesh usually sights the moon a day later. Change it in More.
- The default adhan delays (Fajr 15, Dhuhr 45, Asr 30, Maghrib 3, Isha 45 minutes after the waqt starts) are estimates. Compare with your local mosque and change them in More if needed.
- Prayer times are astronomical calculations. Compare with your local mosque and use the minute adjustments if needed.

## License
MIT, see `LICENSE`. The adhan and surah audio files remain subject to the rights of their original reciters and publishers.

Developed by Md. Mehedi Hasan: mehedisub59@gmail.com, facebook.com/mehedi.am, github.com/mehedi059
