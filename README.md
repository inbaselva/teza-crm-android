# TEZA CRM — Android app

Private Android app for TEZA FINANCE CRM. It reuses the existing Google Apps Script backend
(`Code.gs`, TEZA_CRM_DATABASE, Google Form trigger, email alerts, Calendar reminders) through the
Google Apps Script API. The web CRM keeps working unchanged.

* `www/` — app screens (HTML/CSS/JS, Inter + Manrope bundled)
* `android/` — Capacitor Android project (icon, splash, permissions, Google sign-in hook)
* `.github/workflows/build-apk.yml` — cloud build; every push to `main` publishes a signed APK under **Releases**
* `release.keystore` — password-protected signing key. The password exists only as the
  `KEYSTORE_PASSWORD` Actions secret. Keep a private backup of both; updates must be signed with this key.

Access: Google sign-in restricted to inbaselva@tezafinance.com, re-checked by `assertOwner_()` in Code.gs on every call.
