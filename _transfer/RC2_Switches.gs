/** RC2_Switches.gs 0.1.1 (Claude, Dec 14, 2026). The console's Switches window. 0.1.1: OUTREACH_DAILY_CAP is live (the Outbox, console 2.2.35), so it moves from Reserved to the read-only list, with its value.
 *
 * Paul, Dec 14, 10:30 to 10:42 AM: admin switches inside the console, "just major U.S. holidays and maybe seasonal options ...
 * very soft, subtle, professional" (his pick: a thin line plus a soft accent), and "add any additional switches that you think
 * should be there ... even if they're unused flags for future connection."
 *
 * Three kinds of switch, one name and one home each:
 * 1. SITE (live with Daybook 1.10.13): season, event, end date, store notice, pause sales, artist call, calm mode.
 *    Saved in Script Property TT_SITE_EVENTS (the console's record) and sent to the shop metafield tt_site.events (json),
 *    which snippets/tt-daybook-events.liquid reads. The theme owns every public word; this file sends only keys, true/false and a date.
 * 2. CONSOLE (read only here): the switches and keys in Script Properties, shown as on, off, set or not set. Never a secret's value.
 *    Mail, date and payment switches stay out of this window on purpose: each needs Paul's own typed yes in Script Properties.
 * 3. PLANNED (reserved names, off, not connected): so a future build uses the name already here.
 *
 * Shopify: reuses RC2_Placement.gs's client (rc2PlGql_), so it needs SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET and SHOPIFY_SHOP_DOMAIN
 * (the Colors switch-on). Until then a change is saved here and marked "not on the site yet".
 * Every change writes one row to the "Switch Changes" tab. Small functions for the future admin app: rc2SwGet_, rc2SwSet_, rc2SwList_.
 * Installer: Claude. With its two server hooks removed, this file does nothing.
 */
var RC2_SW = {
  VERSION: '0.1.1',
  PROP: 'TT_SITE_EVENTS',
  NS: 'tt_site', KEY: 'events', TYPE: 'json',
  SEASONS: ['winter', 'spring', 'summer', 'fall'],
  EVENTS: ['new-year', 'memorial-day', 'independence-day', 'labor-day', 'thanksgiving', 'winter-holidays', 'showcase'],
  NOTICES: ['ship-extra-time', 'site-work'],
  FLAGS: ['pause', 'artist_call', 'calm'],
  LOG_TAB: 'Switch Changes',
  LOG_COLS: ['at_ct', 'by', 'what', 'old', 'new', 'site', 'code', 'version'],
  /* 2. read only. kind 'flag' shows on or off; kind 'key' shows only set or not set. */
  READ: [
    { key: 'ACCEPT_EMAIL_ON', kind: 'flag', what: 'Accept sends the acceptance email' },
    { key: 'DENY_MAIL_LIVE', kind: 'flag', what: 'Deny sends the decline email' },
    { key: 'DATE_MAIL_ON', kind: 'flag', what: 'The date email (waits for the share card and your yes)' },
    { key: 'LAUNCH_NOTE_ON', kind: 'flag', what: 'The launch note line' },
    { key: 'OPENING_START', kind: 'key', what: 'Opening Weekend start (you add it when the launch date is final)' },
    { key: 'OPENING_END', kind: 'key', what: 'Opening Weekend end' },
    { key: 'LAUNCH_START', kind: 'key', what: 'Daily dates start' },
    { key: 'PLACEMENT_PUSH_RELEASED_BY_PAUL', kind: 'flag', what: 'Placement and colors go to Shopify' },
    { key: 'PRINTFUL_PUSH_RELEASED_BY_PAUL', kind: 'flag', what: 'Placement goes to Printful' },
    { key: 'SHOPIFY_SHOP_DOMAIN', kind: 'key', what: 'Shopify shop address' },
    { key: 'SHOPIFY_CLIENT_ID', kind: 'key', what: 'Shopify app ID' },
    { key: 'SHOPIFY_CLIENT_SECRET', kind: 'key', what: 'Shopify app secret' },
    { key: 'PRINTFUL_API_TOKEN', kind: 'key', what: 'Printful key' },
    { key: 'VISION_API_KEY', kind: 'key', what: 'Found online check (Google Vision)' },
    { key: 'OUTREACH_DAILY_CAP', kind: 'num', what: 'Outbox: first emails a day (10 if unset; never above 20)' }
  ],
  /* 3. reserved names. Nothing reads them yet. 'connects' says which build will. */
  PLANNED: [
    { key: 'site.archive_requests', what: 'Return Showing requests open on The Archive (on by design today, D-01)', connects: 'a Daybook build, if requests ever need a pause' },
    { key: 'site.newsletter', what: 'An email sign-up line for collectors', connects: 'after a mail service is chosen (Paul)' },
    { key: 'site.gift_note', what: 'A gift note at checkout', connects: 'a Shopify checkout setting (Paul)' },
    { key: 'site.reviews', what: 'Buyer reviews on work pages', connects: 'after launch, with a reviews app (Paul)' },
    { key: 'site.intl_shipping', what: 'Ship outside the US', connects: 'Printful and Shopify shipping zones (Paul)' },
    { key: 'site.free_ship_note', what: 'A free-shipping line, for a promotion', connects: 'a Shopify discount (Paul)' },
    { key: 'BG_REMOVE_ON', what: 'Clean background step in review (L-228)', connects: 'the background removal tool, after Paul looks at the contact sheet' },
    { key: 'SOCIAL_SYNC_AUTO', what: 'Social sync runs by itself each night', connects: 'RC2_Social.gs (Arthur, after Dec 15)' },
    { key: 'ORDER_BLOCKED_COLOR_FLAG', what: 'Flag an order for a blocked color before print', connects: 'the Orders window' },
    { key: 'ADMIN_APP_MODE', what: 'The desktop admin app runs this console', connects: 'the TT Admin installer (the .exe goal)' }
  ]
};

