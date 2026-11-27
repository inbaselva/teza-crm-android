/* =====================================================================
   TEZA CRM — Android app screens & logic
   Uses only these existing Code.gs functions (via TezaApi.run):
     getAppData · getChangeToken · getLeadById · updateLeadStatus
     scheduleFollowUp · cancelFollowUp · addClientNote
     logContactAction · saveSettings
   ===================================================================== */
(function () {
  'use strict';

  var C = window.TEZA_CONFIG;
  var API = window.TezaApi;
  var TZ = C.TIME_ZONE;
  var NOTE_MAX = 2000;
  var LABEL = { FORM_FILLED: 'New', FOLLOW_UP: 'Follow-up', COMPLETED: 'Completed', REJECTED: 'Rejected' };
  var LONG_LABEL = { FORM_FILLED: 'New (Form Filled)', FOLLOW_UP: 'Follow-up', COMPLETED: 'Completed', REJECTED: 'Rejected' };
  var FILTERS = [['ALL', 'All'], ['FORM_FILLED', 'New'], ['FOLLOW_UP', 'Follow-up'], ['COMPLETED', 'Completed'], ['REJECTED', 'Rejected']];
  var ACT = {
    LEAD_CREATED: ['Enquiry received', 'blue', 'inbox'],
    REPEAT_MOBILE: ['Repeat mobile number', 'gold', 'repeat'],
    CALL_TAPPED: ['Call initiated', 'green', 'phone'],
    WHATSAPP_TAPPED: ['WhatsApp opened', 'green', 'chat'],
    STATUS_CHANGED: ['Status changed', '', 'swap'],
    FOLLOWUP_SCHEDULED: ['Follow-up scheduled', 'gold', 'bell'],
    FOLLOWUP_RESCHEDULED: ['Follow-up rescheduled', 'gold', 'cal'],
    FOLLOWUP_CANCELLED: ['Reminder cancelled', 'gold', 'bellOff'],
    NOTE_ADDED: ['Note added', 'blue', 'note'],
    LEAD_COMPLETED: ['Marked completed', 'green', 'check'],
    LEAD_REJECTED: ['Marked rejected', 'red', 'x'],
    LEAD_REOPENED: ['Reopened', 'blue', 'swap'],
    EMAIL_SENT: ['Email alert sent', '', 'mail'],
    EMAIL_FAILED: ['Email alert failed', 'red', 'alert'],
    CALENDAR_ERROR: ['Calendar problem', 'red', 'alert']
  };

  /* ---------- Minimal icon set (1.8px strokes) ---------- */
  var IC = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11.5h13V9"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 15.3c1.9.7 3.1 2.4 3.5 5.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    inbox: '<path d="M21 12.5h-5.5l-2 2.5h-3l-2-2.5H3"/><path d="M5.5 5h13l2.5 7.5v5.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5.5z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    phone: '<path d="M21 16.6v2.9a1.9 1.9 0 0 1-2.1 1.9A18.8 18.8 0 0 1 2.6 5.1 1.9 1.9 0 0 1 4.5 3h2.9a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.6a1.9 1.9 0 0 1-.4 2L8.3 10.5a15.2 15.2 0 0 0 5.2 5.2l1.3-1.3a1.9 1.9 0 0 1 2-.4c.8.3 1.7.6 2.6.7a1.9 1.9 0 0 1 1.6 1.9z"/>',
    chat: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6a8.4 8.4 0 1 1 15.6-4.3z"/>',
    bell: '<path d="M17.5 9a5.5 5.5 0 0 0-11 0c0 6-2.5 8-2.5 8h16s-2.5-2-2.5-8"/><path d="M13.6 20.5a1.9 1.9 0 0 1-3.2 0"/>',
    bellOff: '<path d="M13.6 20.5a1.9 1.9 0 0 1-3.2 0M17.9 12.9c-.3-1.1-.4-2.4-.4-3.9a5.5 5.5 0 0 0-8.6-4.5M6.6 6.7A5.5 5.5 0 0 0 6.5 9c0 6-2.5 8-2.5 8h13M3 3l18 18"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.2"/><path d="M15.5 8.5V5.7a2.2 2.2 0 0 0-2.2-2.2H5.7a2.2 2.2 0 0 0-2.2 2.2v7.6a2.2 2.2 0 0 0 2.2 2.2h2.8"/>',
    back: '<path d="M15 18.5 8.5 12 15 5.5"/>',
    chev: '<path d="m9.5 6 6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 4v5h-5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14.6a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1h-.2a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5v-.2a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    note: '<path d="M14 3.5H6.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V9z"/><path d="M14 3.5V9h5.5M8.5 13h7M8.5 16.5h4.5"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    alert: '<path d="M12 9.5v4M12 17h.01"/><path d="M10.4 4.3 2.6 17.8a1.8 1.8 0 0 0 1.6 2.7h15.6a1.8 1.8 0 0 0 1.6-2.7L13.6 4.3a1.8 1.8 0 0 0-3.2 0z"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    swap: '<path d="M7 16.5V4.5M3.5 8 7 4.5 10.5 8M17 7.5v12M20.5 16 17 19.5 13.5 16"/>',
    repeat: '<path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13M7 21.5 3.5 18 7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/>',
    shield: '<path d="M12 21s7.5-3.6 7.5-9.5V5.5L12 3 4.5 5.5v6C4.5 17.4 12 21 12 21z"/>',
    out: '<path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M10 16.5 14.5 12 10 7.5M14.5 12H4.5"/>'
  };
  function icon(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }

  /* ---------- State ---------- */
  var S = {
    ready: false, leads: [], settings: null,
    reasons: ['Not Interested', 'Price Issue', 'Already Purchased', 'Not Eligible', 'No Response', 'Other'],
    token: '0', view: 'home', leadId: null, filter: 'ALL', q: '',
    stack: [], activity: {}, showAllActivity: {}, busy: {}, sheet: null,
    loading: false, pollTimer: null, noteDraft: { id: null, text: '' },
    notifyPerm: 'unknown', exactAlarm: 'unknown'
  };

  /* ---------- Helpers ---------- */
  function P() { return (window.Capacitor && window.Capacitor.Plugins) || {}; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function uid() {
    var a = new Uint8Array(12);
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256); }
    return 'r-' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function istParts(d) {
    var o = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(d || new Date()).forEach(function (p) { o[p.type] = p.value; });
    o.hour = String(parseInt(o.hour, 10) % 24);
    return o;
  }
  function istDate(offsetDays) { var p = istParts(new Date(Date.now() + (offsetDays || 0) * 86400000)); return p.year + '-' + p.month + '-' + p.day; }
  function istMs(d, t) { return Date.parse(d + 'T' + t + ':00+05:30'); }
  function fmt12(t) { var a = String(t || '').split(':'); if (a.length < 2) return ''; var h = +a[0], m = +a[1]; return (h % 12 || 12) + ':' + pad(m) + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function minus(t, mins) { var a = String(t || '').split(':'); if (a.length < 2) return ''; var x = (+a[0]) * 60 + (+a[1]) - mins; while (x < 0) x += 1440; return pad(Math.floor(x / 60)) + ':' + pad(x % 60); }
  function dayLabel(d) {
    if (d === istDate(0)) return 'Today';
    if (d === istDate(1)) return 'Tomorrow';
    if (d === istDate(-1)) return 'Yesterday';
    return new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(d + 'T12:00:00+05:30'));
  }
  function greeting() { var h = +istParts().hour; return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function initials(name) {
    var w = String(name || '').replace(/[^A-Za-z஀-௿ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
  }
  function services(l) { return String(l.services || '').split(/\s*,\s*/).filter(Boolean); }
  function byId(id) { for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === id) return S.leads[i]; return null; }
  function overdue(l) { return l.status === 'FOLLOW_UP' && l.cbMs && l.cbMs < Date.now(); }
  function reminderMins() { return (S.settings && S.settings.reminderMinutes) || 15; }
  function counts() {
    var c = { ALL: S.leads.length, FORM_FILLED: 0, FOLLOW_UP: 0, COMPLETED: 0, REJECTED: 0, today: 0, due: 0 };
    var t = istDate(0);
    S.leads.forEach(function (l) {
      c[l.status]++;
      if (l.status === 'FOLLOW_UP' && l.cbDate === t) c.today++;
      if (l.status === 'FOLLOW_UP' && l.cbDate && l.cbDate <= t) c.due++;
    });
    return c;
  }
  function errText(e) { return (e && e.message) ? e.message : 'Something went wrong. Please try again.'; }

  /* ---------- Server ---------- */
  var pending = 0;
  function progress(on) {
    pending = Math.max(0, pending + (on ? 1 : -1));
    var p = $('#progress'); if (!p) return;
    if (pending) p.className = 'progress on';
    else { p.className = 'progress done'; setTimeout(function () { if (!pending) p.className = 'progress'; }, 400); }
  }
  function server(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    progress(true);
    return API.run(fn, args).then(function (r) { progress(false); return r; }, function (e) {
      progress(false);
      if (e && e.kind === 'auth') showSignin(e.message);
      throw e;
    });
  }
  /** One request per key at a time; button shows a spinner; errors become toasts. */
  function guarded(key, btn, text, work) {
    if (S.busy[key]) return Promise.resolve(null);
    S.busy[key] = true;
    var html = btn ? btn.innerHTML : '';
    if (btn) { btn.classList.add('busy'); btn.innerHTML = '<span class="spinner"></span>' + esc(text || 'Saving…'); }
    return work().catch(function (e) { if (!e || e.kind !== 'auth') toast(errText(e), 'error'); return null; })
      .then(function (r) {
        S.busy[key] = false;
        if (btn && btn.isConnected) { btn.classList.remove('busy'); btn.innerHTML = html; }
        return r;
      });
  }
  function upsert(lead) {
    for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === lead.id) { S.leads[i] = lead; return; }
    S.leads.unshift(lead);
    S.leads.sort(function (a, b) { return b.submittedMs - a.submittedMs; });
  }
  function apply(res, msg) {
    if (!res || !res.lead) return;
    upsert(res.lead);
    if (res.activity) S.activity[res.lead.id] = res.activity;
    if (res.changeToken) S.token = res.changeToken;
    Reminders.sync();
    if (res.warning) toast(res.warning, 'warn', 8000); else if (msg) toast(msg);
    render();
  }

  function loadAll(opts) {
    opts = opts || {};
    if (S.loading) return Promise.resolve(false);
    S.loading = true;
    var rb = $('[data-action="refresh"]'); if (rb && !opts.silent) rb.classList.add('spin');
    return server('getAppData').then(function (d) {
      var before = S.leads.length;
      S.leads = d.leads || [];
      S.settings = d.settings || S.settings;
      if (d.rejectionReasons && d.rejectionReasons.length) S.reasons = d.rejectionReasons;
      S.token = d.changeToken || S.token;
      if (S.ready && opts.silent && S.leads.length > before) {
        var n = S.leads.length - before;
        toast(n === 1 ? 'New enquiry received' : n + ' new enquiries received');
      }
      S.ready = true;
      if (S.view === 'detail' && !byId(S.leadId)) { S.view = 'leads'; S.leadId = null; }
      Reminders.sync();
      render();
      if (opts.toast) toast('Up to date');
      return true;
    }).catch(function (e) {
      if (e && e.kind === 'auth') return false;
      if (!S.ready) { showApp(); renderFatal(errText(e)); }
      else if (!opts.silent) toast(errText(e), 'error');
      return false;
    }).then(function (ok) {
      S.loading = false;
      if (rb) rb.classList.remove('spin');
      return ok;
    });
  }

  function checkForChanges() {
    if (!S.ready || S.loading || S.sheet || document.visibilityState !== 'visible' || !navigator.onLine) return;
    if (Object.keys(S.busy).some(function (k) { return S.busy[k]; })) return;
    API.run('getChangeToken', []).then(function (t) {
      if (t && t !== S.token) loadAll({ silent: true });
    }).catch(function () { /* next tick will retry */ });
  }
  function startPolling() {
    if (S.pollTimer) clearInterval(S.pollTimer);
    S.pollTimer = setInterval(checkForChanges, (C.POLL_SECONDS || 45) * 1000);
  }

  /* ---------- Phone reminders (exact local notifications; Google Calendar stays as backup) ---------- */
  var Reminders = {
    LN: function () { return P().LocalNotifications; },
    init: function () {
      var LN = this.LN(); if (!LN) return Promise.resolve();
      return LN.createChannel({
        id: 'callbacks', name: 'Callback reminders', description: 'Alert before each scheduled client callback',
        importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#C6A15B'
      }).catch(function () { }).then(function () {
        return LN.checkPermissions();
      }).then(function (p) {
        if (p && p.display === 'prompt') return LN.requestPermissions();
        return p;
      }).then(function (p) {
        S.notifyPerm = (p && p.display) || 'unknown';
        return LN.checkExactNotificationSetting().then(function (x) { S.exactAlarm = (x && x.exact_alarm) || 'unknown'; }).catch(function () { S.exactAlarm = 'granted'; });
      }).then(function () {
        LN.addListener('localNotificationActionPerformed', function (a) {
          var id = a && a.notification && a.notification.extra && a.notification.extra.leadId;
          if (id && S.ready) go('detail', { id: id });
        });
      }).catch(function () { });
    },
    idFor: function (leadId) {
      var h = 7; for (var i = 0; i < leadId.length; i++) h = (h * 31 + leadId.charCodeAt(i)) | 0;
      return Math.abs(h % 2000000000) + 1;
    },
    sync: function () {
      var LN = this.LN(); if (!LN || S.notifyPerm !== 'granted') return;
      var self = this, mins = reminderMins(), now = Date.now();
      var wanted = S.leads.filter(function (l) { return l.status === 'FOLLOW_UP' && l.cbMs && l.cbMs - mins * 60000 > now + 5000; });
      LN.getPending().then(function (p) {
        var mine = (p && p.notifications || []).filter(function (n) { return n.extra && n.extra.type === 'callback'; });
        return mine.length ? LN.cancel({ notifications: mine.map(function (n) { return { id: n.id }; }) }) : null;
      }).then(function () {
        if (!wanted.length) return;
        return LN.schedule({
          notifications: wanted.map(function (l) {
            var svc = services(l)[0] || 'Client callback';
            return {
              id: self.idFor(l.id),
              title: 'Callback in ' + mins + ' min · ' + l.name,
              body: fmt12(l.cbTime) + ' · ' + svc + (l.mobileDisplay ? ' · ' + l.mobileDisplay : '') + '\nTap to open the client.',
              largeBody: fmt12(l.cbTime) + ' · ' + svc + (l.mobileDisplay ? ' · ' + l.mobileDisplay : '') + '\nTap to open the client.',
              schedule: { at: new Date(l.cbMs - mins * 60000), allowWhileIdle: true },
              channelId: 'callbacks',
              smallIcon: 'ic_stat_teza',
              iconColor: '#C6A15B',
              autoCancel: true,
              extra: { type: 'callback', leadId: l.id }
            };
          })
        });
      }).catch(function () { /* Calendar reminder remains as backup */ });
    }
  };

  /* ---------- Navigation ---------- */
  var TABS = [['home', 'Home', 'home'], ['leads', 'Leads', 'users'], ['followups', 'Follow-ups', 'clock'], ['calendar', 'Calendar', 'cal'], ['more', 'More', 'more']];
  function tabOf(view) { return view === 'detail' ? (S.stack.length ? tabOf(S.stack[S.stack.length - 1].view) : 'leads') : view === 'settings' ? 'more' : view; }

  function go(view, opts) {
    opts = opts || {};
    if (S.sheet) closeSheet();
    var isTab = TABS.some(function (t) { return t[0] === view; });
    if (isTab && opts.fromTab) S.stack = [];
    else if (!opts.noPush && (view !== S.view || opts.id !== S.leadId)) S.stack.push({ view: S.view, id: S.leadId, filter: S.filter });
    if (S.stack.length > 20) S.stack.shift();
    S.view = view;
    S.leadId = view === 'detail' ? opts.id : null;
    if (opts.filter) S.filter = opts.filter;
    if (opts.resetSearch) S.q = '';
    render();
    window.scrollTo(0, 0);
    if (view === 'detail') refreshDetail(S.leadId);
  }
  function back() {
    if (S.sheet) { if (!document.querySelector('.sheet .busy')) closeSheet(); return true; }
    var prev = S.stack.pop();
    if (prev) { S.view = prev.view; S.leadId = prev.id; S.filter = prev.filter || S.filter; render(); window.scrollTo(0, 0); return true; }
    if (S.view !== 'home') { S.view = 'home'; S.leadId = null; render(); return true; }
    return false;
  }

  function renderTabs() {
    var c = counts(), active = tabOf(S.view);
    var badge = { leads: c.FORM_FILLED, followups: c.due };
    $('#tabbar').innerHTML = TABS.map(function (t) {
      var n = badge[t[0]] || 0;
      return '<button type="button" class="tab' + (active === t[0] ? ' active' : '') + '" data-action="tab" data-view="' + t[0] + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' +
        icon(t[2]) + '<span>' + t[1] + '</span>' + (n ? '<span class="tab-badge">' + (n > 99 ? '99+' : n) + '</span>' : '') + '</button>';
    }).join('');
  }

  /* ---------- Rendering ---------- */
  function render() {
    if (!S.ready) return;
    renderTabs();
    var focusSearch = document.activeElement && document.activeElement.id === 'q';
    var caret = focusSearch ? document.activeElement.selectionStart : 0;
    if ($('#noteText')) S.noteDraft = { id: S.leadId, text: $('#noteText').value };
    var html = ({ home: vHome, leads: vLeads, followups: vFollowups, calendar: vCalendar, more: vMore, settings: vSettings, detail: vDetail }[S.view] || vHome)();
    $('#main').innerHTML = '<section class="screen">' + html + '</section>';
    if (focusSearch && $('#q')) { $('#q').focus(); try { $('#q').setSelectionRange(caret, caret); } catch (e) { } }
    if ($('#noteText') && S.noteDraft.id === S.leadId && S.noteDraft.text) { $('#noteText').value = S.noteDraft.text; updateCounter(); }
  }
  function renderFatal(msg) {
    $('#main').innerHTML = '<section class="screen"><div class="overline">TEZA FINANCE</div><h1 class="title">Could not load</h1>' +
      '<div class="banner error" style="margin-top:18px">' + icon('alert') + '<div>' + esc(msg) + '</div></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-action="retry">' + icon('refresh') + 'Try again</button></section>';
  }
  function head(over, title, sub, actions) {
    return '<div class="screen-head"><div><div class="overline">' + esc(over) + '</div><h1 class="title">' + esc(title) + '</h1>' +
      (sub ? '<div class="subtitle">' + esc(sub) + '</div>' : '') + '</div>' + (actions ? '<div class="head-actions">' + actions + '</div>' : '') + '</div>';
  }
  function refreshBtn() { return '<button type="button" class="icon-btn" data-action="refresh" aria-label="Refresh">' + icon('refresh') + '</button>'; }
  function empty(ic, t, x) { return '<div class="empty"><div class="empty-ic">' + icon(ic) + '</div><div class="empty-title">' + esc(t) + '</div>' + (x ? '<div class="empty-text">' + esc(x) + '</div>' : '') + '</div>'; }
  function telLink(l, cls, inner) { return l.tel ? '<a class="' + cls + '" href="tel:' + esc(l.tel) + '" data-action="call" data-id="' + esc(l.id) + '">' + inner + '</a>' : '<span class="' + cls + ' off" aria-disabled="true">' + inner + '</span>'; }
  function waLink(l, cls, inner) { return l.wa ? '<a class="' + cls + '" href="https://wa.me/' + esc(l.wa) + '" data-action="wa" data-id="' + esc(l.id) + '">' + inner + '</a>' : '<span class="' + cls + ' off" aria-disabled="true">' + inner + '</span>'; }
  function row(l, right) {
    return '<button type="button" class="row" data-action="open" data-id="' + esc(l.id) + '"><span class="avatar">' + esc(initials(l.name)) + '</span>' +
      '<span class="row-main"><span class="row-title" style="display:block">' + esc(l.name) + '</span><span class="row-sub" style="display:block">' + esc(services(l)[0] || 'Service not specified') + '</span></span>' +
      '<span class="row-end">' + right + '</span></button>';
  }

  /* Home */
  function vHome() {
    var c = counts(), t = istDate(0);
    var today = S.leads.filter(function (l) { return l.status === 'FOLLOW_UP' && l.cbDate === t; }).sort(function (a, b) { return a.cbMs - b.cbMs; });
    var late = S.leads.filter(function (l) { return overdue(l) && l.cbDate < t; });
    var next = today.filter(function (l) { return l.cbMs >= Date.now(); })[0];
    var name = (S.settings && S.settings.owner ? 'Inbaselva' : '');
    var tiles = [['ALL', 'Total', 'all', 'leads'], ['FORM_FILLED', 'New', 'new', 'leads'], ['FOLLOW_UP', 'Follow-up', 'follow', 'followups'], ['COMPLETED', 'Completed', 'done', 'leads'], ['REJECTED', 'Rejected', 'rej', 'leads'], ['today', 'Today', 'gold', 'followups']];
    return head(new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()), greeting() + (name ? ', ' + name : ''), '', refreshBtn()) +
      (late.length ? '<div class="banner warn">' + icon('alert') + '<div><b>' + late.length + ' overdue callback' + (late.length === 1 ? '' : 's') + '</b> from earlier days.</div><button type="button" class="btn btn-outline" data-action="tab" data-view="followups">Review</button></div>' : '') +
      '<div class="hero"><div class="hero-top"><div><div class="hero-label">Today\'s callbacks</div><div class="hero-figure">' + c.today + '</div>' +
      '<div class="hero-caption">' + (next ? 'Next: ' + esc(next.name) + ' at ' + esc(fmt12(next.cbTime)) : (c.today ? 'All of today\'s callbacks are done or due' : 'No callbacks scheduled for today')) + '</div></div>' +
      '<span class="hero-chip">Reminder ' + reminderMins() + ' min before</span></div>' +
      '<div class="hero-split"><button type="button" data-action="nav" data-view="leads" data-filter="FORM_FILLED"><b>' + c.FORM_FILLED + '</b><span>New enquiries</span></button>' +
      '<button type="button" data-action="tab" data-view="followups"><b>' + c.FOLLOW_UP + '</b><span>Pending follow-ups</span></button></div></div>' +
      '<div class="tiles">' + tiles.map(function (k) {
        return '<button type="button" class="tile" data-action="' + (k[3] === 'leads' ? 'nav' : 'tab') + '" data-view="' + k[3] + '"' + (k[3] === 'leads' ? ' data-filter="' + k[0] + '"' : '') + '>' +
          '<div class="tile-value">' + c[k[0]] + '</div><div class="tile-label"><span class="dot ' + k[2] + '"></span>' + k[1] + '</div></button>';
      }).join('') + '</div>' +
      '<div class="section-label">Today\'s schedule<button type="button" class="link" data-action="tab" data-view="calendar">Calendar</button></div>' +
      '<div class="list">' + (today.length ? today.map(function (l) { return row(l, '<span class="row-time' + (overdue(l) ? ' over' : '') + '">' + esc(fmt12(l.cbTime)) + '</span>'); }).join('') : '<div class="empty-row">Nothing scheduled for today.</div>') + '</div>' +
      '<div class="section-label">Recent enquiries<button type="button" class="link" data-action="nav" data-view="leads" data-filter="ALL">View all</button></div>' +
      '<div class="list">' + (S.leads.length ? S.leads.slice(0, 5).map(function (l) { return row(l, '<span class="pill st-' + l.status + '">' + LABEL[l.status] + '</span>'); }).join('') : '<div class="empty-row">New form enquiries will appear here automatically.</div>') + '</div>';
  }

  /* Leads */
  function filtered() {
    var q = S.q.trim().toLowerCase(), d = q.replace(/\D/g, '');
    return S.leads.filter(function (l) {
      if (S.filter !== 'ALL' && l.status !== S.filter) return false;
      if (!q) return true;
      return l.name.toLowerCase().indexOf(q) > -1 || (l.email || '').toLowerCase().indexOf(q) > -1 ||
        (l.services || '').toLowerCase().indexOf(q) > -1 || l.id.toLowerCase().indexOf(q) > -1 ||
        (d.length >= 3 && (String(l.mobileRaw).replace(/\D/g, '').indexOf(d) > -1 || String(l.tel).indexOf(d) > -1));
    });
  }
  function vLeads() {
    var c = counts(), list = filtered();
    return head('Clients', S.filter === 'ALL' ? 'All leads' : LONG_LABEL[S.filter], 'Newest enquiries first', refreshBtn()) +
      '<label class="search">' + icon('search') + '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Name, mobile, email, service or Lead ID" value="' + esc(S.q) + '" aria-label="Search clients"></label>' +
      '<div class="segments" role="tablist">' + FILTERS.map(function (f) {
        return '<button type="button" class="seg' + (S.filter === f[0] ? ' active' : '') + '" data-action="filter" data-filter="' + f[0] + '" role="tab" aria-selected="' + (S.filter === f[0]) + '">' + f[1] + '<i>' + c[f[0]] + '</i></button>';
      }).join('') + '</div>' +
      (S.q ? '<div class="count-line">' + list.length + ' match' + (list.length === 1 ? '' : 'es') + '</div>' : '') +
      (list.length ? '<div class="cards">' + list.map(card).join('') + '</div>' : empty(S.q ? 'search' : 'inbox', S.q ? 'No matching clients' : 'Nothing here yet', S.q ? 'Try another name or number.' : 'New enquiries from your form appear automatically.'));
  }
  function cbLine(l) {
    if (!l.cbMs) return '';
    var o = overdue(l);
    return '<div class="card-callback' + (o ? ' over' : '') + '">' + icon('bell') + esc(dayLabel(l.cbDate) + ' · ' + fmt12(l.cbTime)) + (o ? ' · Overdue' : '') + '</div>';
  }
  function card(l) {
    var id = esc(l.id), svc = services(l);
    return '<article class="card' + (l.repeatCount ? ' repeat' : '') + '">' +
      '<div class="card-body" role="button" tabindex="0" data-action="open" data-id="' + id + '">' +
        '<div class="card-top"><span class="avatar' + (l.repeatCount ? ' gold' : '') + '">' + esc(initials(l.name)) + '</span><div style="min-width:0">' +
        '<div class="card-name">' + esc(l.name) + '</div><div class="card-date">' + esc(l.submittedAt) + '</div></div></div>' +
        '<div class="card-services">' + (svc.length ? svc.map(function (s) { return '<span class="svc">' + esc(s) + '</span>'; }).join('') : '<span class="svc">Service not specified</span>') + '</div>' +
        '<div class="card-mobile' + (l.mobileValid || !l.mobileRaw ? '' : ' bad') + '">' + icon('phone') + esc(l.mobileDisplay || 'No number') + (l.mobileValid || !l.mobileRaw ? '' : ' · check number') + '</div>' +
        '<div class="card-meta"><span class="pill st-' + l.status + '">' + LABEL[l.status] + '</span>' + (l.repeatCount ? '<span class="pill repeat">Repeat ×' + (l.repeatCount + 1) + '</span>' : '') + '</div>' +
        cbLine(l) +
      '</div>' +
      '<div class="card-actions">' + telLink(l, 'act call', icon('phone') + '<span>Call</span>') + waLink(l, 'act wa', icon('chat') + '<span>WhatsApp</span>') +
        '<button type="button" class="act follow" data-action="follow" data-id="' + id + '">' + icon('bell') + '<span>' + (l.cbMs ? 'Reschedule' : 'Follow-up') + '</span></button></div></article>';
  }

  /* Follow-ups */
  function vFollowups() {
    var f = S.leads.filter(function (l) { return l.status === 'FOLLOW_UP'; });
    var timed = f.filter(function (l) { return l.cbMs; }).sort(function (a, b) { return a.cbMs - b.cbMs; });
    var groups = [['Overdue', timed.filter(overdue)], ['Upcoming', timed.filter(function (l) { return !overdue(l); })], ['No time set', f.filter(function (l) { return !l.cbMs; })]];
    return head('Pipeline', 'Follow-ups', f.length + ' client' + (f.length === 1 ? '' : 's') + ' awaiting a callback', refreshBtn()) +
      (f.length ? groups.map(function (g) { return g[1].length ? '<div class="section-label">' + g[0] + ' · ' + g[1].length + '</div><div class="cards">' + g[1].map(card).join('') + '</div>' : ''; }).join('')
        : empty('clock', 'No pending follow-ups', 'Tap Follow-up on any client to schedule a callback.'));
  }

  /* Calendar (agenda) */
  function vCalendar() {
    var items = S.leads.filter(function (l) { return l.status === 'FOLLOW_UP' && l.cbMs; }).sort(function (a, b) { return a.cbMs - b.cbMs; });
    var byDay = {}, order = [];
    items.forEach(function (l) { var k = overdue(l) && l.cbDate < istDate(0) ? 'Overdue' : dayLabel(l.cbDate); if (!byDay[k]) { byDay[k] = []; order.push(k); } byDay[k].push(l); });
    if (order.indexOf('Overdue') > 0) { order.splice(order.indexOf('Overdue'), 1); order.unshift('Overdue'); }
    return head('Schedule', 'Calendar', 'Every reminder is also in your Google Calendar', refreshBtn()) +
      (S.notifyPerm !== 'granted' || S.exactAlarm === 'denied' ? reminderBanner() : '') +
      (order.length ? order.map(function (k) {
        return '<div class="section-label">' + esc(k) + ' · ' + byDay[k].length + '</div><div class="list">' + byDay[k].map(function (l) {
          return row(l, '<span class="row-time' + (overdue(l) ? ' over' : '') + '">' + esc(fmt12(l.cbTime)) + '</span>');
        }).join('') + '</div>';
      }).join('') : empty('cal', 'No callbacks scheduled', 'Scheduled follow-ups will appear here by day.'));
  }
  function reminderBanner() {
    if (S.notifyPerm !== 'granted') return '<div class="banner warn">' + icon('bell') + '<div><b>Notifications are off.</b> Allow them so the app can alert you before callbacks.</div><button type="button" class="btn btn-outline" data-action="allow-notify">Allow</button></div>';
    return '<div class="banner warn">' + icon('bell') + '<div><b>Exact reminders are off.</b> Allow "Alarms & reminders" so alerts arrive on time.</div><button type="button" class="btn btn-outline" data-action="allow-exact">Allow</button></div>';
  }

  /* More & settings */
  function vMore() {
    var c = counts();
    var item = function (ic, t, s, attrs, n) {
      return '<button type="button" class="menu-item" ' + attrs + '><span class="menu-ic">' + icon(ic) + '</span><span class="menu-text"><span class="menu-title" style="display:block">' + esc(t) + '</span><span class="menu-sub">' + esc(s) + '</span></span>' +
        (n != null ? '<span class="menu-count">' + n + '</span>' : '') + '<span class="chev">' + icon('chev') + '</span></button>';
    };
    return head('TEZA FINANCE', 'More') +
      '<div class="menu">' +
        item('check', 'Completed', 'Clients successfully closed', 'data-action="nav" data-view="leads" data-filter="COMPLETED"', c.COMPLETED) +
        item('x', 'Rejected', 'Closed without conversion', 'data-action="nav" data-view="leads" data-filter="REJECTED"', c.REJECTED) +
        item('users', 'All clients', 'Every enquiry received', 'data-action="nav" data-view="leads" data-filter="ALL"', c.ALL) +
      '</div><div class="section-label">App</div><div class="menu">' +
        item('gear', 'Settings', 'Alerts, reminders and account', 'data-action="nav" data-view="settings"', null) +
        item('refresh', 'Refresh data', 'Reload everything from your database', 'data-action="refresh"', null) +
      '</div>';
  }
  function vSettings() {
    var st = S.settings || {}, me = API.email() || st.signedInAs || '';
    var kv = function (k, v, raw) { return '<div class="kv"><dt>' + esc(k) + '</dt><dd>' + (raw ? v : esc(v || '—')) + '</dd></div>'; };
    return '<div class="topnav"><button type="button" class="back" data-action="back">' + icon('back') + 'Back</button></div>' +
      head('Preferences', 'Settings') +
      '<div class="panel"><div class="panel-title">New-enquiry email</div><div class="field"><label class="label" for="notifyEmail">Send alerts to</label>' +
        '<input id="notifyEmail" class="input" type="email" inputmode="email" autocomplete="email" maxlength="254" value="' + esc(st.notificationEmail || '') + '">' +
        '<div class="error hidden" id="notifyErr"></div></div><button type="button" class="btn btn-navy btn-block" data-action="save-settings">Save email</button></div>' +
      '<div class="panel"><div class="panel-title">Reminders</div><dl style="margin:0">' +
        kv('Phone alert', reminderMins() + ' minutes before') +
        kv('Notifications', S.notifyPerm === 'granted' ? '<span class="ok">Allowed</span>' : '<span class="bad">Off</span>', true) +
        kv('Exact timing', S.exactAlarm === 'denied' ? '<span class="bad">Off</span>' : '<span class="ok">On</span>', true) +
        kv('Google Calendar', 'Popup ' + reminderMins() + ' min before (backup)') +
        kv('Time zone', 'India (IST)') + '</dl>' +
        (S.notifyPerm !== 'granted' ? '<button type="button" class="btn btn-outline btn-block" style="margin-top:14px" data-action="allow-notify">Allow notifications</button>' : '') +
        (S.notifyPerm === 'granted' && S.exactAlarm === 'denied' ? '<button type="button" class="btn btn-outline btn-block" style="margin-top:14px" data-action="allow-exact">Allow exact reminders</button>' : '') +
        '<div class="hint">Alerts use your phone\'s notification sound. Silent mode and Do Not Disturb can mute them; add TEZA CRM to Do Not Disturb exceptions for audible reminders.</div></div>' +
      '<div class="panel"><div class="panel-title">Account</div><dl style="margin:0">' +
        kv('Signed in as', me) + kv('Authorised owner', C.OWNER_EMAIL) +
        kv('Access', me === C.OWNER_EMAIL ? '<span class="ok">Private · owner only</span>' : '<span class="bad">Check account</span>', true) + '</dl>' +
        '<button type="button" class="btn btn-outline btn-block" style="margin-top:14px" data-action="signout">' + icon('out') + 'Sign out</button></div>' +
      '<div class="panel"><div class="panel-title">About</div><dl style="margin:0">' + kv('Application', 'TEZA CRM') + kv('Version', C.VERSION) + kv('Backend', 'Google Apps Script · TEZA_CRM_DATABASE') + '</dl></div>';
  }

  /* Client profile */
  function vDetail() {
    var l = byId(S.leadId);
    if (!l) return '<div class="loading"><span class="spinner"></span>Loading client…</div>';
    var id = esc(l.id), svc = services(l), closed = l.status === 'COMPLETED' || l.status === 'REJECTED';
    var kv = function (k, v, raw) { return '<div class="kv"><dt>' + esc(k) + '</dt><dd>' + (raw ? v : esc(v || '—')) + '</dd></div>'; };
    var note = l.status === 'COMPLETED' ? '<div class="status-note">Completed on <b>' + esc(l.completedAt || '—') + '</b></div>'
      : l.status === 'REJECTED' ? '<div class="status-note">Rejected on <b>' + esc(l.rejectedAt || '—') + '</b> · ' + esc(l.rejectReason || 'No reason') + '</div>' : '';
    var acts = S.activity[l.id];
    return '<div class="topnav"><button type="button" class="back" data-action="back">' + icon('back') + 'Back</button>' +
      '<button type="button" class="icon-btn" data-action="refresh-detail" data-id="' + id + '" aria-label="Refresh client">' + icon('refresh') + '</button></div>' +
      '<div class="profile"><div class="profile-head"><span class="avatar lg' + (l.repeatCount ? ' gold' : '') + '">' + esc(initials(l.name)) + '</span><div style="min-width:0">' +
        '<h1 class="profile-name selectable">' + esc(l.name) + '</h1><div class="profile-date">' + esc(l.submittedAt) + '</div></div></div>' +
        '<div class="profile-tags">' + svc.map(function (s) { return '<span class="svc">' + esc(s) + '</span>'; }).join('') +
          '<span class="pill st-' + l.status + '">' + LABEL[l.status] + '</span>' + (l.repeatCount ? '<span class="pill repeat">Repeat mobile · ' + l.repeatCount + ' earlier</span>' : '') + '</div>' +
        '<div class="quick">' + telLink(l, 'quick-btn call', '<span class="quick-ic">' + icon('phone') + '</span>Call') + waLink(l, 'quick-btn wa', '<span class="quick-ic">' + icon('chat') + '</span>WhatsApp') +
          '<button type="button" class="quick-btn' + (l.mobileRaw ? '' : ' off') + '" data-action="copy" data-id="' + id + '"><span class="quick-ic">' + icon('copy') + '</span>Copy</button></div>' +
        (!l.mobileValid && l.mobileRaw ? '<div class="warn-note">"' + esc(l.mobileRaw) + '" is not a valid 10-digit Indian mobile number, so Call and WhatsApp are disabled.</div>' : '') +
      '</div>' +
      '<div class="panel"><div class="panel-title">Outcome</div><div class="status-grid">' +
        '<button type="button" class="status-btn follow' + (l.status === 'FOLLOW_UP' ? ' current' : '') + '" data-action="follow" data-id="' + id + '">' + icon('bell') + (l.cbMs ? 'Reschedule' : 'Follow-up') + '</button>' +
        '<button type="button" class="status-btn done' + (l.status === 'COMPLETED' ? ' current' : '') + '" data-action="complete" data-id="' + id + '"' + (l.status === 'COMPLETED' ? ' disabled' : '') + '>' + icon('check') + 'Completed</button>' +
        '<button type="button" class="status-btn rej' + (l.status === 'REJECTED' ? ' current' : '') + '" data-action="reject" data-id="' + id + '"' + (l.status === 'REJECTED' ? ' disabled' : '') + '>' + icon('x') + 'Rejected</button>' +
      '</div>' + note + (closed || l.status === 'FOLLOW_UP' ? '<button type="button" class="text-btn" data-action="reopen" data-id="' + id + '">' + icon('swap') + 'Move back to New</button>' : '') + '</div>' +
      '<div class="panel"><div class="panel-title">Next callback</div>' +
        (l.cbMs ? '<div class="callback' + (overdue(l) ? ' over' : '') + '"><div class="callback-when">' + esc(l.cbDisplay) + '</div>' +
          '<div class="callback-rem">' + icon('bell') + (overdue(l) ? 'Overdue · reschedule or update the outcome' : 'Alert at ' + esc(fmt12(minus(l.cbTime, reminderMins()))) + ' · also in Google Calendar') + '</div>' +
          '<div class="callback-actions"><button type="button" class="btn btn-outline" data-action="follow" data-id="' + id + '">' + icon('cal') + 'Reschedule</button>' +
          '<button type="button" class="btn btn-soft-danger" data-action="cancel-cb" data-id="' + id + '">' + icon('bellOff') + 'Cancel</button></div></div>'
          : '<div class="muted-line">No callback scheduled.</div><button type="button" class="btn btn-primary btn-block" data-action="follow" data-id="' + id + '">' + icon('bell') + 'Schedule follow-up</button>') +
      '</div>' +
      '<div class="panel"><div class="panel-title">Client details</div><dl style="margin:0">' +
        kv('Mobile', l.mobileDisplay || 'Not provided') +
        kv('Email', l.email ? '<a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a>' : 'Not provided', true) +
        kv('City', l.city || 'Not provided') + kv('Service', l.services || 'Not specified') +
        kv('Submitted', l.submittedAt) + kv('Status', LONG_LABEL[l.status]) +
        kv('Last contacted', l.lastContactedAt || 'Not yet') + kv('Lead ID', l.id) + '</dl></div>' +
      '<div class="panel"><div class="panel-title">Requirement</div><div class="enquiry selectable">' + esc(l.requirement || 'No details provided.') + '</div></div>' +
      '<div class="panel"><div class="panel-title">Add note</div>' +
        (l.latestNote ? '<div class="note-latest"><b>Latest · </b>' + esc(l.latestNote) + '</div>' : '') +
        '<textarea id="noteText" class="textarea" maxlength="' + NOTE_MAX + '" placeholder="e.g. Interested in family health cover; wants to discuss with spouse."></textarea>' +
        '<div class="note-foot"><span class="counter" id="noteCount">0 / ' + NOTE_MAX + '</span><button type="button" class="btn btn-navy" data-action="save-note" data-id="' + id + '">' + icon('note') + 'Save note</button></div></div>' +
      '<div class="panel"><div class="panel-title">Activity</div>' + (acts ? timeline(l.id, acts) : '<div class="loading"><span class="spinner"></span>Loading history…</div>') + '</div>' +
      '<div class="lead-id">' + esc(l.id) + '</div>';
  }
  function timeline(id, acts) {
    if (!acts.length) return '<div class="muted-line" style="margin:0">No activity yet.</div>';
    var list = S.showAllActivity[id] ? acts : acts.slice(0, 8);
    return '<ul class="timeline">' + list.map(function (a) {
      var m = ACT[a.type] || [a.type, '', 'info'];
      return '<li class="tl"><span class="tl-ic ' + m[1] + '">' + icon(m[2]) + '</span><div class="tl-body"><div class="tl-title">' + esc(m[0]) + '</div>' +
        (a.details ? '<div class="tl-text">' + esc(a.details) + '</div>' : '') + '<div class="tl-time">' + esc(a.when) + '</div></div></li>';
    }).join('') + '</ul>' + (acts.length > 8 && !S.showAllActivity[id] ? '<button type="button" class="text-btn" data-action="all-activity" data-id="' + esc(id) + '">Show all ' + acts.length + ' entries</button>' : '');
  }
  function refreshDetail(id) {
    if (!id) return;
    server('getLeadById', id).then(function (r) {
      if (!r || !r.lead) return;
      upsert(r.lead); S.activity[id] = r.activity || [];
      if (S.view === 'detail' && S.leadId === id) render();
    }).catch(function (e) {
      if (e && e.kind === 'auth') return;
      if (!byId(id)) { toast(errText(e), 'error'); back(); } else { S.activity[id] = S.activity[id] || []; if (S.view === 'detail') render(); }
    });
  }
  function updateCounter() {
    var t = $('#noteText'), c = $('#noteCount'); if (!t || !c) return;
    c.textContent = t.value.length + ' / ' + NOTE_MAX; c.className = 'counter' + (t.value.length > NOTE_MAX ? ' over' : '');
  }

  /* ---------- Bottom sheets ---------- */
  function openSheet(o) {
    S.sheet = o;
    var root = $('#sheetRoot');
    root.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><div class="sheet-grip"></div>' +
      '<div class="sheet-head"><div class="sheet-title' + (o.danger ? ' danger' : '') + '" id="sheetTitle">' + esc(o.title) + '</div>' + (o.sub ? '<div class="sheet-sub">' + esc(o.sub) + '</div>' : '') + '</div>' +
      '<div class="sheet-body">' + o.body + '</div>' +
      '<div class="sheet-foot"><button type="button" class="btn btn-outline" data-action="sheet-cancel">' + esc(o.cancel || 'Cancel') + '</button>' +
      '<button type="button" class="btn ' + (o.okClass || 'btn-primary') + '" id="sheetOk" data-action="sheet-ok">' + esc(o.ok || 'Confirm') + '</button></div></div>';
    root.classList.add('open'); root.setAttribute('aria-hidden', 'false');
    if (o.onOpen) o.onOpen();
  }
  function closeSheet() {
    var root = $('#sheetRoot');
    root.classList.remove('open'); root.setAttribute('aria-hidden', 'true');
    S.sheet = null;
    setTimeout(function () { if (!S.sheet) root.innerHTML = ''; }, 220);
  }

  function sheetFollow(id) {
    var l = byId(id); if (!l) return;
    var mins = reminderMins(), closed = l.status === 'COMPLETED' || l.status === 'REJECTED';
    var h = +istParts().hour, today = istDate(0);
    var d0 = l.cbDate && l.cbDate >= today ? l.cbDate : (h >= 21 && !l.cbTime ? istDate(1) : today);
    var t0 = l.cbTime || (h < 21 ? pad(h + 1) + ':00' : '10:00');
    var rid = uid();
    openSheet({
      title: l.cbMs ? 'Reschedule callback' : 'Schedule follow-up', sub: l.name,
      ok: closed ? 'Reopen & save' : 'Save reminder', okClass: 'btn-primary',
      body: (closed ? '<div class="notice">' + icon('alert') + '<div>This client is <b>' + LABEL[l.status] + '</b>. Saving reopens it as a Follow-up. History is kept.</div></div>' : '') +
        '<div class="grid-2"><div class="field"><label class="label" for="fuDate">Date</label><input id="fuDate" class="input" type="date" min="' + today + '" value="' + esc(d0) + '"></div>' +
        '<div class="field"><label class="label" for="fuTime">Callback time</label><input id="fuTime" class="input" type="time" value="' + esc(t0) + '"></div></div>' +
        '<div class="error hidden" id="fuErr"></div><div class="preview" id="fuPrev"></div>',
      onOpen: function () {
        var u = function () {
          var d = $('#fuDate').value, t = $('#fuTime').value;
          $('#fuPrev').innerHTML = icon('bell') + (d && t ? '<div>Callback <b>' + esc(dayLabel(d)) + ' · ' + esc(fmt12(t)) + '</b><br>Phone alert and Calendar reminder at <b>' + esc(fmt12(minus(t, mins))) + '</b></div>' : '<div>Choose a date and time.</div>');
        };
        $('#fuDate').addEventListener('input', u); $('#fuTime').addEventListener('input', u); u();
      },
      onOk: function (btn) {
        var d = $('#fuDate').value, t = ($('#fuTime').value || '').slice(0, 5), err = $('#fuErr');
        var bad = function (m) { err.textContent = m; err.classList.remove('hidden'); };
        if (!d || !t) return bad('Please choose both a date and a time.');
        if (istMs(d, t) < Date.now() + 60000) return bad('That time has passed. Please choose a future time.');
        err.classList.add('hidden');
        guarded('follow:' + id, btn, 'Saving…', function () { return server('scheduleFollowUp', id, d, t, { requestId: rid, confirm: closed }); })
          .then(function (r) { if (!r) return; closeSheet(); apply(r, 'Follow-up saved · alert at ' + fmt12(minus(t, mins))); });
      }
    });
  }
  function sheetComplete(id) {
    var l = byId(id); if (!l || l.status === 'COMPLETED') return;
    var rid = uid();
    openSheet({
      title: 'Mark as completed', sub: l.name, ok: 'Mark completed', okClass: 'btn-green',
      body: '<p class="confirm">The completion time will be recorded.' + (l.cbMs ? ' The callback on <b>' + esc(l.cbDisplay) + '</b> and its reminders will be cancelled.' : '') + '</p>',
      onOk: function (btn) {
        guarded('status:' + id, btn, 'Saving…', function () { return server('updateLeadStatus', id, 'COMPLETED', { confirm: true, requestId: rid }); })
          .then(function (r) { if (!r) return; closeSheet(); apply(r, l.name + ' marked completed'); });
      }
    });
  }
  function sheetReject(id) {
    var l = byId(id); if (!l || l.status === 'REJECTED') return;
    var rid = uid(), chosen = '';
    openSheet({
      title: 'Mark as rejected', sub: l.name, danger: true, ok: 'Reject client', okClass: 'btn-danger',
      body: '<p class="confirm" style="margin-bottom:14px">Choose a reason.' + (l.cbMs ? ' Pending reminders will be cancelled.' : '') + '</p>' +
        '<div class="reasons">' + S.reasons.map(function (r) { return '<button type="button" class="reason" data-reason="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') + '</div><div class="error hidden" id="rjErr"></div>',
      onOpen: function () {
        $$('.reason', $('#sheetRoot')).forEach(function (b) {
          b.addEventListener('click', function () {
            chosen = b.getAttribute('data-reason');
            $$('.reason', $('#sheetRoot')).forEach(function (x) { x.classList.toggle('on', x === b); });
            $('#rjErr').classList.add('hidden');
          });
        });
      },
      onOk: function (btn) {
        if (!chosen) { var e = $('#rjErr'); e.textContent = 'Please choose a reason.'; e.classList.remove('hidden'); return; }
        guarded('status:' + id, btn, 'Saving…', function () { return server('updateLeadStatus', id, 'REJECTED', { reason: chosen, confirm: true, requestId: rid }); })
          .then(function (r) { if (!r) return; closeSheet(); apply(r, l.name + ' marked rejected'); });
      }
    });
  }
  function sheetReopen(id) {
    var l = byId(id); if (!l) return;
    var rid = uid();
    openSheet({
      title: 'Move back to New', sub: l.name, ok: 'Move to New', okClass: 'btn-navy',
      body: '<p class="confirm">The client returns to New leads. Activity history is kept.' + (l.cbMs ? ' The pending callback and its reminders will be cancelled.' : '') + '</p>',
      onOk: function (btn) {
        guarded('status:' + id, btn, 'Saving…', function () { return server('updateLeadStatus', id, 'FORM_FILLED', { confirm: true, requestId: rid }); })
          .then(function (r) { if (!r) return; closeSheet(); apply(r, l.name + ' moved to New'); });
      }
    });
  }
  function sheetCancelCb(id) {
    var l = byId(id); if (!l || !l.cbMs) return;
    var rid = uid();
    openSheet({
      title: 'Cancel callback', sub: l.name, danger: true, ok: 'Cancel callback', okClass: 'btn-danger', cancel: 'Keep',
      body: '<p class="confirm">The callback on <b>' + esc(l.cbDisplay) + '</b>, its phone alert and its Google Calendar event will be removed. The client stays in Follow-ups.</p>',
      onOk: function (btn) {
        guarded('cancel:' + id, btn, 'Cancelling…', function () { return server('cancelFollowUp', id, { requestId: rid }); })
          .then(function (r) { if (!r) return; closeSheet(); apply(r, 'Callback cancelled'); });
      }
    });
  }

  /* ---------- Other actions ---------- */
  var noteReq = {};
  function saveNote(id, btn) {
    var t = $('#noteText'), text = t ? t.value.trim() : '';
    if (!text) { toast('Type a note first', 'warn'); if (t) t.focus(); return; }
    if (text.length > NOTE_MAX) { toast('Note is too long', 'warn'); return; }
    var k = id + '|' + text, rid = noteReq[k] || (noteReq[k] = uid());
    guarded('note:' + id, btn, 'Saving…', function () { return server('addClientNote', id, text, { requestId: rid }); })
      .then(function (r) { if (!r) return; delete noteReq[k]; S.noteDraft = { id: null, text: '' }; if ($('#noteText')) $('#noteText').value = ''; apply(r, 'Note saved'); });
  }
  function logContact(id, kind) {
    API.run('logContactAction', [id, kind]).then(function () { if (S.view === 'detail' && S.leadId === id) refreshDetail(id); }).catch(function () { });
  }
  function copyNumber(id) {
    var l = byId(id); if (!l) return;
    var v = l.mobileValid ? l.tel : l.mobileRaw;
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(ta); toast(ok ? 'Number copied' : 'Number: ' + v, ok ? '' : 'warn');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast('Number copied'); }, fallback); else fallback();
  }
  function saveSettings(btn) {
    var i = $('#notifyEmail'), e = $('#notifyErr'), v = i.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { e.textContent = 'Please enter a valid email address.'; e.classList.remove('hidden'); i.classList.add('invalid'); return; }
    e.classList.add('hidden'); i.classList.remove('invalid');
    guarded('settings', btn, 'Saving…', function () { return server('saveSettings', { notificationEmail: v }); })
      .then(function (st) { if (!st) return; S.settings = st; render(); toast('Alert email saved'); });
  }

  /* ---------- Toasts ---------- */
  function toast(msg, type, ms) {
    var w = $('#toasts'), el = document.createElement('div');
    el.className = 'toast ' + (type || ''); el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = icon(type === 'error' || type === 'warn' ? 'alert' : 'check') + '<span></span>';
    el.querySelector('span').textContent = msg;
    w.appendChild(el); while (w.children.length > 3) w.removeChild(w.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 250); }, ms || (type === 'error' ? 6000 : 2800));
  }

  /* ---------- Screens: boot / sign-in / app ---------- */
  function bars(style) { try { P().SystemBars && P().SystemBars.setStyle({ style: style }); } catch (e) { } }
  function bootMsg(t) { var m = $('#bootMsg'); if (m) m.textContent = t; }
  function hideBoot() { var b = $('#boot'); if (!b || b.classList.contains('hidden')) return; b.classList.add('fade'); setTimeout(function () { b.classList.add('hidden'); }, 360); }
  function showSignin(msg) {
    S.ready = false;
    if (S.sheet) closeSheet();
    $('#app').classList.add('hidden'); $('#signin').classList.remove('hidden'); hideBoot(); bars('DARK');
    var e = $('#signinError');
    if (msg) { e.textContent = msg; e.classList.remove('hidden'); } else e.classList.add('hidden');
    var b = $('#signinBtn'); b.disabled = false; b.lastElementChild.textContent = 'Continue with Google';
  }
  function showApp() { $('#signin').classList.add('hidden'); $('#app').classList.remove('hidden'); hideBoot(); bars('LIGHT'); }

  function enterApp() {
    bootMsg('Loading your clients…');
    return loadAll().then(function (ok) {
      if (!ok) return;
      showApp(); startPolling(); Reminders.init().then(function () { Reminders.sync(); if (S.view === 'calendar' || S.view === 'settings') render(); });
    });
  }

  function signInClicked() {
    var b = $('#signinBtn'), e = $('#signinError');
    b.disabled = true; b.lastElementChild.textContent = 'Signing in…'; e.classList.add('hidden');
    API.signIn().then(function () {
      $('#signin').classList.add('hidden'); $('#boot').classList.remove('hidden', 'fade');
      return enterApp();
    }).catch(function (err) { showSignin(errText(err)); });
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.id === 'sheetRoot') { if (!document.querySelector('#sheetOk.busy')) closeSheet(); return; }
    var t = e.target.closest('[data-action]'); if (!t || t.disabled || t.classList.contains('off')) return;
    var a = t.getAttribute('data-action'), id = t.getAttribute('data-id');
    switch (a) {
      case 'tab': go(t.getAttribute('data-view'), { fromTab: true, filter: t.getAttribute('data-view') === 'leads' ? 'ALL' : null, resetSearch: true }); break;
      case 'nav': go(t.getAttribute('data-view'), { filter: t.getAttribute('data-filter'), resetSearch: true }); break;
      case 'filter': S.filter = t.getAttribute('data-filter'); render(); break;
      case 'open': go('detail', { id: id }); break;
      case 'back': back(); break;
      case 'call': logContact(id, 'CALL'); break;      // the tel: link itself opens the dialler
      case 'wa': logContact(id, 'WHATSAPP'); break;    // the wa.me link itself opens WhatsApp
      case 'copy': copyNumber(id); break;
      case 'follow': sheetFollow(id); break;
      case 'complete': sheetComplete(id); break;
      case 'reject': sheetReject(id); break;
      case 'reopen': sheetReopen(id); break;
      case 'cancel-cb': sheetCancelCb(id); break;
      case 'save-note': saveNote(id, t); break;
      case 'all-activity': S.showAllActivity[id] = true; render(); break;
      case 'refresh-detail': refreshDetail(id); toast('Client refreshed'); break;
      case 'save-settings': saveSettings(t); break;
      case 'refresh': loadAll({ toast: true }); break;
      case 'retry': loadAll(); break;
      case 'allow-notify': P().LocalNotifications && P().LocalNotifications.requestPermissions().then(function (p) { S.notifyPerm = p.display; Reminders.sync(); render(); }).catch(function () { }); break;
      case 'allow-exact': P().LocalNotifications && P().LocalNotifications.changeExactNotificationSetting().then(function (x) { S.exactAlarm = x.exact_alarm; Reminders.sync(); render(); }).catch(function () { }); break;
      case 'signout': API.signOut().then(function () { S.leads = []; S.activity = {}; S.stack = []; S.view = 'home'; showSignin('Signed out.'); }); break;
      case 'sheet-cancel': if (!document.querySelector('#sheetOk.busy')) closeSheet(); break;
      case 'sheet-ok': if (S.sheet && S.sheet.onOk) S.sheet.onOk(t); break;
    }
  });
  var qTimer;
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') { clearTimeout(qTimer); var v = e.target.value; qTimer = setTimeout(function () { S.q = v; render(); }, 150); }
    else if (e.target.id === 'noteText') updateCounter();
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && t.getAttribute('role') === 'button' && t.hasAttribute('data-action')) { e.preventDefault(); t.click(); }
  });
  window.addEventListener('online', function () { $('#offline').classList.add('hidden'); checkForChanges(); });
  window.addEventListener('offline', function () { $('#offline').classList.remove('hidden'); });
  setInterval(function () { if (S.ready && !S.sheet && S.view !== 'detail' && document.visibilityState === 'visible') render(); }, 60000);

  /* ---------- Start ---------- */
  function start() {
    $('#signinBtn').addEventListener('click', signInClicked);
    if (!navigator.onLine) $('#offline').classList.remove('hidden');
    var App = P().App;
    if (App) {
      App.addListener('backButton', function () { if (!S.ready) { App.minimizeApp(); return; } if (!back()) App.minimizeApp(); });
      App.addListener('resume', function () { checkForChanges(); Reminders.sync(); });
    }
    var hideSplash = function () { try { P().SplashScreen && P().SplashScreen.hide({ fadeOutDuration: 250 }); } catch (e) { } };
    bars('DARK');
    if (!API.isNative()) { hideSplash(); showSignin('Please open TEZA CRM from the installed Android app.'); return; }
    if (!API.configured()) { hideSplash(); showSignin('App setup is incomplete: the Script ID and Google client ID have not been added yet.'); return; }
    bootMsg('Securing your session…');
    setTimeout(hideSplash, 150);
    API.restore().then(function (ok) {
      if (ok) return enterApp();
      showSignin('');
    }).catch(function (e) { showSignin(errText(e)); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
