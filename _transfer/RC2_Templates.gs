/** RC2_Templates.gs 0.1.0 (Claude, Dec 14, 2026). The console's email template library.
 * Paul, Dec 14, 3:00 PM (voice): "is there a way to have the email template in a library that's visible? ... if I could open them up,
 * then I could adjust the template on the fly ... as well as the ability to maybe add a new template". Button answer: "Yes, live with undo".
 * 3:01 PM: "an automatic flag in the emails if uh, forbidden word is used I guess, like uh, drop".
 *
 * How it works
 * - Every template lives in the console book, tab "Email Templates": one row per saved field, never edited or deleted.
 *   The newest row for a template and field is the current text. Undo = restore an older version (it is copied as a new row).
 * - Templates the console sends itself (Accept, Accept for a signed artist, Send back, Deny): a saved edit becomes what the console
 *   sends next (rc2TplOverlay_ swaps the text in before each email is built). With no saved row, the built-in text is used.
 * - Outreach templates (first email, follow-up) and Paul's own templates are kept here for Arthur's drafts and for copy.
 * - Every save is checked: banned words block the save (D- rows on words); a [TOKEN] the console can't fill blocks it;
 *   a structural token that went missing (like [ADJUSTMENT: ...]) blocks it. Nothing here sends an email.
 */
var RC2_TL = {
  VERSION: '0.1.0',
  TAB: 'Email Templates',
  COLS: ['at_ct', 'by', 'template', 'field', 'version', 'kind', 'text', 'note'],
  MAX_TEXT: 12000,
  // banned in emails (public words rule); "founding" is allowed only in the Accept email's founding block (D-182)
  WORDS: ['royalty', 'royalties', 'percent', '24 hours', 'limited edition', 'drop', 'drops', 'piece', 'pieces', 'design', 'designs',
    'of 10', 'ten requests', 'get paid', 'last chance', 'selling fast', 'almost gone', 'sold out', 'limited time', 'human-made',
    'human made', 'own spotlight', 'day to itself', 'founding'],
  FOUNDING_OK: { 'accept.founding': true },
  ALLOW: ['Design Schedule'],   // the agreement's own name for a document (v1.24); "design" stays banned everywhere else
  SAMPLE: { ARTIST_FIRST_NAME: 'Ana', ARTIST: 'Ana Rivera', DESIGN: 'Night Heron', SUB_ID: 'TT-D-0042', TITLES: 'Night Heron', LINK: 'https://submit.temperedtees.com/studio/?t=sample',
    BACKGROUND: '(the background question shows here when Paul marks a work "ask")', FOUNDING: '(the Founding block shows here while fewer than 50 artists have signed)',
    OTHER_WORKS: '(the other works in the set show here)', OTHER_LINES: 'Blue Fox (work 2 of 2): Please send a larger file.', Name: 'Ana', 'DROP DATE': '', 'SHIRT #': '' }
};