/* ---------- read ---------- */
function rc2SwGet_() {
  var P = PropertiesService.getScriptProperties(), saved = rc2SwParse_(P.getProperty(RC2_SW.PROP)), out = { ok: true, version: RC2_SW.VERSION, saved: saved,
    seasons: RC2_SW.SEASONS, events: RC2_SW.EVENTS, notices: RC2_SW.NOTICES, today_ct: rc2SwToday_(), shopify_ready: rc2SwReady_(P),
    site: { state: 'unknown' }, props: rc2SwList_(P), planned: RC2_SW.PLANNED };
  if (out.shopify_ready) {
    var r = rc2SwShopRead_();
    if (r.err) out.site = { state: 'error', code: r.err.code };
    else out.site = { state: rc2SwCanon_(r.value) === rc2SwCanon_(saved) ? 'match' : 'differs', value: r.value };
  }
  return out;
}
function rc2SwList_(P) {
  P = P || PropertiesService.getScriptProperties();
  return RC2_SW.READ.map(function (d) {
    var v = String(P.getProperty(d.key) || '').trim(), state;
    if (d.kind === 'flag') state = /^(yes|true|on|1)$/i.test(v) ? 'on' : 'off';
    else if (d.kind === 'num') state = /^\d{1,3}$/.test(v) ? v : '10 (not set)';
    else state = v ? 'set' : 'not set';   // never the value
    return { key: d.key, what: d.what, state: state };
  });
}

/* ---------- change ---------- */
/* q: { season, event, until, notice, pause, artist_call, calm } */
function rc2SwSet_(q) {
  var want = rc2SwClean_(q || {}); if (want.err) return { ok: false, code: want.err, error: rc2SwWhy_(want.err) };
  var l = LockService.getScriptLock(); if (!l.tryLock(20000)) return { ok: false, code: 'BUSY', error: rc2SwWhy_('BUSY') };
  try {
    var P = PropertiesService.getScriptProperties(), old = rc2SwParse_(P.getProperty(RC2_SW.PROP));
    P.setProperty(RC2_SW.PROP, JSON.stringify(want.value));
    var site = 'not sent', code = 'SAVED_NOT_SENT';
    if (rc2SwReady_(P)) { var w = rc2SwShopWrite_(want.value); if (w.err) code = w.err.code; else { site = 'on the site'; code = 'SENT'; } }
    rc2SwLog_({ what: rc2SwDiff_(old, want.value), old: JSON.stringify(old), 'new': JSON.stringify(want.value), site: site, code: code });
    var g = rc2SwGet_(); g.code = code; g.ok = (code === 'SENT' || code === 'SAVED_NOT_SENT'); if (!g.ok) g.error = rc2SwWhy_(code); return g;
  } finally { try { l.releaseLock(); } catch (x) {} }
}
function rc2SwClean_(q) {
  var s = String(q.season || '').trim().toLowerCase(), e = String(q.event || '').trim().toLowerCase(), n = String(q.notice || '').trim().toLowerCase(), u = String(q.until || '').trim();
  if (s && RC2_SW.SEASONS.indexOf(s) < 0) return { err: 'BAD_SEASON' };
  if (e && RC2_SW.EVENTS.indexOf(e) < 0) return { err: 'BAD_EVENT' };
  if (n && RC2_SW.NOTICES.indexOf(n) < 0) return { err: 'BAD_NOTICE' };
  if (u && !/^\d{4}-\d{2}-\d{2}$/.test(u)) return { err: 'BAD_DATE' };
  if (u && u < rc2SwToday_()) return { err: 'DATE_PAST' };
  if (!e && !n) u = '';   // an end date only means something for an event or a notice
  var v = { v: 2, season: s, event: e, notice: n, until: u };
  RC2_SW.FLAGS.forEach(function (f) { v[f] = q[f] === true || q[f] === 'true' || q[f] === 'on'; });
  return { value: v };
}
function rc2SwWhy_(code) {
  return { BAD_SEASON: 'That season is not on the list.', BAD_EVENT: 'That event is not on the list.', BAD_NOTICE: 'That notice is not on the list.',
    BAD_DATE: 'The end date must look like 2026-12-27.', DATE_PAST: 'The end date is already past.', BUSY: 'Another change is running. Try again in a moment.',
    NO_TOKEN: 'Saved here. The Shopify keys are not set yet, so the site is unchanged.', SHOPIFY_AUTH: 'Saved here. Shopify refused the keys, so the site is unchanged.',
    SHOPIFY_SCOPE: 'Saved here. The Shopify app needs permission to change shop settings, so the site is unchanged.',
    THROTTLED: 'Saved here. Shopify asked us to slow down. Press Save again in a minute.', READBACK: 'Saved here. Shopify did not read back what was sent. Press Save again.' }[code]
    || ('Saved here. Shopify said ' + code + ', so the site is unchanged.');
}
function rc2SwDiff_(a, b) {
  var k = ['season', 'event', 'notice', 'until'].concat(RC2_SW.FLAGS), ch = k.filter(function (x) { return String(a[x]) !== String(b[x]); });
  return ch.length ? ch.join(', ') : 'saved again, no change';
}

