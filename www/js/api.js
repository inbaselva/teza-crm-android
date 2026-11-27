/* =====================================================================
   TEZA CRM — secure connection to the existing Apps Script backend
   ---------------------------------------------------------------------
   • Sign-in: native Android Google account picker (Credential Manager)
     via @capgo/capacitor-social-login. No sign-in inside a web view.
   • Only TEZA_CONFIG.OWNER_EMAIL is accepted. Code.gs checks it again
     on every call (assertOwner_), so the backend stays the authority.
   • Calls: Google Apps Script API  scripts.run  → the SAME Code.gs
     functions the web CRM uses. Nothing in Code.gs is duplicated.
   • The access token lives only in memory here. This file never stores,
     prints or sends it anywhere except the Authorization header to
     script.googleapis.com over HTTPS.
   ===================================================================== */
(function () {
  'use strict';

  var C = window.TEZA_CONFIG;

  /** Exactly the scopes declared in appsscript.json (scripts.run requires all of them). */
  var SCOPES = [
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/script.send_mail',
    'https://www.googleapis.com/auth/script.scriptapp',
    'https://www.googleapis.com/auth/userinfo.email'
  ];
  var TOKEN_LIFETIME_MS = 50 * 60 * 1000; // Google tokens last 60 min; renew at 50.

  var token = null;
  var tokenAt = 0;
  var userEmail = '';
  var initialised = false;
  var refreshing = null;

  function plugins() { return (window.Capacitor && window.Capacitor.Plugins) || {}; }
  function isNative() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }

  function ApiError(message, kind) {
    var e = new Error(message);
    e.kind = kind || 'server'; // 'auth' | 'network' | 'server' | 'config'
    return e;
  }

  function configured() {
    return C && C.SCRIPT_ID && C.SCRIPT_ID.indexOf('PASTE_') !== 0 &&
      C.WEB_CLIENT_ID && C.WEB_CLIENT_ID.indexOf('PASTE_') !== 0;
  }

  function emailFromJwt(jwt) {
    try {
      var part = String(jwt || '').split('.')[1];
      if (!part) return '';
      var json = atob(part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4));
      return String(JSON.parse(json).email || '').toLowerCase();
    } catch (e) { return ''; }
  }

  async function init() {
    if (initialised) return;
    if (!isNative()) throw ApiError('Please open TEZA CRM from the installed Android app.', 'config');
    if (!configured()) throw ApiError('App setup is incomplete (Script ID or Google client ID missing).', 'config');
    var SL = plugins().SocialLogin;
    if (!SL) throw ApiError('Google sign-in component is missing from this build.', 'config');
    await SL.initialize({ google: { webClientId: C.WEB_CLIENT_ID, mode: 'online' } });
    initialised = true;
  }

  async function rejectWrongAccount(email) {
    try { await plugins().SocialLogin.logout({ provider: 'google' }); } catch (e) { /* ignore */ }
    token = null; userEmail = '';
    throw ApiError('This app is private. ' + (email ? email + ' is not authorised. ' : '') + 'Please sign in as ' + C.OWNER_EMAIL + '.', 'auth');
  }

  function accept(accessToken, email) {
    if (email && email !== C.OWNER_EMAIL) return rejectWrongAccount(email);
    if (!accessToken) throw ApiError('Google did not grant access to the CRM. Please sign in again and allow every permission shown.', 'auth');
    token = accessToken;
    tokenAt = Date.now();
    if (email) userEmail = email;
    return { email: userEmail };
  }

  /** Account picker. interactive=false tries a silent sign-in with the already-approved account. */
  async function signIn(interactive) {
    await init();
    var res;
    try {
      res = await plugins().SocialLogin.login({
        provider: 'google',
        options: {
          scopes: SCOPES,
          filterByAuthorizedAccounts: !interactive,
          autoSelectEnabled: !interactive
        }
      });
    } catch (e) {
      var m = String((e && e.message) || e || '');
      if (/cancel/i.test(m)) throw ApiError('Sign-in was cancelled.', 'auth');
      if (/network|timeout|unreachable/i.test(m)) throw ApiError('No internet connection. Please connect and try again.', 'network');
      if (/28444|developer console|not set up/i.test(m)) throw ApiError('Google sign-in is not set up for this app yet (Android client ID / SHA-1 mismatch).', 'config');
      throw ApiError(interactive ? 'Google sign-in did not complete. Please try again.' : 'Please sign in.', 'auth');
    }
    var r = (res && res.result) || {};
    var email = String((r.profile && r.profile.email) || emailFromJwt(r.idToken) || '').toLowerCase();
    return accept(r.accessToken && r.accessToken.token, email);
  }

  /** Re-uses the current Google session if it is still valid; falls back to silent sign-in. */
  async function ensureToken(force) {
    if (!force && token && Date.now() - tokenAt < TOKEN_LIFETIME_MS) return;
    if (refreshing) return refreshing;
    refreshing = (async function () {
      await init();
      if (!force) {
        try {
          var r = await plugins().SocialLogin.getAuthorizationCode({ provider: 'google' });
          if (r && r.accessToken) { accept(r.accessToken, emailFromJwt(r.jwt)); return; }
        } catch (e) { if (e && e.kind === 'auth') throw e; }
      }
      token = null;
      await signIn(false);
    })();
    try { await refreshing; } finally { refreshing = null; }
  }

  /** Has a usable session (used at app start). Never shows UI. */
  async function restore() {
    try { await ensureToken(false); return true; }
    catch (e) { if (e.kind === 'config') throw e; return false; }
  }

  async function signOut() {
    token = null; tokenAt = 0; userEmail = '';
    try { await init(); await plugins().SocialLogin.logout({ provider: 'google' }); } catch (e) { /* ignore */ }
  }

  function friendlyServerError(body, status) {
    var err = (body && body.error) || {};
    var detail = (err.details || [])[0] || {};
    var msg = String(detail.errorMessage || err.message || '');
    msg = msg.replace(/^(Exception|Error):\s*/i, '');
    if (status === 403 && /has not been used|disabled|SERVICE_DISABLED/i.test(msg)) return ApiError('The Apps Script API is not enabled in the Google Cloud project yet.', 'config');
    if (status === 403 && /PERMISSION_DENIED|caller does not have permission/i.test(msg)) return ApiError('Google refused access to the CRM script. Check that the API Executable deployment exists and the app uses the same Cloud project.', 'config');
    if (status === 404) return ApiError('CRM script not found. Check the Script ID and the API Executable deployment.', 'config');
    if (/Access denied/i.test(msg)) return ApiError(msg, 'auth');
    if (status === 429) return ApiError('Google is busy. Please wait a moment and try again.', 'server');
    return ApiError(msg || ('CRM server error (' + status + '). Please try again.'), 'server');
  }

  /**
   * Runs one Code.gs function, e.g. run('getAppData') or run('addClientNote', [id, text, {requestId}]).
   * Retries once with a fresh token if Google reports the token as expired.
   */
  async function run(fn, params, _retried) {
    await ensureToken(false);
    var HTTP = plugins().CapacitorHttp;
    if (!HTTP) throw ApiError('Network component missing from this build.', 'config');
    var resp;
    try {
      resp = await HTTP.request({
        url: 'https://script.googleapis.com/v1/scripts/' + encodeURIComponent(C.SCRIPT_ID) + ':run',
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        data: { 'function': fn, parameters: params || [], devMode: false },
        connectTimeout: 20000,
        readTimeout: 90000
      });
    } catch (e) {
      throw ApiError('Network problem. Please check your internet connection and try again.', 'network');
    }
    var body = resp.data;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    body = body || {};
    if (resp.status === 401 && !_retried) { token = null; await ensureToken(true); return run(fn, params, true); }
    if (resp.status === 401) throw ApiError('Your Google session expired. Please sign in again.', 'auth');
    if (resp.status >= 400) throw friendlyServerError(body, resp.status);
    if (body.error) throw friendlyServerError(body, resp.status);
    return body.response ? body.response.result : undefined;
  }

  window.TezaApi = {
    configured: configured,
    isNative: isNative,
    restore: restore,
    signIn: function () { return signIn(true); },
    signOut: signOut,
    run: run,
    email: function () { return userEmail; }
  };
})();
