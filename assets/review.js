/* TT-SUB v1.7.10-r2.5 (Claude 2026-12-05, L-165): the "Name shown on your work" box (display_name). It shows, is required and is sent ONLY when the intake's token answer lists 'display_name' in features. Until then the page sends exactly what 2.4.1 r2 sent.
   TT-SUB v1.7.10-r2.4.1 r2 (Claude 2026-12-04, L-138): adds a help line under the Title box ("Optional. Up to 60 characters. If you leave this blank, the work stays untitled."), tied to the input by aria-describedby. The box still shows only when the intake lists work_titles. */
/* TT-SUB v1.7.10-r2.4 (Claude 2026-12-04): release 2.4 (L-119). An optional Title box per work (60 characters). It shows only when the intake's token answer lists 'work_titles' in features. Until then the page sends nothing new, so the live intake (exact field list) still takes every post. Sent as work_titles: one string per image, same order, end spaces trimmed, '' = untitled. Before that: TT-SUB v1.7.10-r2.3 (Claude 2026-12-03): release 2.3. Adds two optional fields for L-114 (intake 1.7.10-a3 accepts them): source_tag = the raw ?src= value of this page's address ('' if none), and source_answer = the picked label of "Where did you hear about us?" ('' if none). The server checks both against its own lists; neither can block a send. Before that: TT-SUB v1.7.10-r2.2b (Claude 2026-12-03): release 2.2b. The US-resident message is the LIVE one again ('Confirm you are a US resident.'); three messages differ from live (image, terms, not sent). Before that: TT-SUB v1.7.10-r2.1 (Claude 2026-11-30): release 2.1. Base: Arthur's token file v2 (sha256 9c6c902a, with Gatekeeper's 5 s token timeout). Token code unchanged; four messages changed (image, US resident, terms, not sent). Before that: REBASED onto live bf27ad19 (keeps us_resident) 2026-11-28, CANDIDATE v2 (adds Gatekeeper M1 5 s token timeout). TT-SUB v1.7.9-sec (2026-10-30): adds a short-lived page token. On load (and again after each send, and when it is 20 minutes old) the page asks the backend for a token (GET <exec>?action=token) and sends it, with location.origin, in every submission. If the token cannot be fetched the page still submits; the backend decides (log mode accepts, enforce mode refuses). The token is NOT a secret (anyone can read it from this page); see TT-SUB_Security.gs.
   TT-SUB v1.7.1-review: REVIEW-ONLY intake client. No account, review only.
   Limits are mirrored in ../../TT-SUB_Review_Intake.gs (a test checks they match). */
