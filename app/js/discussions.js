// Discussions: the feature the QA agent tests in the demo. It's a small
// message board with comments and replies, kept in this browser only.
import { CONFIG } from './config.js';
import { requireSession } from './auth.js';
import { renderShell, escapeHtml, toast, formatDate, formatDateTime } from './shell.js';
import { PEOPLE, SEED } from './discussions-data.js';

const session = requireSession();
if (!session) await new Promise(() => {}); // redirecting to the sign-in page
renderShell(session, 'discussions');
const root = document.getElementById('discussions-root');
const STORE = 'mtrack.discussions';
const LAST_QUERY = 'mtrack.discussions.lastQuery';
const me = { name: session.displayName, initials: session.initials };

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (s && s.version === SEED.version) return s;
  } catch { /* fall through */ }
  const fresh = { ...structuredClone(SEED), optOut: {} };
  localStorage.setItem(STORE, JSON.stringify(fresh));
  return fresh;
}
let state = loadState();
const save = () => localStorage.setItem(STORE, JSON.stringify(state));

const person = (id) => PEOPLE[id] || (id === 'me' ? me : { name: id, initials: id.slice(0, 2).toUpperCase() });
const commentAuthor = (c) => (c.authorName ? { name: c.authorName, initials: c.authorInitials } : person(c.author));

// Turns plain text into safe HTML: paragraphs, **bold**, and TRK-123 ticket tags as links.
function richText(text) {
  return escapeHtml(text).split(/\n{2,}/).map((para) => `<p>${para
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\bTRK-(\d+)\b/g, '<a class="ticket-tag" href="board.html?ticket=$1">TRK-$1</a>')
    .replace(/\n/g, '<br>')}</p>`).join('');
}

function preview(text) {
  const plain = text.replace(/\*\*/g, '').replace(/\s+/g, ' ');
  return plain.length > 110 ? plain.slice(0, 110).trimEnd() + '…' : plain;
}

// --------------------------------------------------------------- router
function route() {
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/m\/([\w-]+)/);
  if (m) return renderMessage(m[1]);
  const q = new URLSearchParams(hash.split('?')[1] || '').get('q') || '';
  renderList(q);
}
window.addEventListener('hashchange', route);

// ---------------------------------------------------------------- list
function renderList(query) {
  document.title = 'Discussions - Mini-Tracker';
  sessionStorage.setItem(LAST_QUERY, query);
  const q = query.trim().toLowerCase();
  const items = state.messages
    .slice()
    .sort((a, b) => (b.pinned - a.pinned) || (new Date(b.date) - new Date(a.date)))
    .filter((m) => !q || m.title.toLowerCase().includes(q) || person(m.author).name.toLowerCase().includes(q));

  root.innerHTML = `
    <div class="discussions-head">
      <div><h1>Discussions</h1><p class="muted">Team conversations for ${escapeHtml(CONFIG.projectName)}</p></div>
      <button class="btn btn-primary" type="button" id="new-message">+ New message</button>
    </div>
    <div class="search-box wide"><span aria-hidden="true">🔍</span>
      <input type="search" id="discussions-search" aria-label="Search Discussions" placeholder="Search by title or author" value="${escapeHtml(query)}"></div>
    <ul class="message-list" aria-label="Messages">
      ${items.map((m) => {
        const a = person(m.author);
        return `<li><a class="message-row" href="#/m/${m.id}">
          <span class="avatar">${escapeHtml(a.initials)}</span>
          <span class="message-main">
            <span class="badges"><span class="badge badge-soft">${escapeHtml(m.category)}</span>${m.pinned ? '<span class="badge badge-pin">📌 Pinned</span>' : ''}</span>
            <span class="message-title">${escapeHtml(m.title)}</span>
            <span class="message-meta">by <span class="author">${escapeHtml(a.name)}</span> · <time datetime="${m.date}">${formatDate(m.date)}</time></span>
            <span class="message-preview">${escapeHtml(preview(m.body))}</span>
          </span>
          <span class="comment-count" aria-label="${m.comments.length} comments">💬 ${m.comments.length}</span>
        </a></li>`;
      }).join('')}
    </ul>
    ${items.length ? '' : `<p class="empty-state" role="status">Nothing in Discussions matches “${escapeHtml(query)}”</p>`}
    <p class="reset"><button class="btn btn-link btn-sm" type="button" id="reset-data">Reset demo data</button></p>`;

  const input = root.querySelector('#discussions-search');
  input.addEventListener('input', () => {
    const pos = input.selectionStart;
    history.replaceState(null, '', input.value ? `#/?q=${encodeURIComponent(input.value)}` : '#/');
    renderList(input.value);
    const again = root.querySelector('#discussions-search');
    again.focus();
    again.setSelectionRange(pos, pos);
  });
  root.querySelector('#new-message').addEventListener('click', () => toast('Writing new messages is ticket TRK-4, which is still in the backlog.'));
  root.querySelector('#reset-data').addEventListener('click', () => {
    localStorage.removeItem(STORE);
    state = loadState();
    toast('Demo data reset');
    renderList('');
  });
}

