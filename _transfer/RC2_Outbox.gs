/** RC2_Outbox.gs 0.1.1 (Claude, Dec 14, 2026). 0.1.1: the window checks that Google has approved sending (send_ok) and says so plainly if not.
 * 0.1.0: The console's Outbox: Paul sends the artists@ drafts himself, one or a whole group, with no AI in the step.
 *
 * Paul, Dec 14, 11:42 AM: "in Grokbot, he opens an email box, and it'll show like 1 of 20 ... there's a send button ... send all ...
 * Is there a way to incorporate some type of functionality like that inside the admin console ... remove AI's interaction but still have that step work perfectly."
 * Paul's yes for Gmail's compose permission: Claude's chat, 11:46 AM ("Yes, click Allow").
 *
 * How it works
 * - Arthur's team writes the drafts in artists@ Gmail as today. The Outbox lists every draft that has a recipient.
 * - Drafts that are the same email to different people form a group (same subject once the recipient's own name is set aside).
 * - Each draft is checked before it can be sent. Held (it can't go): no valid address; an email word Tempered Tees doesn't use; an unfilled
 *   placeholder; the Founding rate (D-182: never in outreach); Oswego (hard limit 10); the same subject already sent to that address in 30 days.
 *   Look (it can go): more than one recipient; an attachment; a follow-up to someone already written to.
 * - The daily cap: OUTREACH_DAILY_CAP (Script Property; 10 if unset, the D-143 pace), never above 20 (the safety ceiling). Sends count from the log.
 * - Sending is Paul's press of Send or Send all in the console. Nothing here sends on its own: no trigger, no timer.
 * - Every send writes one row to the "Outbox Sent" tab (the console book, artists@; hard limit 16), which Arthur reads.
 * - It runs only as artists@temperedtees.com, so no outreach can leave from ironbishopforge@ (hard limit 8).
 * Small functions for the future admin app: rc2ObList_, rc2ObSend_, rc2ObCheck_.
 * Installer: Claude. Without its two server hooks this file does nothing.
 */
var RC2_OB = {
  VERSION: '0.1.1',
  SENDER: 'artists@temperedtees.com',
  CAP_PROP: 'OUTREACH_DAILY_CAP', CAP_DEFAULT: 10, CAP_CEILING: 20,
  MAX_DRAFTS: 150, SEND_GAP_MS: 1500, DUP_DAYS: 30,
  LOG_TAB: 'Outbox Sent',
  LOG_COLS: ['at_ct', 'by', 'draft_id', 'to', 'subject', 'group', 'result', 'code', 'version'],
  /* Words Tempered Tees doesn't use in its emails (the glossary and CLAUDE.md). The % sign is fine here: the pay line carries it (D-182). */
  WORDS: ['royalty', 'royalties', 'percent', 'limited edition', 'drop', 'drops', 'piece', 'pieces', 'design', 'designs', 'of 10', 'ten requests',
    'get paid', 'last chance', 'selling fast', 'almost gone', 'sold out', 'limited time', 'human-made', 'own spotlight', 'day to itself', 'founding'],
  PLACEHOLDER: /\{\{|\}\}|\{[a-z _]{2,20}\}|\[(first )?name\]|\[artist\]|\[your name\]|<name>/i, PLACEHOLDER_CAPS: /\bXXX+\b|\bTBD\b/,
  OSWEGO: /oswego/i
};