/* ---------- Shopify (through RC2_Placement.gs's client) ---------- */
function rc2SwReady_(P) {
  if (typeof rc2PlGql_ !== 'function' || typeof rc2PlAuthMode_ !== 'function') return false;
  return !!String(P.getProperty('SHOPIFY_SHOP_DOMAIN') || '').trim() && !!rc2PlAuthMode_(P);
}
function rc2SwShopRead_() {
  if (typeof rc2PlResetRun_ === 'function') rc2PlResetRun_();
  var d = rc2PlGql_('query($ns:String!,$k:String!){shop{id metafield(namespace:$ns,key:$k){value}}}', { ns: RC2_SW.NS, k: RC2_SW.KEY });
  if (d.err) return { err: d.err };
  var mf = d.data.shop && d.data.shop.metafield;
  return { id: d.data.shop ? d.data.shop.id : '', value: rc2SwParse_(mf ? mf.value : '') };
}
function rc2SwShopWrite_(value) {
  var r = rc2SwShopRead_(); if (r.err) return r; if (!r.id) return { err: { code: 'SHOPIFY_NO_SHOP' } };
  var d = rc2PlGql_('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{key namespace} userErrors{field message code}}}',
    { m: [{ ownerId: r.id, namespace: RC2_SW.NS, key: RC2_SW.KEY, type: RC2_SW.TYPE, value: JSON.stringify(value) }] });
  if (d.err) return d;
  var ue = (d.data.metafieldsSet || {}).userErrors || [];
  if (ue.length) return { err: { code: 'SHOPIFY_' + String(ue[0].code || 'USER_ERROR').toUpperCase() } };
  var back = rc2SwShopRead_(); if (back.err) return back;
  return rc2SwCanon_(back.value) === rc2SwCanon_(value) ? { ok: true } : { err: { code: 'READBACK' } };
}

/* ---------- small helpers ---------- */
function rc2SwParse_(s) {
  var o = null; try { o = JSON.parse(String(s || '')); } catch (e) {}
  if (!o || typeof o !== 'object') o = {};
  var v = { v: 2, season: String(o.season || ''), event: String(o.event || ''), notice: String(o.notice || ''), until: String(o.until || '') };
  RC2_SW.FLAGS.forEach(function (f) { v[f] = o[f] === true; });
  return v;
}
function rc2SwCanon_(o) { o = rc2SwParse_(JSON.stringify(o || {})); return [o.season, o.event, o.notice, o.until].concat(RC2_SW.FLAGS.map(function (f) { return o[f] ? 1 : 0; })).join('|'); }
function rc2SwToday_() { return Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd'); }
function rc2SwLog_(row) {
  var book = rc2Book_(), sh = book.getSheetByName(RC2_SW.LOG_TAB), cols = RC2_SW.LOG_COLS;
  if (!sh) { sh = book.insertSheet(RC2_SW.LOG_TAB); sh.getRange(1, 1, 1, cols.length).setValues([cols]); }
  row.at_ct = (typeof rc2NowCT_ === 'function') ? rc2NowCT_() : Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd HH:mm:ss') + ' CT';
  row.by = (typeof rc2Actor_ === 'function') ? String(rc2Actor_()) : 'unknown';
  row.version = RC2_SW.VERSION;
  sh.appendRow(cols.map(function (c) { var v = String(row[c] == null ? '' : row[c]).slice(0, 500); if (typeof rc2PlScrub_ === 'function') v = rc2PlScrub_(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }));
}