// ------------------------------------------------------------- message
let editor = null; // { replyTo: commentId | null }

function renderMessage(id) {
  const m = state.messages.find((x) => x.id === id);
  if (!m) { root.innerHTML = '<p class="empty-state">That message doesn\'t exist. <a href="#/">Back to Discussions</a></p>'; return; }
  document.title = `${m.title} - Discussions - Mini-Tracker`;
  const a = person(m.author);
  const optedOut = !!state.optOut[m.id];
  const subscribers = [...m.subscribers.map((s) => person(s).name), ...(optedOut ? [] : [`${me.name} (you)`])];
  const lastQuery = sessionStorage.getItem(LAST_QUERY) || '';
  const listHref = lastQuery ? `#/?q=${encodeURIComponent(lastQuery)}` : '#/';
  const byId = Object.fromEntries(m.comments.map((c) => [c.id, c]));

  root.innerHTML = `
    <div class="message-top">
      <a class="btn btn-outline btn-sm" href="${listHref}" id="back-button">← Back</a>
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${listHref}">Discussions</a> <span aria-hidden="true">›</span> <span aria-current="page">${escapeHtml(m.title)}</span></nav>
    </div>
    <div class="message-layout">
      <article class="message-post">
        <div class="badges"><span class="badge badge-soft">${escapeHtml(m.category)}</span>${m.pinned ? '<span class="badge badge-pin">📌 Pinned</span>' : ''}</div>
        <h1>${escapeHtml(m.title)}</h1>
        <p class="message-meta"><span class="avatar sm">${escapeHtml(a.initials)}</span>
          <span class="author">${escapeHtml(a.name)}</span> · <time datetime="${m.date}">${formatDateTime(m.date)}</time>
          · <span class="notified">Notified ${subscribers.length} people</span></p>
        <div class="post-body">${richText(m.body)}</div>

        <section class="comments-section" aria-labelledby="comments-heading">
          <h2 id="comments-heading">Comments (${m.comments.length})</h2>
          <ol class="comment-list">
            ${m.comments.map((c) => {
              const ca = commentAuthor(c);
              const parent = c.replyTo ? byId[c.replyTo] : null;
              const replyName = c.replyToName || (parent ? commentAuthor(parent).name : '');
              return `<li class="discussions-comment${c.replyTo ? ' is-reply' : ''}" id="comment-${c.id}">
                <span class="avatar sm">${escapeHtml(ca.initials)}</span>
                <div>
                  <div class="comment-head"><strong>${escapeHtml(ca.name)}</strong> <span class="muted small">${formatDateTime(c.date)}</span></div>
                  ${c.replyTo ? `<div class="reply-to">↪ Reply to ${escapeHtml(replyName)}</div>` : ''}
                  <div class="comment-text">${richText(c.text)}</div>
                  <button class="btn btn-link btn-sm reply-btn" type="button" data-reply="${c.id}" aria-label="Reply to this comment by ${escapeHtml(ca.name)}">Reply</button>
                </div>
              </li>`;
            }).join('') || '<li class="muted">No comments yet. Start the conversation.</li>'}
          </ol>
          <div id="editor-slot"></div>
        </section>
      </article>

      <aside class="subscribers-card" aria-labelledby="subs-heading">
        <h2 id="subs-heading">Subscribers</h2>
        <p class="muted small">${subscribers.length} people will be notified when someone comments.</p>
        <ul>${subscribers.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>
        <button class="btn btn-outline btn-sm" type="button" id="notify-toggle">${optedOut ? 'Notify me again' : 'Don\'t notify me'}</button>
      </aside>
    </div>`;

  root.querySelector('#notify-toggle').addEventListener('click', () => {
    state.optOut[m.id] = !optedOut;
    save();
    toast(optedOut ? 'You\'ll be notified about this conversation again.' : 'You won\'t be notified about this conversation.');
    renderMessage(m.id);
  });
  root.querySelectorAll('[data-reply]').forEach((b) => b.addEventListener('click', () => {
    editor = { replyTo: b.dataset.reply };
    renderEditor(m);
  }));
  renderEditor(m);
}