(function () {
  'use strict';
  var L = window.TT_REVIEW_LIMITS = { minFiles: 1, maxFiles: 3, maxFileBytes: 7 * 1024 * 1024, maxTotalBytes: 15 * 1024 * 1024,
    types: { 'image/png': ['png'], 'image/jpeg': ['jpg', 'jpeg'], 'image/webp': ['webp'] }, minSubmitMs: 3000 };
  var URL_ = typeof window.WEB_APP_URL === 'string' ? window.WEB_APP_URL : '';
  var $ = function (id) { return document.getElementById(id); }, files = [], titles = [], TITLES_ON = false, TITLE_MAX = 60, DISPLAY_ON = false, DISPLAY_MAX = 60, t0 = Date.now(), busy = false;
  function size(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace(/\.0$/, '') + ' MB'; }
  var hint = 'PNG, JPG or WEBP · ' + L.minFiles + ' to ' + L.maxFiles + ' images · ' + size(L.maxFileBytes) + ' max each, ' + size(L.maxTotalBytes) + ' total';
  $('f-files-hint').textContent = hint; $('limits-line').textContent = L.minFiles + ' to ' + L.maxFiles + ' images · no account needed';
  function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; }
  function total() { return files.reduce(function (a, f) { return a + f.size; }, 0); }
  function err(id, msg) { var e = $(id); e.textContent = msg || ''; var inp = e.parentNode.querySelector('input'); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
  function render() {
    var ul = $('f-list'); ul.textContent = '';
    files.forEach(function (f, i) { var li = document.createElement('li'); li.className = 'sub-file'; li.textContent = f.name + ' · ' + size(f.size) + ' ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-btn tt-btn--secondary'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove ' + f.name);
      b.addEventListener('click', function () { files.splice(i, 1); titles.splice(i, 1); render(); $('f-status').textContent = f.name + ' removed.'; }); li.appendChild(b);
      if (TITLES_ON) {   // r2.4 (L-119): optional title, kept as typed
        var lab = document.createElement('label'); lab.className = 'sub-title'; lab.textContent = 'Title of this work (optional)';
        var t = document.createElement('input'); t.type = 'text'; t.className = 'tt-input'; t.maxLength = TITLE_MAX; t.autocomplete = 'off'; t.value = titles[i] || '';
        t.setAttribute('aria-label', 'Title of ' + f.name + ' (optional)');
        t.addEventListener('input', function () { titles[i] = t.value; }); lab.appendChild(t);
        var hint = document.createElement('span'); hint.className = 'sub-hint'; hint.id = 'f-title-hint-' + i; hint.textContent = 'Optional. Up to ' + TITLE_MAX + ' characters. If you leave this blank, the work stays untitled.'; t.setAttribute('aria-describedby', hint.id); lab.appendChild(hint); li.appendChild(lab);   // r2.4.1 r2: Gatekeeper NOTE 2 wording; Forge SHOULD 1 (hint tied to the input)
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
  function validate() {
    var ok = true, v = function (id) { return $(id).value.trim(); };
    ok = err('f-name-err', v('f-name') ? '' : 'Enter your name.') && ok;
    if (DISPLAY_ON) ok = err('f-display-err', !v('f-display') ? 'Enter the name to show with your work.' : (/[{}<>]/.test(v('f-display')) ? 'Use letters, numbers and simple punctuation only.' : '')) && ok;   // r2.5 (L-165)
    ok = err('f-email-err', !v('f-email') ? 'Enter your email.' : (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v('f-email')) ? '' : 'Enter a valid email, like name@example.com.')) && ok;
    ok = err('f-link-err', !v('f-link') ? '' : (/^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}/i.test(v('f-link')) ? '' : 'Enter a full link starting with https://')) && ok;
    if (files.length < L.minFiles) ok = err('f-files-err', 'Add at least one image of your work.') && ok;
    ok = err('f-age-err', $('f-age').checked ? '' : 'Confirm you are 18 or older.') && ok;
    ok = err('f-resident-err', $('f-resident').checked ? '' : 'Confirm you are a US resident.') && ok;
    ok = err('f-orig-err', $('f-orig').checked ? '' : 'Confirm this is your original work with no AI-generated parts.') && ok;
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
  function show(id) { ['sub', 'ok', 'fail', 'testmode'].forEach(function (x) { $(x).hidden = x !== id; }); var h = $(id + '-h'); if (h) h.focus(); }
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
      if (TITLES_ON) body.work_titles = files.map(function (f, i) { return String(titles[i] || '').replace(/\s+$/, '').slice(0, TITLE_MAX); });   // r2.4 (L-119): only when the intake accepts it
      return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }).then(function (r) { return r.json(); });
    }).then(function (j) {
      busy = false; $('f-submit').disabled = false; getToken(true);   // v1.7.9: fresh token for the next try / "send another"
      if (j && j.ok === true && j.mail === 'sent') { $('ok-ref').textContent = 'Reference: ' + j.ref; show('ok'); }   // v1.7.1 (Gatekeeper HIGH 2): success ONLY when the server says the mail was sent
      else if (j && (j.mail === 'dry_run' || j.code === 'TEST_MODE_NOT_SENT')) { $('testmode-ref').textContent = j.ref ? 'Test reference (not sent): ' + j.ref : ''; show('testmode'); } else { $('fail-msg').textContent = (j && j.error) || 'Your work wasn\u2019t sent. Try again.'; show('fail'); }
    }).catch(function () { busy = false; $('f-submit').disabled = false; show('fail'); });
  });
  $('fail-retry').addEventListener('click', function () { show('sub'); });
  $('testmode-back').addEventListener('click', function () { show('sub'); });
})();
