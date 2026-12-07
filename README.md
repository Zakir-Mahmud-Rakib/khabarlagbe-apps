# Khabar Lagbe apps

apps/customer, apps/restaurant, apps/rider (Expo, React Native).

## Get an installable APK (no Expo account needed)
1. Push this repo to GitHub (keep it PRIVATE: it holds the Firebase app config).
2. GitHub -> Actions -> "Build Android APK" -> Run workflow -> choose the app.
3. Wait about 10-15 minutes. Open the finished run -> Artifacts -> download `khabarlagbe-<app>-apk`.
4. Unzip, send the .apk to your phone, open it, allow "install unknown apps".

The APK is signed with a debug key: fine for testing and sharing. For Google Play you need your own release key.
Never commit the Firebase server key (firebase-key.json): it is ignored on purpose.