/* The templates. "console" ones read and write the live text the console sends; the others only live in the tab. */
function rc2TlDefs_() {
  var T = (typeof RC2_TEMPLATES !== 'undefined') ? RC2_TEMPLATES : {}, later = (typeof RC2_LATER_BODY !== 'undefined') ? RC2_LATER_BODY : '';
  var A = T.accept || {}, S = T.send_back || {}, D = T.deny || {};
  var base = ['ARTIST_FIRST_NAME', 'ARTIST', 'DESIGN', 'SUB_ID'];
  return [
    { id: 'accept', title: 'Accept email', group: 'console', when: 'Sent by the console when you press Accept (one email per artist set).', fields: [
      { f: 'subject', label: 'Subject (one work)', builtin: A.subject, tokens: base },
      { f: 'set_subject', label: 'Subject (several works)', builtin: A.set_subject, tokens: base },
      { f: 'body', label: 'Body', builtin: A.body, tokens: base.concat(['BACKGROUND', 'FOUNDING', 'OTHER_WORKS']), keep: ['BACKGROUND', 'FOUNDING', 'OTHER_WORKS'] },
      { f: 'founding', label: 'Founding Artist block (shows while fewer than 50 have signed)', builtin: A.founding, tokens: [] },
      { f: 'set_other', label: 'Other works in the set', builtin: A.set_other, tokens: ['OTHER_LINES', 'SUB_ID'], keep: ['OTHER_LINES'] },
      { f: 'background_one', label: 'Background question (one work)', builtin: A.background_one, tokens: ['TITLES'], keep: ['TITLES'] },
      { f: 'background_many', label: 'Background question (several works)', builtin: A.background_many, tokens: ['TITLES'], keep: ['TITLES'] }] },
    { id: 'accept_later', title: 'Accept email, artist already signed', group: 'console', when: 'Sent instead of the Accept body when the artist has already signed the agreement.', fields: [
      { f: 'body', label: 'Body', builtin: later, tokens: base.concat(['LINK', 'BACKGROUND', 'OTHER_WORKS']), keep: ['LINK', 'BACKGROUND', 'OTHER_WORKS'] }] },
    { id: 'send_back', title: 'Send back email', group: 'console', when: 'Sent by the console when you press Send back. Your note replaces [ADJUSTMENT: ...].', fields: [
      { f: 'subject', label: 'Subject', builtin: S.subject, tokens: base },
      { f: 'body', label: 'Body', builtin: S.body, tokens: base.concat(['ADJUSTMENT']), keep: ['ADJUSTMENT'] }] },
    { id: 'deny', title: 'Deny email', group: 'console', when: 'Sent by the console when you press Deny.', fields: [
      { f: 'subject', label: 'Subject', builtin: D.subject, tokens: base },
      { f: 'body', label: 'Body', builtin: D.body, tokens: base }] },
    { id: 'outreach_first', title: 'Outreach: first email (middle block)', group: 'outreach', when: 'Arthur puts this between each artist\'s personal opener and the signature. Approved Dec 13, 10:36 PM.', fields: [
      { f: 'body', label: 'Middle block', builtin: "Here's how it would work. Your name goes on your work's page, and it costs you nothing. We print and ship every order. You earn 15% of every sale, never less than $2 a shirt. That rises to 20% as your sales grow. The full terms are in our artist agreement.\n\nEach work is featured on the site for a day, then joins The Archive. We're open to artists 18 and older who live in the US.\n\nYou can get a feel for it at TemperedTees.com. It's a preview for now. Want me to send you the details? Or if you'd like to jump right in, submit.TemperedTees.com takes a few images of your work, up to 7 MB each. If it's not for you, no need to reply.\n\nAnd if you know another artist who'd be a good fit, I'd be grateful if you passed this along.", tokens: [] }] },
    { id: 'outreach_followup', title: 'Outreach: follow-up', group: 'outreach', when: 'Arthur\'s follow-up cards. Approved Dec 13, 10:41 PM; "my earlier note" from Dec 14, 12:06 PM.', fields: [
      { f: 'subject', label: 'Subject', builtin: 'Re: Your art on a shirt, with your name on it', tokens: [] },
      { f: 'body', label: 'Body', builtin: "Hi [Name],\n\nJust following up in case my earlier note got buried. I'd still love to see your work on Tempered Tees.\n\nIt costs you nothing, and we print and ship every order. You earn 15% of every sale, never less than $2 a shirt.\n\nYou can get a feel for it at TemperedTees.com. If you'd like to send a work, submit.TemperedTees.com takes a few images. Any clear JPG, PNG or WEBP is fine for review, up to 7 MB each. If we select it, we'll ask for a larger print file then.\n\nIf it's not for you, just reply \"no thanks\" and I won't follow up again.\n\nThanks,\nPaul Blanchard\nTempered Tees LLC\nP.O. Box 114\nSugar Grove, Illinois 60554", tokens: ['Name'] }] }
  ];
}