/* ---------- list ---------- */
function rc2ObList_() {
  var who = rc2ObSender_(); if (!who.ok) return who;
  var drafts = GmailApp.getDrafts().slice(0, RC2_OB.MAX_DRAFTS), log = rc2ObLog_(), sentToday = rc2ObSentToday_(log), cap = rc2ObCap_();
  var items = drafts.map(function (d) { return rc2ObCheck_(d, log); }).filter(function (x) { return x; });
  items.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });   // oldest first, the order Arthur's cards use
  var groups = {}, order = [];
  items.forEach(function (x) { if (!groups[x.group]) { groups[x.group] = { key: x.group, subject: x.subject, items: [] }; order.push(x.group); } groups[x.group].items.push(x); });
  return { ok: true, version: RC2_OB.VERSION, sender: who.email, cap: cap, ceiling: RC2_OB.CAP_CEILING, sent_today: sentToday, left_today: Math.max(0, cap - sentToday),
    send_ok: rc2ObSendOk_(), total: items.length, ready: items.filter(function (x) { return !x.held.length; }).length, groups: order.map(function (k) { return groups[k]; }) };
}
/* One draft, read and checked. Returns null for a draft with no recipient at all (a note to self, a half-written reply). */
function rc2ObCheck_(d, log) {
  var m = d.getMessage(), to = String(m.getTo() || '').trim(); if (!to) return null;
  var subj = String(m.getSubject() || '').trim(), body = String(m.getPlainBody() || ''), addrs = rc2ObAddrs_(to), name = rc2ObName_(to);
  var held = [], look = [], low = (subj + '\n' + body).toLowerCase();
  if (!addrs.length) held.push('No valid email address.');
  if (addrs.length > 1) look.push('More than one recipient (' + addrs.length + ').');
  if (String(m.getCc() || '').trim() || String(m.getBcc() || '').trim()) look.push('Has Cc or Bcc.');
  var bad = RC2_OB.WORDS.filter(function (w) { return new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(low); });
  if (bad.length) held.push('Words we don\'t use: ' + bad.map(function (w) { return '"' + w + '"'; }).join(', ') + (bad.indexOf('founding') >= 0 ? ' (the Founding rate stays out of outreach, D-182)' : '') + '.');
  if (RC2_OB.PLACEHOLDER.test(subj + ' ' + body) || RC2_OB.PLACEHOLDER_CAPS.test(subj + ' ' + body)) held.push('A placeholder was never filled in (like {name}).');
  if (!subj) held.push('No subject.');
  if (RC2_OB.OSWEGO.test(to + ' ' + low)) held.push('Mentions Oswego: no marketing aimed at Oswego (hard limit 10). Check by hand.');
  addrs.forEach(function (a) {
    if (rc2ObSentBefore_(log, a, subj)) held.push('Already sent this same email to ' + a + ' in the last ' + RC2_OB.DUP_DAYS + ' days.');
    else if (rc2ObWritten_(log, a)) look.push('A follow-up: we have written to ' + a + ' before.');
  });
  if (m.getAttachments({ includeInlineImages: false }).length) look.push('Has an attachment.');
  var key = rc2ObGroupKey_(subj, name);
  return { id: d.getId(), at: Utilities.formatDate(m.getDate(), 'America/Chicago', 'yyyy-MM-dd HH:mm'), to: to, name: name, addrs: addrs, subject: subj,
    group: key, body: body.slice(0, 6000), body_cut: body.length > 6000, held: held, look: look };
}

/* The header button's number: drafts that have a recipient (fast; the full checks run when the window opens). */
function rc2ObCount_() { var who = rc2ObSender_(); if (!who.ok) return { ok: true, n: 0 }; var n = 0; GmailApp.getDraftMessages().forEach(function (m) { if (String(m.getTo() || '').trim()) n++; }); return { ok: true, n: n }; }

