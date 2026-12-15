/* TT-SUB 2.8 (Claude 2026-12-09; L-200 site complete pass, Artist Agreement v1.23 7.1(c)): the original-work error now reads "Confirm this is your own original work, not made by a generative-AI tool." AI editing of the artist's own art is allowed (v1.23 7.1(c)), so "no AI-generated parts" is retired. Nothing else changed.
   Before that: */
/* TT-SUB v1.7.10-r2.6 r4 (Claude 2026-12-08; Forge's shared table c4513f68): ZWJ and ZWNJ (U+200D, U+200C) are allowed inside a title, as intake a8 allows them: Persian, Indic scripts and joined emoji use them. Every other control, format or filler character inside a title is still refused.
   TT-SUB v1.7.10-r2.6 r3 (Claude 2026-12-08, 12:45 AM; Gatekeeper SHOULD 1 via Arthur 12:35 AM): a title that has something in it but no letter or number (emoji or symbols only) now gets "Each title needs at least one letter or number." An empty or blank-looking title still gets "Add a title for each work."
   TT-SUB v1.7.10-r2.6 r2 (Claude 2026-12-08, 12:40 AM; Forge delta L2 f8e2e770 Med and Low): filler characters (U+115F, U+1160, U+3164, U+FFA0, U+2800 and similar) no longer count as letters, so a filler-only title gets "Add a title for each work."; a control, zero-width, soft-hyphen or filler character inside a title gets "Use letters, numbers and simple punctuation only."; inner runs of spaces are sent as one space, as intake a7 stores them.
   TT-SUB v1.7.10-r2.6 r1 (Claude 2026-12-08, 12:25 AM; Forge L2 90828648 Med 1 and Lows, Arthur 12:13 AM): the box sits on its own line at every width; a title needs a letter or number and may not hold < > { } (the intake a7 rule, the same check and words as the name to show); titles are trimmed at both ends when sent; an error stays on its box when the list redraws; the screen-reader label starts with the visible label; with titles off the file row is as in 2.5.
   TT-SUB v1.7.10-r2.6 (Claude 2026-12-07, 11:30 PM; Paul, typed in Claude's chat 11:23 to 11:24 PM: "the title box required method"): when the intake lists work_titles, every work needs a title before the form sends. The label loses "(optional)", the help line says it is required, and an empty box stops the send with "Add a title for each work." on that box. Nothing else changes: the payload, the limits and the switch are as in r2.5. Titles still never come from file names (L-168).
   TT-SUB v1.7.10-r2.5 (Claude 2026-12-05, L-165): the "Name shown on your work" box (display_name). It shows, is required and is sent ONLY when the intake's token answer lists 'display_name' in features. Until then the page sends exactly what 2.4.1 r2 sent.
   TT-SUB v1.7.10-r2.4.1 r2 (Claude 2026-12-04, L-138): adds a help line under the Title box ("Optional. Up to 60 characters. If you leave this blank, the work stays untitled."), tied to the input by aria-describedby. The box still shows only when the intake lists work_titles. */
/* TT-SUB v1.7.10-r2.4 (Claude 2026-12-04): release 2.4 (L-119). An optional Title box per work (60 characters). It shows only when the intake's token answer lists 'work_titles' in features. Until then the page sends nothing new, so the live intake (exact field list) still takes every post. Sent as work_titles: one string per image, same order, end spaces trimmed, '' = untitled. Before that: TT-SUB v1.7.10-r2.3 (Claude 2026-12-03): release 2.3. Adds two optional fields for L-114 (intake 1.7.10-a3 accepts them): source_tag = the raw ?src= value of this page's address ('' if none), and source_answer = the picked label of "Where did you hear about us?" ('' if none). The server checks both against its own lists; neither can block a send. Before that: TT-SUB v1.7.10-r2.2b (Claude 2026-12-03): release 2.2b. The US-resident message is the LIVE one again ('Confirm you are a US resident.'); three messages differ from live (image, terms, not sent). Before that: TT-SUB v1.7.10-r2.1 (Claude 2026-11-30): release 2.1. Base: Arthur's token file v2 (sha256 9c6c902a, with Gatekeeper's 5 s token timeout). Token code unchanged; four messages changed (image, US resident, terms, not sent). Before that: REBASED onto live bf27ad19 (keeps us_resident) 2026-11-28, CANDIDATE v2 (adds Gatekeeper M1 5 s token timeout). TT-SUB v1.7.9-sec (2026-10-30): adds a short-lived page token. On load (and again after each send, and when it is 20 minutes old) the page asks the backend for a token (GET <exec>?action=token) and sends it, with location.origin, in every submission. If the token cannot be fetched the page still submits; the backend decides (log mode accepts, enforce mode refuses). The token is NOT a secret (anyone can read it from this page); see TT-SUB_Security.gs.
   TT-SUB v1.7.1-review: REVIEW-ONLY intake client. No account, review only.
   Limits are mirrored in ../../TT-SUB_Review_Intake.gs (a test checks they match). */