/* ---------- reading ---------- */
function rc2TlRows_() {
  var sh = rc2Book_().getSheetByName(RC2_TL.TAB); if (!sh || sh.getLastRow() < 2) return [];
  var g = sh.getRange(1, 1, sh.getLastRow(), RC2_TL.COLS.length).getValues(), h = g[0].map(String);
  return g.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); o.version = Number(o.version) || 0; return o; });
}
function rc2TlCurrent_(rows) {   // newest row per template.field
  var cur = {}; rows.forEach(function (r) { var k = r.template + '.' + r.field; if (!cur[k] || r.version >= cur[k].version) cur[k] = r; }); return cur;
}
function rc2TlAll_(rows) {
  var cur = rc2TlCurrent_(rows), defs = rc2TlDefs_(), seen = {};
  defs.forEach(function (d) { seen[d.id] = 1; });
  // Paul's own templates: any template id that starts with "c_"
  var mine = {};
  rows.forEach(function (r) { if (/^c_/.test(r.template) && !seen[r.template]) { (mine[r.template] = mine[r.template] || {})[r.field] = 1; } });
  Object.keys(mine).forEach(function (id) {
    defs.push({ id: id, title: '', group: 'mine', when: 'Your template. Kept here for drafts and copy; the console does not send it.', fields: [
      { f: 'subject', label: 'Subject', builtin: '', tokens: ['Name'] }, { f: 'body', label: 'Body', builtin: '', tokens: ['Name'] }] });
  });
  return defs.map(function (d) {
    var t = cur[d.id + '.title'];
    var out = { id: d.id, title: (t && t.kind !== 'builtin' && String(t.text)) || d.title, group: d.group, when: d.when, versions: 0, edited: '', fields: [] };
    d.fields.forEach(function (fd) {
      var c = cur[d.id + '.' + fd.f], useB = !c || c.kind === 'builtin';
      out.fields.push({ f: fd.f, label: fd.label, text: useB ? String(fd.builtin || '') : String(c.text), builtin: String(fd.builtin || ''), edited: !useB, tokens: fd.tokens, keep: fd.keep || [] });
      if (c) { out.versions = Math.max(out.versions, c.version); if (String(c.at_ct) > out.edited) out.edited = String(c.at_ct); }
    });
    return out;
  });
}
function rc2TlList_() {
  var all = rc2TlAll_(rc2TlRows_());
  return { ok: true, version: RC2_TL.VERSION, words: RC2_TL.WORDS, allow: RC2_TL.ALLOW, sample: RC2_TL.SAMPLE, templates: all };
}

/* ---------- checking ---------- */
function rc2TlCheck_(id, f, text, fd) {
  var bad = [], look = [], s = String(text == null ? '' : text);
  if (s.length > RC2_TL.MAX_TEXT) bad.push('Too long (' + s.length + ' characters; the limit is ' + RC2_TL.MAX_TEXT + ').');
  var plain = s.replace(/\[[^\]]*\]/g, ' ');
  RC2_TL.ALLOW.forEach(function (p) { plain = plain.split(p).join(' '); });
  plain = plain.toLowerCase();   // words inside [TOKENS] are not checked ([DESIGN] is a token, not a word)
  var hits = RC2_TL.WORDS.filter(function (w) {
    if (w === 'founding' && RC2_TL.FOUNDING_OK[id + '.' + f]) return false;
    return new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(plain);
  });
  if (hits.length) bad.push('Words we don\'t use: ' + hits.map(function (w) { return '"' + w + '"'; }).join(', ') + '.');
  if (fd) {
    var toks = (s.match(/\[([^\]:]+)(:[^\]]*)?\]/g) || []).map(function (t) { return t.replace(/^\[|\]$/g, '').split(':')[0].trim(); });
    var unknown = toks.filter(function (t) { return fd.tokens.indexOf(t) < 0; });
    if (unknown.length) bad.push('The console can\'t fill ' + unknown.map(function (t) { return '[' + t + ']'; }).join(', ') + '. Use one of: ' + (fd.tokens.length ? fd.tokens.map(function (t) { return '[' + t + ']'; }).join(' ') : 'none') + '.');
    (fd.keep || []).forEach(function (t) { if (toks.indexOf(t) < 0) bad.push('[' + t + (t === 'ADJUSTMENT' ? ': ...' : '') + '] must stay in this field.'); });
    fd.tokens.forEach(function (t) { if ((fd.keep || []).indexOf(t) < 0 && String(fd.builtin || '').indexOf('[' + t + ']') >= 0 && toks.indexOf(t) < 0) look.push('[' + t + '] was in the original and is gone. Fine if on purpose.'); });
  }
  if (!s.trim() && fd && fd.builtin) bad.push('Empty. To go back to the original, use History, then "Original text".');
  return { bad: bad, look: look };
}
function rc2TlFill_(text) {
  var S = RC2_TL.SAMPLE;
  return String(text || '').replace(/\[([^\]:]+)(:[^\]]*)?\]/g, function (m, k) { k = k.trim(); if (k === 'ADJUSTMENT') return 'Please send the work as a PNG at full size.'; return (k in S) ? S[k] : m; });
}