/* ---------- send ---------- */
/* q: { ids: [draft ids], expect: number of drafts Paul saw } -> sends in the order given, each re-checked, stopping at the cap. */
function rc2ObSend_(q) {
  var who = rc2ObSender_(); if (!who.ok) return who;
  var ids = (q && q.ids || []).map(String).filter(function (x) { return /^[\w-]{4,80}$/.test(x); });
  if (!ids.length) return { ok: false, code: 'NOTHING', error: 'Nothing to send.' };
  if (!rc2ObSendOk_()) return { ok: false, code: 'AUTH', error: 'Google has not approved sending yet. On a PC: script editor, Run rc2_outboxSelfTest, then Allow.' };
  if (ids.length > RC2_OB.CAP_CEILING) return { ok: false, code: 'TOO_MANY', error: 'At most ' + RC2_OB.CAP_CEILING + ' at a time.' };
  var l = LockService.getScriptLock(); if (!l.tryLock(30000)) return { ok: false, code: 'BUSY', error: 'Another send is running. Try again in a minute.' };
  var done = [], t0 = Date.now();
  try {
    var log = rc2ObLog_(), cap = rc2ObCap_(), sent = rc2ObSentToday_(log), byId = {};
    GmailApp.getDrafts().forEach(function (d) { byId[d.getId()] = d; });
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], d = byId[id];
      if (sent >= cap) { done.push({ id: id, result: 'not sent', code: 'CAP', note: 'Today\'s cap of ' + cap + ' is reached.' }); continue; }
      if (Date.now() - t0 > 240000) { done.push({ id: id, result: 'not sent', code: 'TIME', note: 'Stopped to stay inside Google\'s time limit. Press Send again.' }); continue; }
      if (!d) { done.push({ id: id, result: 'not sent', code: 'GONE', note: 'This draft is no longer in Gmail (sent or deleted there).' }); continue; }
      var c = rc2ObCheck_(d, log);
      if (!c) { done.push({ id: id, result: 'not sent', code: 'NO_TO', note: 'No recipient.' }); continue; }
      if (c.held.length) { done.push({ id: id, to: c.to, subject: c.subject, result: 'held', code: 'HELD', note: c.held.join(' ') }); continue; }
      try {
        d.send(); sent++;
        var row = { draft_id: id, to: c.addrs.join(', '), subject: c.subject, group: c.group, result: 'sent', code: 'SENT' };
        rc2ObWrite_(row); log.push({ to: row.to.toLowerCase(), subject: c.subject.toLowerCase(), result: 'sent', at: rc2ObNow_() });
        done.push({ id: id, to: c.to, subject: c.subject, result: 'sent', code: 'SENT' });
        if (i < ids.length - 1) Utilities.sleep(RC2_OB.SEND_GAP_MS);   // a steady pace, not a burst
      } catch (e) {
        var msg = String(e && e.message || e).slice(0, 160);
        rc2ObWrite_({ draft_id: id, to: c.addrs.join(', '), subject: c.subject, group: c.group, result: 'failed', code: 'GMAIL', }); done.push({ id: id, to: c.to, subject: c.subject, result: 'failed', code: 'GMAIL', note: msg });
        if (/limit|quota|too many/i.test(msg)) { for (var j = i + 1; j < ids.length; j++) done.push({ id: ids[j], result: 'not sent', code: 'QUOTA', note: 'Gmail\'s sending limit. Try tomorrow.' }); break; }
      }
    }
  } finally { try { l.releaseLock(); } catch (x) {} }
  var n = done.filter(function (x) { return x.result === 'sent'; }).length;
  return { ok: true, sent: n, done: done, list: q && q.light ? null : rc2ObList_() };   // light: the console sends one at a time and refreshes the list once at the end
}

