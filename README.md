# Noor Namaz (নূর নামাজ)

A free, ad-free, fully offline prayer times app for Android. New versions arrive inside the app. It plays a real human-voice adhan at each prayer time.

## Features
- Accurate prayer times for your GPS location or any of the 64 districts of Bangladesh (calculated on the phone, no internet needed)
- Waqt start and adhan shown separately for every prayer. The adhan time is automatic (a typical delay after the waqt starts, adjusted by season so it never gets too close to the end of the waqt). For each prayer you can choose "Match my mosque" (enter today's mosque adhan time once; the app keeps the same delay after the waqt start, so it moves along every day) or "Same time daily"
- Prohibited prayer times (after sunrise, midday, before sunset) with minute adjustments, and a warning while one is active
- Adhan with your own MP3 files: a separate adhan for Fajr and another for the other prayers
- A Stop button on every screen while the adhan plays, plus Stop in the notification (tapping the notification also stops it)
- Per-prayer choice: adhan, notification only, or off. Optional reminder before each prayer
- Fasting calendar: tap a day to mark a farz, nafl or qaza fast. Mark the first day of Ramadan once and the following days are counted automatically. Qaza owed and made up are counted, with a warning if you record more qaza than owed. Optional period tracking shows exactly which Ramadan fasts were broken
- Backup and restore: automatic backup to your own Google Drive (a hidden app folder, newest 3 copies kept), restore after a reset or on a new phone by signing in, plus a backup file you can share. Period data is only included if you switch it on
- In-app updates: when the app opens it checks the latest GitHub release and offers Update (download with progress, then install) or Later. The repository must be public for this
- Audio player for Ayat al-Kursi, the Three Quls, Yasin, Ar-Rahman, Al-Waqi'ah, Al-Mulk and the last ayat of Al-Hashr: the player opens inside the card you tap; play, pause, seek anywhere, skip 10 seconds, keeps playing with the screen off; the adhan pauses it automatically
- Next-prayer countdown, Sehri/Iftar times, Tahajjud time
- Calendar with Hijri dates, Islamic days and a Ramadan countdown
- Tracker for prayers, fasting and qaza prayers
- Qibla compass, tasbih counter and daily duas
- Bangla and English, dark and light themes
- Methods: Karachi (default), MWL, ISNA, Egypt, Umm al-Qura; Hanafi or Shafi'i Asr; minute adjustments for each prayer

## One-time signing setup (so every new APK installs over the old one)
Every build is signed with the same fixed key, kept in GitHub Secrets. Add these four secrets once:
Repository **Settings > Secrets and variables > Actions > New repository secret**

| Name | Value |
| --- | --- |
| `KEYSTORE_BASE64` | the whole text of `signing_1_KEYSTORE_BASE64.txt` |
| `KEYSTORE_PASSWORD` | from `signing_2_secrets.txt` |
| `KEY_ALIAS` | `noornamaz` |
| `KEY_PASSWORD` | from `signing_2_secrets.txt` |

Never upload the two signing files to the repository, and keep a private copy of them. If the key is lost, new APKs can no longer update the installed app.

## Build the APK with GitHub (no folders needed)
1. Upload every file from this repository root, as separate files.
2. Create the workflow: **Add file > Create new file**, type `.github/workflows/build.yml` as the name (typing `/` makes the folders), paste the contents of `build.yml`, and commit. The plain `build.yml` in the root is only a copy to paste from.
3. Open the **Actions** tab, wait for **Build APK** to finish (about 5 to 8 minutes), then download **Noor-Namaz-APK** from the run's Artifacts. Unzip it and install `app-debug.apk`.

## Google backup setup (one time, free)
In Google Cloud Console create a project, enable the Google Drive API, add the `drive.appdata` scope, add yourself as a test user and create an **Android** OAuth client with package name `com.mehedi.noornamaz` and the SHA-1 fingerprint of your signing key. No keys need to be added to the code.

## Building
The workflow runs only when you start it yourself: **Actions > Build APK > Run workflow**. Uploading files does not start a build.

## How updates work
Each successful build signs the APK with the same key and publishes it, together with a small `version.json`, as a GitHub Release. The app reads `releases/latest/download/version.json` when it opens. If a newer version exists it offers Update: the APK downloads with a progress bar and the system installer finishes the update with all your data kept. The first time, Android asks you to allow Noor Namaz to install apps. The check can be turned off in More > Updates.

## Make the adhan play on time
On first launch the app asks for three things. Please allow all of them:
1. Notifications
2. Exact alarms
3. Unrestricted battery use (so the phone does not stop the app)

Also keep the phone's **alarm volume** up, because the adhan plays on the alarm volume. Open the app at least once every 3 weeks so it can schedule new alarms.

## Replace the audio files
Replace `azan.mp3` (all prayers), `fazr_azan.mp3` (Fajr) and the `surah_*.mp3` files with your own files using the same names, then build again. Keep each file under 25 MB so it can be uploaded from the GitHub website (64 kbps mono is plenty for recitation).

## Notes
- Hijri dates follow Umm al-Qura with a default adjustment of -1 day, since Bangladesh usually sights the moon a day later. Change it in More.
- The default adhan delays (Fajr 15, Dhuhr 45, Asr 30, Maghrib 3, Isha 45 minutes after the waqt starts) are estimates. Compare with your local mosque and change them in More if needed.
- Prayer times are astronomical calculations. Compare with your local mosque and use the minute adjustments if needed.

## License
MIT, see `LICENSE`. The adhan and surah audio files remain subject to the rights of their original reciters and publishers.

Developed by Md. Mehedi Hasan: mehedisub59@gmail.com, facebook.com/mehedi.am, github.com/mehedi059
