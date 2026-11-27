/* TEZA CRM — app configuration (no secrets here).
   SCRIPT_ID     : Apps Script → Project Settings → IDs → Script ID
   WEB_CLIENT_ID : Google Cloud → APIs & Services → Credentials → "TEZA CRM Web" OAuth client ID
   Both are identifiers, not passwords. Access is protected by Google sign-in + the owner check in Code.gs. */
window.TEZA_CONFIG = Object.freeze({
  OWNER_EMAIL: 'inbaselva@tezafinance.com',
  SCRIPT_ID: 'PASTE_SCRIPT_ID',
  WEB_CLIENT_ID: 'PASTE_WEB_CLIENT_ID.apps.googleusercontent.com',
  TIME_ZONE: 'Asia/Kolkata',
  POLL_SECONDS: 45,
  VERSION: '1.0'
});