/* ---------- helpers ---------- */
function rc2ObSender_() {
  var e = ''; try { e = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (x) {}
  return e === RC2_OB.SENDER ? { ok: true, email: e } : { ok: false, code: 'WRONG_SENDER', error: 'The Outbox sends only as ' + RC2_OB.SENDER + '. This copy runs as ' + (e || 'an unknown account') + '.' };
}
function rc2ObCap_() {
  var v = parseInt(PropertiesService.getScriptProperties().getProperty(RC2_OB.CAP_PROP), 10);
  return Math.max(0, Math.min(RC2_OB.CAP_CEILING, isFinite(v) && v >= 0 ? v : RC2_OB.CAP_DEFAULT));
}
function rc2ObAddrs_(to) { return (String(to).match(/[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map(function (a) { return a.toLowerCase(); }).filter(function (a, i, s) { return s.indexOf(a) === i; }); }
function rc2ObName_(to) { var m = String(to).match(/^\s*"?([^"<]+?)"?\s*</); return m ? m[1].trim() : ''; }
/* The template behind a subject: the recipient's own name words are set aside, so "A note for Ana" and "A note for Ben" match. */
function rc2ObGroupKey_(subj, name) {
  var s = ' ' + String(subj).toLowerCase() + ' ';
  String(name).toLowerCase().split(/[^a-z0-9']+/).filter(function (w) { return w.length > 1; }).forEach(function (w) { s = s.split(new RegExp('([^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[^a-z0-9])', 'g')).join('$1…'); });
  return s.replace(/\s+/g, ' ').trim() || '(no subject)';
}
function rc2ObNow_() { return (typeof rc2NowCT_ === 'function') ? rc2NowCT_() : Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd HH:mm:ss') + ' CT'; }
function rc2ObToday_() { return Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd'); }
function rc2ObLog_() {
  var sh = rc2Book_().getSheetByName(RC2_OB.LOG_TAB); if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, RC2_OB.LOG_COLS.length).getDisplayValues();
  return v.map(function (r) { return { at: r[0], to: String(r[3]).toLowerCase(), subject: String(r[4]).toLowerCase(), result: r[6] }; });
}
function rc2ObSentToday_(log) { var t = rc2ObToday_(); return log.filter(function (r) { return r.result === 'sent' && String(r.at).slice(0, 10) === t; }).length; }
function rc2ObSentBefore_(log, addr, subj) {
  var cut = Utilities.formatDate(new Date(Date.now() - RC2_OB.DUP_DAYS * 864e5), 'America/Chicago', 'yyyy-MM-dd'), s = String(subj).toLowerCase();
  return log.some(function (r) { return r.result === 'sent' && r.subject === s && r.to.indexOf(addr) >= 0 && String(r.at).slice(0, 10) >= cut; });
}
function rc2ObWritten_(log, addr) { return log.some(function (r) { return r.result === 'sent' && r.to.indexOf(addr) >= 0; }); }
function rc2ObWrite_(row) {
  var book = rc2Book_(), sh = book.getSheetByName(RC2_OB.LOG_TAB), cols = RC2_OB.LOG_COLS;
  if (!sh) { sh = book.insertSheet(RC2_OB.LOG_TAB); sh.getRange(1, 1, 1, cols.length).setValues([cols]); sh.setFrozenRows(1); }
  row.at_ct = rc2ObNow_(); row.by = (typeof rc2Actor_ === 'function') ? String(rc2Actor_()) : 'unknown'; row.version = RC2_OB.VERSION;
  sh.appendRow(cols.map(function (c) { var v = String(row[c] == null ? '' : row[c]).slice(0, 400); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }));
}

/* Run once from the editor (Paul or Claude): makes a draft to artists@ itself and sends it through the same path, so Gmail's permission is
   asked for and proved without writing to anyone outside. */
/* True once Google has approved every permission the script asks for (sending included). A failed check never blocks. */
function rc2ObSendOk_() {
  try { return ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL).getAuthorizationStatus() !== ScriptApp.AuthorizationStatus.REQUIRED; } catch (e) { return true; }
}
function rc2_outboxSelfTest() {
  var who = rc2ObSender_(); if (!who.ok) throw new Error(who.error);
  var d = GmailApp.createDraft(RC2_OB.SENDER, 'Outbox self-test ' + rc2ObNow_(), 'A test from the console Outbox to its own address. Nothing went to anyone else.');
  var c = rc2ObCheck_(d, rc2ObLog_()); d.send();
  rc2ObWrite_({ draft_id: d.getId(), to: RC2_OB.SENDER, subject: c.subject, group: c.group, result: 'self-test', code: 'SELF' });
  Logger.log('Outbox self-test sent to ' + RC2_OB.SENDER + '. Held: ' + JSON.stringify(c.held) + ' Look: ' + JSON.stringify(c.look));
}