function renderEditor(m) {
  const slot = root.querySelector('#editor-slot');
  if (!editor) {
    slot.innerHTML = '<button class="add-comment-trigger" type="button" id="open-editor">Add your comment…</button>';
    slot.querySelector('#open-editor').addEventListener('click', () => { editor = { replyTo: null }; renderEditor(m); });
    return;
  }
  let replyName = '';
  if (editor.replyTo) {
    const target = m.comments.find((c) => c.id === editor.replyTo);
    // PLANTED BUG (see js/config.js): names the message author instead of the comment author.
    replyName = CONFIG.bugs.replyShowsWrongName ? person(m.author).name : commentAuthor(target).name;
  }
  slot.innerHTML = `
    <form class="discussions-editor" aria-label="Write a comment">
      ${editor.replyTo ? `<div class="replying-bar" role="status">Replying to <strong>${escapeHtml(replyName)}</strong>
        <button type="button" class="icon-btn sm" id="cancel-reply" aria-label="Cancel reply">✕</button></div>` : ''}
      <label class="sr-only" for="comment-input">Your comment</label>
      <textarea id="comment-input" rows="4" placeholder="Write a comment… (Ctrl+Enter to post)"></textarea>
      <div class="editor-actions">
        <button class="btn btn-primary btn-sm" type="submit" id="post-comment" disabled>Add this comment</button>
        <button class="btn btn-sm" type="button" id="cancel-comment">Cancel</button>
      </div>
    </form>`;
  const form = slot.querySelector('form');
  const ta = form.querySelector('textarea');
  const post = form.querySelector('#post-comment');
  ta.focus();
  ta.addEventListener('input', () => { post.disabled = !ta.value.trim(); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
  form.querySelector('#cancel-comment').addEventListener('click', () => { editor = null; renderEditor(m); });
  form.querySelector('#cancel-reply')?.addEventListener('click', () => { editor = { replyTo: null }; renderEditor(m); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    const comment = { id: `c${Date.now()}`, author: 'me', authorName: me.name, authorInitials: me.initials, date: new Date().toISOString(), text };
    if (editor.replyTo) { comment.replyTo = editor.replyTo; comment.replyToName = replyName; }
    m.comments.push(comment);
    save();
    editor = null;
    renderMessage(m.id);
    toast('Comment added');
    document.getElementById(`comment-${comment.id}`)?.scrollIntoView({ block: 'center' });
  });
}

route();