(function () {
  'use strict';
  var L = window.TT_REVIEW_LIMITS = { minFiles: 1, maxFiles: 3, maxFileBytes: 7 * 1024 * 1024, maxTotalBytes: 15 * 1024 * 1024,
    types: { 'image/png': ['png'], 'image/jpeg': ['jpg', 'jpeg'], 'image/webp': ['webp'] }, minSubmitMs: 3000 };
  var URL_ = typeof window.WEB_APP_URL === 'string' ? window.WEB_APP_URL : '';
  var $ = function (id) { return document.getElementById(id); }, files = [], titles = [], titleErr = [], TITLES_ON = false, TITLE_MAX = 60, DISPLAY_ON = false, DISPLAY_MAX = 60, t0 = Date.now(), busy = false;
  function size(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace(/\.0$/, '') + ' MB'; }
  var hint = 'PNG, JPG or WEBP · ' + L.minFiles + ' to ' + L.maxFiles + ' images · ' + size(L.maxFileBytes) + ' max each, ' + size(L.maxTotalBytes) + ' total';
  $('f-files-hint').textContent = hint; $('limits-line').textContent = L.minFiles + ' to ' + L.maxFiles + ' images · no account needed';
  function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; }
  function total() { return files.reduce(function (a, f) { return a + f.size; }, 0); }
  function err(id, msg) { var e = $(id); e.textContent = msg || ''; var inp = e.parentNode.querySelector('input'); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
  function render() {
    var ul = $('f-list'); ul.textContent = '';
    files.forEach(function (f, i) { var li = document.createElement('li'); li.className = TITLES_ON ? 'sub-file has-title' : 'sub-file'; li.textContent = f.name + ' · ' + size(f.size) + ' ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-btn tt-btn--secondary'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove ' + f.name);
      b.addEventListener('click', function () { files.splice(i, 1); titles.splice(i, 1); titleErr.splice(i, 1); render(); $('f-status').textContent = f.name + ' removed.'; }); li.appendChild(b);
      if (TITLES_ON) {   // r2.4 (L-119): title per work, kept as typed; r2.6: required
        var lab = document.createElement('label'); lab.className = 'sub-title'; lab.textContent = 'Title of this work';
        var t = document.createElement('input'); t.type = 'text'; t.className = 'tt-input'; t.maxLength = TITLE_MAX; t.autocomplete = 'off'; t.value = titles[i] || '';
        t.setAttribute('aria-label', 'Title of this work: ' + f.name); t.required = true; t.id = 'f-title-' + i;
        t.addEventListener('input', function () { titles[i] = t.value; if (!titleProblem(t.value)) { titleErr[i] = ''; t.setAttribute('aria-invalid', 'false'); terr.textContent = ''; } }); lab.appendChild(t);
        var hint = document.createElement('span'); hint.className = 'sub-hint'; hint.id = 'f-title-hint-' + i; hint.textContent = 'Required. Up to ' + TITLE_MAX + ' characters. The name of this work, as you want it shown.';   /* r2.6 */
        var terr = document.createElement('span'); terr.className = 'sub-err'; terr.id = 'f-title-err-' + i; t.setAttribute('aria-describedby', hint.id + ' ' + terr.id); if (titleErr[i]) { terr.textContent = titleErr[i]; t.setAttribute('aria-invalid', 'true'); } lab.appendChild(hint); lab.appendChild(terr); li.appendChild(lab);   // r2.4.1 r2: Gatekeeper NOTE 2 wording; Forge SHOULD 1 (hint tied to the input)
      }
      ul.appendChild(li); });
  }
  function addFiles(list) {
    var msgs = [];
    Array.prototype.forEach.call(list, function (f) {
      var okType = L.types[f.type] && L.types[f.type].indexOf(ext(f.name)) >= 0;
      if (!okType) return msgs.push('\u201C' + f.name + '\u201D isn\u2019t a PNG, JPG or WEBP image.');
      if (!(f.size > 0)) return msgs.push('\u201C' + f.name + '\u201D is empty.');
      if (f.size > L.maxFileBytes) return msgs.push('\u201C' + f.name + '\u201D is over ' + size(L.maxFileBytes) + '.');
      if (files.length >= L.maxFiles) return msgs.push('You can send up to ' + L.maxFiles + ' images; \u201C' + f.name + '\u201D wasn\u2019t added.');
      if (total() + f.size > L.maxTotalBytes) return msgs.push('Images must total ' + size(L.maxTotalBytes) + ' or less; \u201C' + f.name + '\u201D wasn\u2019t added.');
      files.push(f); titles.push('');
    });
    render(); err('f-files-err', msgs.join(' '));
  }
  $('f-files').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  var drop = $('f-drop');
  ['dragover', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); if (ev === 'drop') addFiles(e.dataTransfer.files); }); });
  document.querySelectorAll('[data-dlg]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var d = $(a.getAttribute('data-dlg')); if (d && d.showModal) d.showModal(); }); });
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });
  /* r2.6 r1: the intake a7 rule. Empty, spaces only, or no letter or number = "Add a title for each work."; < > { } = the name-to-show words. */
  var TITLE_FILL = /[\u034F\u115F\u1160\u17B4\u17B5\u180E\u2800\u3164\uFFA0]/gu;   /* r2: filler characters that look blank (Forge's a7 list) */
  function titleProblem(v) { v = String(v || '').trim(); var core = v.replace(TITLE_FILL, '').replace(/[\s\p{Cc}\p{Cf}]/gu, '');
    if (!core) return 'Add a title for each work.';
    if (!/[\p{L}\p{N}]/u.test(core)) return 'Each title needs at least one letter or number.';   /* r3: Gatekeeper SHOULD 1 */
    if (/(?![\u200C\u200D])[\p{Cc}\p{Cf}]/u.test(v) || /[\u034F\u115F\u1160\u17B4\u17B5\u180E\u2800\u3164\uFFA0]/u.test(v) || /[{}<>]/.test(v)) return 'Use letters, numbers and simple punctuation only.';
    return ''; }
  function titleOut(v) { return String(v || '').trim().replace(/\s+/g, ' ').slice(0, TITLE_MAX); }   /* r2: as intake a7 stores it */
  function validate() {
    var ok = true, v = function (id) { return $(id).value.trim(); };
    ok = err('f-name-err', v('f-name') ? '' : 'Enter your name.') && ok;
    if (DISPLAY_ON) ok = err('f-display-err', !v('f-display') ? 'Enter your artist name.' : (/[{}<>]/.test(v('f-display')) ? 'Use letters, numbers and simple punctuation only.' : '')) && ok;   // r2.5 (L-165)
    ok = err('f-email-err', !v('f-email') ? 'Enter your email.' : (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v('f-email')) ? '' : 'Enter a valid email, like name@example.com.')) && ok;
    ok = err('f-link-err', !v('f-link') ? '' : (/^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}/i.test(v('f-link')) ? '' : 'Enter a full link starting with https://')) && ok;
    if (files.length < L.minFiles) ok = err('f-files-err', 'Add at least one image of your work.') && ok;
    if (TITLES_ON) files.forEach(function (f, i) { var e = $('f-title-err-' + i), t = $('f-title-' + i), msg = titleProblem(titles[i]); titleErr[i] = msg; if (e) e.textContent = msg; if (t) t.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) ok = false; });   // r2.6: a title for every work; r1: same rule as intake a7
    ok = err('f-age-err', $('f-age').checked ? '' : 'Confirm you are 18 or older.') && ok;
    ok = err('f-resident-err', $('f-resident').checked ? '' : 'Confirm you live in the US.') && ok;
    ok = err('f-orig-err', $('f-orig').checked ? '' : 'Confirm this is your own original work, not made by a generative-AI tool.') && ok;
    ok = err('f-terms-err', $('f-terms').checked ? '' : 'Accept the Review Terms to send your work.') && ok;
    return ok;
  }
  // v1.7.9: page token (see header). Never blocks the form: any failure resolves to the last token we had, or ''.
  var tok = { v: '', t: 0 };
  function getToken(force) {
    if (!URL_) return Promise.resolve('');
    if (!force && tok.v && Date.now() - tok.t < 20 * 60 * 1000) return Promise.resolve(tok.v);
    var f = fetch(URL_ + '?action=token', { method: 'GET', redirect: 'follow' }).then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok === true && typeof j.token === 'string') { tok.v = j.token; tok.t = Date.now(); }
        if (!TITLES_ON && j && Array.isArray(j.features) && j.features.indexOf('work_titles') >= 0) { TITLES_ON = true; render(); }   // r2.4 (L-119)
        if (!DISPLAY_ON && j && Array.isArray(j.features) && j.features.indexOf('display_name') >= 0) { DISPLAY_ON = true; $('f-display-field').hidden = false; $('f-display').required = true; }   // r2.5 (L-165)
        return tok.v; })
      .catch(function () { return tok.v; });
    // GK M1 suggestion: never wait more than 5 s for the token. A late answer still updates tok for the next send.
    return Promise.race([f, new Promise(function (res) { setTimeout(function () { res(tok.v); }, 5000); })]);
  }
  getToken(true);
  // r2.3 (L-114): the ?src= tag, read once when the page opens. Raw text, cut to 100 characters; the server keeps only its allow-list values.
  var SRC_TAG = (function () { try { return String(new URLSearchParams(location.search).get('src') || '').slice(0, 100); } catch (x) { return ''; } })();
  function b64(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(f); }); }
  /* 2.7 (L-197; Paul, Dec 8, 2:48 AM: "you could put some way for them to click and copy to the clipboard"): a Copy button beside the reference number.
   "Copy" becomes "Copied" for 2 seconds. Without the clipboard API it selects the number so the artist can copy it by hand. */
