# Releasing Drip

## Web (Firebase Hosting)

One time: `firebase login` and the project is already set in `.firebaserc` (drip-nghiem).

```bash
npm run deploy:rules   # only when firestore.rules / firestore.indexes.json changed
npm run deploy:web     # tsc + vite build, then firebase deploy --only hosting
```

The site is at `https://drip-nghiem.web.app` (and `.firebaseapp.com`). Both are already in Authentication, Settings,
Authorized domains; if Google sign-in says "unauthorized domain" after you add a custom domain, add it there.
`firebase.json` rewrites every path to `index.html` (SPA routes like `/decks/abc` survive a refresh) and caches
`/assets/**` for a year (file names are hashed) but never `index.html`.

## Android APK (sideloaded, no Play Store)

### 1. Release keystore, once

```bash
keytool -genkeypair -v -keystore drip-release.jks -alias drip -keyalg RSA -keysize 2048 -validity 10000
```

Keep `drip-release.jks` and its passwords in a password manager **and** a second place (cloud drive, USB). Lose it and
you cannot update the installed app: you must uninstall (losing local cache) and reinstall a newly signed build.

Copy `android/keystore.properties.example` to `android/keystore.properties`, fill in the passwords and the path
(relative to `android/`). That file and `*.jks` are gitignored.

### 2. Tell Firebase about the release key

```bash
keytool -list -v -keystore drip-release.jks -alias drip
```

Copy the SHA-1, then Firebase console, Project settings, your Android app, "Add fingerprint". Download
`google-services.json` again into `android/app/`. Without this, Google sign-in works in debug builds and fails with
`DEVELOPER_ERROR` in the release APK.

### 3. Build and install

```bash
npm run cap:sync
cd android
gradlew.bat assembleRelease        # macOS/Linux: ./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`. Install over USB with
`adb install -r app-release.apk`, or copy the file to the phone and open it (allow "install unknown apps" once).

Before each new build bump `versionCode` (integer, must grow) and `versionName` in `android/app/build.gradle`.
R8/minify is off on purpose, see the comment there.

## Done when

Add a card on the web app, and a few seconds later it shows up on the phone; airplane mode on the phone still studies.