/* ---------- writing ---------- */
function rc2TlWrite_(rows) {
  var book = rc2Book_(), sh = book.getSheetByName(RC2_TL.TAB), cols = RC2_TL.COLS;
  if (!sh) { sh = book.insertSheet(RC2_TL.TAB); sh.getRange(1, 1, 1, cols.length).setValues([cols]); sh.setFrozenRows(1); }
  var at = (typeof rc2NowCT_ === 'function') ? rc2NowCT_() : Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd HH:mm:ss') + ' CT';
  var by = (typeof rc2Actor_ === 'function') ? String(rc2Actor_()) : 'unknown';
  var vals = rows.map(function (r) { r.at_ct = at; r.by = by; return cols.map(function (k) { var v = r[k] == null ? '' : r[k]; return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v; }); });
  sh.getRange(sh.getLastRow() + 1, 1, vals.length, cols.length).setValues(vals);
  rc2TlCache_ = null;
}
/* q: { id, fields: {f: text}, title?, note?, check? } -> check only when q.check; else save changed fields as one new version. */
function rc2TlSave_(q) {
  q = q || {}; var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: false, code: 'BUSY', error: 'Another save is running. Try again.' };
  try {
    var rows = rc2TlRows_(), all = rc2TlAll_(rows), id = String(q.id || ''), isNew = false;
    if (id === '__new__') {
      var title = String(q.title || '').trim(); if (!title) return { ok: false, code: 'NO_TITLE', error: 'Give the new template a name.' };
      id = 'c_' + title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
      if (all.some(function (t) { return t.id === id; })) return { ok: false, code: 'TAKEN', error: 'A template with that name already exists.' };
      isNew = true;
      all.push({ id: id, title: title, group: 'mine', fields: [{ f: 'subject', text: '', builtin: '', tokens: ['Name'], keep: [] }, { f: 'body', text: '', builtin: '', tokens: ['Name'], keep: [] }], versions: 0 });
    }
    var t = all.filter(function (x) { return x.id === id; })[0]; if (!t) return { ok: false, code: 'NOT_FOUND', error: 'No such template.' };
    var defs = {}; rc2TlDefs_().forEach(function (d) { if (d.id === id) d.fields.forEach(function (fd) { defs[fd.f] = fd; }); });
    var changed = [], checks = {}, blocked = false, fields = q.fields || {};
    t.fields.forEach(function (fl) {
      if (!(fl.f in fields)) return;
      var v = String(fields[fl.f]).replace(/\r\n?/g, '\n');
      var c = rc2TlCheck_(id, fl.f, v, defs[fl.f] || fl); checks[fl.f] = c; if (c.bad.length) blocked = true;
      if (v !== fl.text) changed.push({ f: fl.f, text: v });
    });
    if (isNew && !changed.some(function (c) { return c.f === 'body' && c.text.trim(); })) return { ok: false, code: 'EMPTY', error: 'Write the body first.' };
    var preview = {}; t.fields.forEach(function (fl) { preview[fl.f] = rc2TlFill_(fl.f in fields ? fields[fl.f] : fl.text); });
    if (q.check || blocked) return { ok: !blocked, code: blocked ? 'BLOCKED' : 'CHECKED', checks: checks, preview: preview, changed: changed.map(function (c) { return c.f; }) };
    if (!changed.length && !isNew) return { ok: true, code: 'SAME', checks: checks, preview: preview, changed: [] };
    var ver = (t.versions || 0) + 1, note = String(q.note || '').slice(0, 300), out = changed.map(function (c) { return { template: id, field: c.f, version: ver, kind: 'edit', text: c.text, note: note }; });
    if (isNew) out.push({ template: id, field: 'title', version: ver, kind: 'edit', text: String(q.title).trim(), note: 'new template' });
    rc2TlWrite_(out);
    return { ok: true, code: 'SAVED', id: id, version: ver, changed: changed.map(function (c) { return c.f; }), live: t.group === 'console', checks: checks };
  } finally { lock.releaseLock(); }
}
function rc2TlHistory_(q) {
  var id = String((q && q.id) || ''), rows = rc2TlRows_().filter(function (r) { return r.template === id && r.field !== 'title'; });
  var by = {}; rows.forEach(function (r) { var v = by[r.version] = by[r.version] || { version: r.version, at: String(r.at_ct), by: String(r.by), kind: r.kind, note: String(r.note || ''), fields: [] }; v.fields.push(r.field); });
  return { ok: true, id: id, versions: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.version - a.version; }) };
}
/* q: { id, version }  version 0 = the original (built-in) text. Copies that version's text in as a new version. */
function rc2TlRestore_(q) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: false, code: 'BUSY', error: 'Another save is running. Try again.' };
  try {
    var id = String(q.id || ''), want = Number(q.version) || 0, rows = rc2TlRows_(), all = rc2TlAll_(rows), t = all.filter(function (x) { return x.id === id; })[0];
    if (!t) return { ok: false, code: 'NOT_FOUND', error: 'No such template.' };
    var ver = (t.versions || 0) + 1, out = [];
    t.fields.forEach(function (fl) {
      if (want === 0) { if (fl.edited) out.push({ template: id, field: fl.f, version: ver, kind: 'builtin', text: '', note: 'back to the original' }); return; }
      var r = rows.filter(function (x) { return x.template === id && x.field === fl.f && x.version <= want; }).sort(function (a, b) { return b.version - a.version; })[0];
      var txt = r ? (r.kind === 'builtin' ? null : String(r.text)) : null;
      if (txt === null && fl.edited) out.push({ template: id, field: fl.f, version: ver, kind: 'builtin', text: '', note: 'restore of version ' + want });
      else if (txt !== null && txt !== fl.text) out.push({ template: id, field: fl.f, version: ver, kind: 'edit', text: txt, note: 'restore of version ' + want });
    });
    if (!out.length) return { ok: true, code: 'SAME', version: t.versions };
    rc2TlWrite_(out); return { ok: true, code: 'RESTORED', version: ver, live: t.group === 'console' };
  } finally { lock.releaseLock(); }
}

/* ---------- the live overlay: the console's own emails use the saved text ---------- */
var rc2TlCache_ = null;
function rc2TplOverlay_() {
  if (rc2TlCache_) return; rc2TlCache_ = { at: Date.now() };
  try {
    var cur = rc2TlCurrent_(rc2TlRows_()); if (!Object.keys(cur).length) return;
    rc2TlDefs_().forEach(function (d) {
      if (d.group !== 'console') return;
      d.fields.forEach(function (fd) {
        var c = cur[d.id + '.' + fd.f]; if (!c || c.kind === 'builtin') return;
        var txt = String(c.text); if (rc2TlCheck_(d.id, fd.f, txt, fd).bad.length) return;   // a saved text that fails the check never reaches an artist
        if (d.id === 'accept_later') { RC2_LATER_BODY = txt; return; }
        var key = d.id; if (RC2_TEMPLATES[key]) RC2_TEMPLATES[key][fd.f] = txt;
      });
    });
  } catch (e) { console.error('template overlay skipped: ' + e); }   // the built-in text stays in force
}