function copyRef(ref) {
  var b = $('ok-copy'), st = $('ok-copy-status'); if (!b) return; b.hidden = !ref; b.textContent = 'Copy';
  b.onclick = function () {
    var done = function () { b.textContent = 'Copied'; if (st) st.textContent = 'Reference copied.'; setTimeout(function () { b.textContent = 'Copy'; if (st) st.textContent = ''; }, 2000); };
    var pick = function () { try { var r = document.createRange(); r.selectNodeContents($('ok-ref')); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {} };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(String(ref)).then(done, pick); return; } } catch (e) {}
    pick();
  };
}
function show(id) { ['sub', 'ok', 'fail', 'testmode'].forEach(function (x) { $(x).hidden = x !== id; }); var h = $(id + '-h'), c = $(id);
  if (h) h.focus({ preventScroll: true });   // Dec 14 (Claude; Paul's test, 11:53 PM): show the whole card, not only its heading
  if (id !== 'sub' && c && c.scrollIntoView) c.scrollIntoView({ block: c.offsetHeight + 120 < window.innerHeight ? 'center' : 'start' }); }
  $('sub').addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return; err('f-form-err', '');
    if (!validate()) { var first = document.querySelector('.sub-err:not(:empty)'); if (first) { var i = first.parentNode.querySelector('input'); if (i) i.focus(); } return; }
    if ($('f-website').value) return err('f-form-err', 'Something went wrong. Refresh and try again.');
    if (Date.now() - t0 < L.minSubmitMs) return err('f-form-err', 'That was fast. Wait a moment and try again.');
    if (!URL_) return err('f-form-err', 'Submissions aren\u2019t open yet. Questions? artists@temperedtees.com');
    busy = true; $('f-submit').disabled = true; $('f-status').textContent = 'Sending\u2026';
    Promise.all([Promise.all(files.map(function (f) { return b64(f).then(function (d) { return { name: f.name, type: f.type, size: f.size, b64: d }; }); })), getToken(false)]).then(function (pair) {
      var fl = pair[0], body = { kind: 'tt-review-intake/1', name: $('f-name').value.trim(), email: $('f-email').value.trim(), portfolio: $('f-link').value.trim(),
        age_18: $('f-age').checked, us_resident: $('f-resident').checked, original_no_ai: $('f-orig').checked, review_terms: $('f-terms').checked, review_terms_text: $('review-terms').textContent, website: $('f-website').value, files: fl, token: pair[1], page: location.origin, source_tag: SRC_TAG, source_answer: $('f-source') ? $('f-source').value : '' };
      if (DISPLAY_ON) body.display_name = $('f-display').value.replace(/\s+/g, ' ').trim().slice(0, DISPLAY_MAX);   // r2.5 (L-165): only when the intake accepts it
      if (TITLES_ON) body.work_titles = files.map(function (f, i) { return titleOut(titles[i]); });   // r2.4 (L-119): only when the intake accepts it; r2.6 r1: trimmed at both ends
      return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }).then(function (r) { return r.json(); });
    }).then(function (j) {
      busy = false; $('f-submit').disabled = false; getToken(true);   // v1.7.9: fresh token for the next try / "send another"
      if (j && j.ok === true && j.mail === 'sent') { $('ok-ref').textContent = 'Reference: ' + j.ref; copyRef(j.ref); show('ok'); }   // v1.7.1 (Gatekeeper HIGH 2): success ONLY when the server says the mail was sent
      else if (j && (j.mail === 'dry_run' || j.code === 'TEST_MODE_NOT_SENT')) { $('testmode-ref').textContent = j.ref ? 'Test reference (not sent): ' + j.ref : ''; show('testmode'); } else { $('fail-msg').textContent = (j && j.error) || 'Your work wasn\u2019t sent. Try again.'; show('fail'); }
    }).catch(function () { busy = false; $('f-submit').disabled = false; show('fail'); });
  });
  $('fail-retry').addEventListener('click', function () { show('sub'); });
  $('testmode-back').addEventListener('click', function () { show('sub'); });
})();
