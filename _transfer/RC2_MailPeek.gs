/** RC2_MailPeek.gs 0.1.0 (Claude, Dec 14, 2026). Read-only look into the artists@ mailbox for Claude.
 * Paul, Dec 14, 2:55 PM (voice): "I need to get you figured out somehow to have access to both Iron Bishop Forge Gmail
 * and the artist at tempered tees dot com email simultaneously so that you can see the emails in both accounts".
 * Claude's Gmail connector is ironbishopforge@ only (one Google account per connector). This reads artists@ through the
 * console script, which already has gmail.readonly. It never sends, drafts, labels, moves or deletes anything, and it
 * writes nothing to any file or sheet: the results show only in the editor's Execution log.
 * How Claude uses it: set PEEK_QUERY below (any Gmail search, e.g. 'in:sent newer_than:7d', 'in:drafts', 'from:someone'),
 * run rc2_mailPeek, read the log. rc2_mailPeekThread shows one thread's messages in full.
 */
var PEEK_QUERY = 'newer_than:2d';
var PEEK_MAX = 25;
var PEEK_THREAD_ID = '';

function rc2_mailPeek() {
  rc2PeekGuard_();
  var threads = GmailApp.search(PEEK_QUERY, 0, Math.min(PEEK_MAX, 50));
  var lines = ['Query: ' + PEEK_QUERY + ' | threads: ' + threads.length];
  threads.forEach(function (t) {
    var m = t.getMessages(), last = m[m.length - 1];
    lines.push([Utilities.formatDate(t.getLastMessageDate(), 'America/Chicago', 'yyyy-MM-dd HH:mm'), t.getId(), m.length + ' msg',
      'from ' + last.getFrom(), 'to ' + last.getTo(), '"' + t.getFirstMessageSubject() + '"',
      (t.getLabels().map(function (l) { return l.getName(); }).join(',') || '-'),
      String(last.getPlainBody() || '').replace(/\s+/g, ' ').slice(0, 160)].join(' | '));
  });
  Logger.log(lines.join('\n'));
}

function rc2_mailPeekThread() {
  rc2PeekGuard_();
  if (!PEEK_THREAD_ID) throw new Error('Set PEEK_THREAD_ID first.');
  var t = GmailApp.getThreadById(PEEK_THREAD_ID);
  t.getMessages().forEach(function (m) {
    Logger.log(['--- ' + Utilities.formatDate(m.getDate(), 'America/Chicago', 'yyyy-MM-dd HH:mm') + (m.isDraft() ? ' (draft)' : ''),
      'From: ' + m.getFrom(), 'To: ' + m.getTo(), 'Subject: ' + m.getSubject(), '',
      String(m.getPlainBody() || '').split(/\n>|\nOn .* wrote:/)[0].slice(0, 4000)].join('\n'));
  });
}

function rc2PeekGuard_() {
  var me = Session.getEffectiveUser().getEmail();
  if (me !== 'artists@temperedtees.com') throw new Error('Runs only as artists@temperedtees.com, not ' + me + '.');
}
