/** RC2_Reword.gs 0.1.0 (Claude, Dec 14, 2026). One-time wording fix for drafts in artists@ Gmail.
 * Paul, Dec 14, 12:05 PM: change "last week" to something less specific. Paul's pick, 12:06 PM: "my earlier note".
 * It changes draft text only. It never sends. It runs only as artists@temperedtees.com.
 * Run in this order from the editor:
 *   1. rc2_rewordCheck  - counts the drafts that would change. Changes nothing.
 *   2. rc2_rewordOne    - changes one draft and checks it stayed in its email thread.
 *   3. rc2_rewordAll    - changes the rest.
 * Each run writes what it did to the Execution log. Delete this file after use.
 */
var RC2_RW = { FROM: 'my note from last Thursday', TO: 'my earlier note' };

function rc2_rewordCheck() { return rc2RwRun_(0, true); }
function rc2_rewordOne() { return rc2RwRun_(1, false); }
function rc2_rewordAll() { return rc2RwRun_(500, false); }

function rc2RwRun_(limit, dry) {
  var me = Session.getEffectiveUser().getEmail();
  if (me !== 'artists@temperedtees.com') throw new Error('Runs only as artists@temperedtees.com, not ' + me + '.');
  var found = 0, changed = 0, odd = [], left = 0;
  GmailApp.getDrafts().forEach(function (d) {
    var m = d.getMessage(), p = m.getPlainBody(), h = m.getBody();
    var inP = p.indexOf(RC2_RW.FROM) >= 0, inH = h.indexOf(RC2_RW.FROM) >= 0;
    if (!inP && !inH) return;
    found++;
    if (inP !== inH) { odd.push(m.getTo() + ': phrase found in only one of plain text or HTML, skipped'); return; }
    if (m.getAttachments().length) { odd.push(m.getTo() + ': has an attachment, skipped'); return; }
    if (dry || changed >= limit) { left++; return; }
    var t0 = m.getThread().getId();
    d.update(m.getTo(), m.getSubject(), p.split(RC2_RW.FROM).join(RC2_RW.TO), {
      htmlBody: h.split(RC2_RW.FROM).join(RC2_RW.TO), cc: m.getCc() || '', bcc: m.getBcc() || ''
    });
    var m2 = d.getMessage(), t1 = m2.getThread().getId();
    if (t1 !== t0) odd.push(m.getTo() + ': thread changed (' + t0 + ' to ' + t1 + ')');
    if (m2.getPlainBody().indexOf(RC2_RW.TO) < 0) odd.push(m.getTo() + ': new wording not found after update');
    changed++;
  });
  var r = { dry: dry, found: found, changed: changed, waiting: left, problems: odd };
  Logger.log(JSON.stringify(r, null, 1));
  return r;
}
