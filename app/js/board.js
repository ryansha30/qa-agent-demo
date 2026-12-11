import { CONFIG, currentRepo } from './config.js';
import { requireSession } from './auth.js';
import { renderShell, icons, escapeHtml, toast, formatDate, formatDateTime } from './shell.js';
import * as gh from './github.js';
import {
  STATUSES, AC_STATES, parseTicketBody, setCriterionState, addCriterion, setTestingUrl,
  statusFromLabels, labelValue, withStatus, ticketKey,
} from './ticket-format.js';
import { marked } from '../vendor/marked.esm.js';
import DOMPurify from '../vendor/purify.es.mjs';

const session = requireSession();
if (!session) await new Promise(() => {}); // redirecting to the sign-in page
renderShell(session, 'board');

const root = document.getElementById('board-root');
const drawer = document.getElementById('drawer');
const backdrop = document.getElementById('drawer-backdrop');
const settings = document.getElementById('settings-dialog');

let tickets = [];
let search = '';
let groupByEpic = false;
let openNumber = null;
let activeTab = 'description';
let descriptionMode = 'preview';
let pollTimer = null;

// Show placeholders such as <name> as text; keep real HTML tags (like <sub>) working.
const HTML_TAGS = /^\/?(a|b|i|p|br|hr|em|strong|code|pre|sub|sup|img|ul|ol|li|table|thead|tbody|tr|th|td|h[1-6]|blockquote|details|summary|span|div|del|kbd)\b/i;
const keepPlaceholders = (text) => (text || '').replace(/<([^<>\n]{1,40})>/g, (m, inner) => (HTML_TAGS.test(inner) || inner.startsWith('!--') ? m : `&lt;${inner}&gt;`));
const md = (text) => DOMPurify.sanitize(marked.parse(keepPlaceholders(text), { gfm: true, breaks: false }));
// Criteria often contain placeholders like <name>; show them as text, not HTML.
const mdInline = (text) => DOMPurify.sanitize(marked.parseInline((text || '').replace(/</g, '&lt;')));
const initials = (login) => (login || '?').split(/[._-]/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

// ---------------------------------------------------------------- data
async function load({ quiet = false } = {}) {
  try {
    tickets = await gh.listTickets();
    renderBoard();
    if (openNumber) await refreshDrawer();
  } catch (err) {
    if (!quiet) renderError(err);
  }
}

function ticketView(issue) {
  const parsed = parseTicketBody(issue.body);
  const accepted = parsed.criteria.filter((c) => c.state === 'accepted').length;
  return {
    issue,
    number: issue.number,
    key: ticketKey(issue.number),
    title: issue.title,
    status: statusFromLabels(issue.labels),
    epic: labelValue(issue.labels, 'epic'),
    type: labelValue(issue.labels, 'type') || 'feature',
    sprint: labelValue(issue.labels, 'sprint'),
    points: labelValue(issue.labels, 'points'),
    parsed,
    accepted,
    total: parsed.criteria.length,
  };
}

// --------------------------------------------------------------- board
function renderError(err) {
  root.innerHTML = `<div class="board-error" role="alert">
    <h2>Couldn't load tickets</h2>
    <p>${escapeHtml(err.message)}</p>
    <p class="muted">Repository: <code>${escapeHtml(currentRepo())}</code>.
    ${err.rateLimited ? 'GitHub limits how often visitors who are not signed in can read tickets. Connect GitHub in Board settings to lift the limit.' : ''}
    If you haven't created the demo tickets yet, run the <strong>Set up demo tickets</strong> workflow, or <a href="?mock">preview with sample data</a>.</p>
    <button class="btn btn-primary" type="button" id="retry">Try again</button></div>`;
  root.querySelector('#retry').addEventListener('click', () => load());
}

function renderBoard() {
  const views = tickets.map(ticketView);
  const q = search.trim().toLowerCase();
  const visible = q ? views.filter((v) => `${v.key} ${v.title} ${v.epic}`.toLowerCase().includes(q)) : views;
  const writable = gh.isMock() || !!gh.getToken();

  root.innerHTML = `
    <section class="project-header">
      <a class="icon-btn outlined" href="board.html" aria-label="Back to projects">${icons.back}</a>
      <h1>${escapeHtml(CONFIG.projectName)}</h1>
      <span class="badge badge-green">✔ On Track</span>
      <span class="muted small">Dec 7 → Dec 21</span>
      <div class="toolbar">
        <button class="btn btn-primary btn-sm" type="button" data-action="new">+ New Task</button>
        <button class="tool" type="button" data-action="refresh">${icons.refresh} Refresh</button>
        <button class="tool" type="button" data-action="decor">Epics</button>
        <button class="tool" type="button" data-action="decor">Workflows</button>
        <button class="tool" type="button" data-action="settings">Board settings</button>
        <button class="tool" type="button" data-action="decor">Export</button>
        <button class="tool" type="button" data-action="decor">Sprints</button>
      </div>
    </section>
    ${gh.isMock() ? '<div class="notice notice-info">Preview mode: sample tickets, changes are not saved. <a href="board.html" data-action="exit-mock">Use real tickets</a></div>' : ''}
    ${!writable ? `<div class="notice notice-warn">Read-only: to move tickets and change acceptance criteria from this board, open <button type="button" class="linklike" data-action="settings">Board settings</button> and connect GitHub. You can always move a ticket on GitHub by changing its <code>status:</code> label.</div>` : ''}
    <section class="filters" aria-label="Filters">
      <div class="search-box"><span aria-hidden="true">🔍</span><input type="search" id="board-search" placeholder="Search..." aria-label="Search tickets" value="${escapeHtml(search)}"></div>
      <select aria-label="Assignees"><option>All assignees</option></select>
      <select aria-label="Priority"><option>Priority</option></select>
      <select aria-label="Type"><option>Type</option></select>
      <label class="toggle"><input type="checkbox"> Blocked</label>
      <select aria-label="Sprint"><option>★ Active sprint</option></select>
      <label class="toggle"><input type="checkbox"> Pin</label>
    </section>
    <section class="sprint-banner"><strong>${escapeHtml(CONFIG.sprint.key)} · ${escapeHtml(CONFIG.sprint.name)}</strong>
      <span class="badge badge-green small">Active</span>
      <span class="muted">📅 ${escapeHtml(CONFIG.sprint.start)} → ${escapeHtml(CONFIG.sprint.end)}</span>
      <span>${escapeHtml(CONFIG.sprint.goal)}</span></section>
    <div class="view-toggle" role="group" aria-label="Board layout">
      <button type="button" class="${groupByEpic ? '' : 'on'}" data-action="flat">☰ Flat</button>
      <button type="button" class="${groupByEpic ? 'on' : ''}" data-action="group">Group by Epic</button>
    </div>
    <section class="columns">
      ${STATUSES.map((s) => renderColumn(s, visible.filter((v) => v.status === s.id))).join('')}
      <div class="add-column">+ Add column</div>
    </section>`;

  root.querySelector('#board-search').addEventListener('input', (e) => {
    search = e.target.value;
    const pos = e.target.selectionStart;
    renderBoard();
    const box = root.querySelector('#board-search');
    box.focus();
    box.setSelectionRange(pos, pos);
  });
  root.querySelectorAll('[data-action]').forEach((el) => el.addEventListener('click', onToolbar));
  root.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('click', () => openDrawer(Number(card.dataset.number)));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openDrawer(Number(card.dataset.number)); });
    card.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', card.dataset.number); card.classList.add('dragging'); });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });
  root.querySelectorAll('.column').forEach((col) => {
    col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('drop'));
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      col.classList.remove('drop');
      moveTicket(Number(e.dataTransfer.getData('text/plain')), col.dataset.status);
    });
  });
}

function renderColumn(status, items) {
  const extra = status.id === 'testing' ? `<span class="col-icon flask" title="QA agent tests tickets moved here">${icons.flask}</span>`
    : status.id === 'done' ? `<span class="col-icon">${icons.check}</span>` : '';
  let body;
  if (groupByEpic) {
    const groups = {};
    items.forEach((v) => { (groups[v.epic || 'No epic'] ||= []).push(v); });
    body = Object.entries(groups).map(([epic, list]) => `<div class="epic-group"><div class="epic-group-title">${escapeHtml(epic)}</div>${list.map(renderCard).join('')}</div>`).join('');
  } else {
    body = items.map(renderCard).join('');
  }
  return `<div class="column" data-status="${status.id}" aria-label="${escapeHtml(status.name)} column">
    <div class="column-head"><h2>${escapeHtml(status.name)}</h2><span class="count">${items.length}</span>${extra}<span class="dots" aria-hidden="true">•••</span></div>
    <div class="column-body">${body}</div></div>`;
}

function renderCard(v) {
  const typeIcon = v.type === 'bug' ? icons.bug : v.type === 'task' ? icons.task : icons.star;
  const done = v.status === 'done' || v.status === 'approved';
  const progressClass = v.total && v.accepted === v.total ? ' complete' : v.parsed.criteria.some((c) => c.state === 'failed') ? ' failing' : '';
  return `<article class="card${done ? ' card-done' : ''}" draggable="true" tabindex="0" data-number="${v.number}" aria-label="${v.key} ${escapeHtml(v.title)}">
    ${v.epic ? `<span class="epic-pill"><span class="dot"></span>${escapeHtml(v.epic)}</span>` : ''}
    <div class="card-key">${typeIcon}<span>${v.key}</span>${v.points ? `<span class="points">${escapeHtml(v.points)}</span>` : ''}</div>
    <h3 class="card-title">${escapeHtml(v.title)}</h3>
    ${v.total ? `<div class="ac-progress${progressClass}" title="Acceptance criteria accepted">${icons.clipboard} <span>${v.accepted}/${v.total}</span></div>` : ''}
    <div class="card-foot">${v.sprint ? `<span class="sprint-badge">${escapeHtml(v.sprint)}</span>` : ''}
      <span class="avatar">${escapeHtml(initials(v.issue.user?.login))}</span></div>
  </article>`;
}

function onToolbar(e) {
  const action = e.currentTarget.dataset.action;
  if (action === 'refresh') { load(); toast('Board refreshed'); }
  else if (action === 'settings') openSettings();
  else if (action === 'flat') { groupByEpic = false; renderBoard(); }
  else if (action === 'group') { groupByEpic = true; renderBoard(); }
  else if (action === 'exit-mock') { e.preventDefault(); sessionStorage.removeItem('mtrack.mock'); location.href = 'board.html'; }
  else if (action === 'new') window.open(`${gh.repoUrl()}/issues/new?labels=ticket,status:backlog&body=${encodeURIComponent('**User Story:** \n\n## Acceptance criteria\n- [ ] ')}`, '_blank');
  else toast('That button is not part of this demo.');
}

async function moveTicket(number, status) {
  const t = tickets.find((i) => i.number === number);
  if (!t || statusFromLabels(t.labels) === status) return;
  try {
    const updated = await gh.updateTicket(number, { labels: withStatus(t.labels, status) });
    Object.assign(t, updated);
    renderBoard();
    if (openNumber === number) renderDrawer();
    const name = STATUSES.find((s) => s.id === status).name;
    toast(status === 'testing' ? `${ticketKey(number)} moved to Testing. The QA agent will pick it up in a moment.` : `${ticketKey(number)} moved to ${name}.`);
  } catch (err) { handleWriteError(err); }
}

function handleWriteError(err) {
  if (err.needsToken) { toast(err.message, 'warn'); openSettings(); }
  else toast(`Couldn't save: ${err.message}`, 'error');
}

// -------------------------------------------------------------- drawer
async function openDrawer(number) {
  openNumber = number;
  activeTab = 'description';
  descriptionMode = 'preview';
  const url = new URL(location.href);
  url.searchParams.set('ticket', number);
  history.replaceState(null, '', url);
  drawer.hidden = false;
  backdrop.hidden = false;
  renderDrawer();
  drawer.querySelector('.drawer-close')?.focus();
}

function closeDrawer() {
  openNumber = null;
  drawer.hidden = true;
  backdrop.hidden = true;
  const url = new URL(location.href);
  url.searchParams.delete('ticket');
  history.replaceState(null, '', url);
}
backdrop.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openNumber && !settings.open) closeDrawer(); });

async function refreshDrawer() {
  const fresh = tickets.find((t) => t.number === openNumber);
  if (!fresh) return;
  if (!drawer.contains(document.activeElement) || !/TEXTAREA|INPUT/.test(document.activeElement.tagName)) renderDrawer();
}

function renderDrawer() {
  const issue = tickets.find((t) => t.number === openNumber);
  if (!issue) { drawer.innerHTML = '<p class="loading">Ticket not found.</p>'; return; }
  const v = ticketView(issue);
  const tabs = [
    ['description', 'Description', ''],
    ['details', 'Details', ''],
    ['relationships', 'Relationships', `<span class="tab-count">0</span>`],
    ['testing', 'Testing &amp; AC', `<span class="tab-count${v.total && v.accepted === v.total ? ' ok' : ''}">${v.accepted}/${v.total} accepted</span>`],
    ['comments', 'Comments', issue.comments ? `<span class="tab-count">${issue.comments}</span>` : ''],
    ['history', 'History', ''],
  ];
  drawer.innerHTML = `
    <div class="drawer-top">
      <span class="muted nav-arrows" aria-hidden="true">← →</span>
      <strong>☰ Task Details</strong>
      <span class="autosave">${icons.cloud} Auto-saves</span>
      <a class="icon-btn" href="${escapeHtml(issue.html_url)}" target="_blank" rel="noopener" title="Open on GitHub" aria-label="Open on GitHub">${icons.link}</a>
      <button class="icon-btn drawer-close" type="button" aria-label="Close task details">${icons.close}</button>
    </div>
    <div class="drawer-title"><span class="key-pill">${v.key}</span><h2>${escapeHtml(v.title)}</h2></div>
    <div class="tabs" role="tablist">
      ${tabs.map(([id, label, extra]) => `<button role="tab" type="button" data-tab="${id}" aria-selected="${activeTab === id}" class="${activeTab === id ? 'active' : ''}">${label}${extra ? ' ' + extra : ''}</button>`).join('')}
    </div>
    <div class="tab-panel" role="tabpanel" id="tab-panel"></div>`;
  drawer.querySelector('.drawer-close').addEventListener('click', closeDrawer);
  drawer.querySelectorAll('[role=tab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.dataset.tab; renderDrawer(); }));
  const panel = drawer.querySelector('#tab-panel');
  ({ description: renderDescription, details: renderDetails, relationships: renderRelationships,
    testing: renderTesting, comments: renderComments, history: renderHistory })[activeTab](panel, v);
}

function renderDescription(panel, v) {
  panel.innerHTML = `
    <div class="write-preview" role="group" aria-label="Editor mode">
      <button type="button" data-mode="write" class="${descriptionMode === 'write' ? 'on' : ''}">Write</button>
      <button type="button" data-mode="preview" class="${descriptionMode === 'preview' ? 'on' : ''}">Preview</button>
    </div>
    ${descriptionMode === 'preview'
      ? `<div class="markdown-box">${md(v.parsed.description) || '<p class="muted">No description.</p>'}${v.total ? `<h3>Acceptance criteria</h3><ul>${v.parsed.criteria.map((c) => `<li>${mdInline(c.text)}</li>`).join('')}</ul>` : ''}</div>`
      : `<textarea class="body-editor" aria-label="Ticket description (Markdown)">${escapeHtml(v.issue.body || '')}</textarea>
         <div class="row-end"><button class="btn btn-primary btn-sm" type="button" id="save-body">Save</button></div>`}`;
  panel.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { descriptionMode = b.dataset.mode; renderDrawer(); }));
  panel.querySelector('#save-body')?.addEventListener('click', async () => {
    try {
      const updated = await gh.updateTicket(v.number, { body: panel.querySelector('.body-editor').value });
      Object.assign(v.issue, updated);
      descriptionMode = 'preview';
      renderBoard(); renderDrawer(); toast('Description saved');
    } catch (err) { handleWriteError(err); }
  });
}

function renderDetails(panel, v) {
  panel.innerHTML = `<dl class="details">
    <dt><label for="status-select">Status</label></dt>
    <dd><select id="status-select">${STATUSES.map((s) => `<option value="${s.id}"${s.id === v.status ? ' selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></dd>
    <dt>Type</dt><dd>${escapeHtml(v.type)}</dd>
    <dt>Epic</dt><dd>${escapeHtml(v.epic || '—')}</dd>
    <dt>Sprint</dt><dd>${escapeHtml(v.sprint || '—')}</dd>
    <dt>Story points</dt><dd>${escapeHtml(v.points || '—')}</dd>
    <dt>Created by</dt><dd>${escapeHtml(v.issue.user?.login || '—')}</dd>
    <dt>Created</dt><dd>${formatDate(v.issue.created_at)}</dd>
    <dt>Updated</dt><dd>${formatDateTime(v.issue.updated_at)}</dd>
    <dt>Stored as</dt><dd><a href="${escapeHtml(v.issue.html_url)}" target="_blank" rel="noopener">GitHub issue #${v.number}</a></dd>
  </dl>`;
  panel.querySelector('#status-select').addEventListener('change', (e) => moveTicket(v.number, e.target.value));
}

function renderRelationships(panel) {
  panel.innerHTML = '<p class="muted">No linked tickets. Relationships aren\'t part of this demo.</p>';
}

const STATE_BUTTONS = [
  ['pending', '—', 'Not checked yet'],
  ['accepted', '✓', 'Accepted'],
  ['failed', '✕', 'Failed'],
  ['blocked', '⊘', 'Blocked'],
  ['invalid', '╲', 'Invalid'],
];

function renderTesting(panel, v) {
  panel.innerHTML = `
    <label class="section-label" for="testing-url">${icons.flask} Testing URL <span class="muted">(optional)</span></label>
    <div class="url-row"><input id="testing-url" type="url" value="${escapeHtml(v.parsed.testingUrl)}" placeholder="https://...">
      ${v.parsed.testingUrl ? `<a class="icon-btn" href="${escapeHtml(v.parsed.testingUrl)}" target="_blank" rel="noopener" aria-label="Open testing URL">↗</a>` : ''}</div>
    <h3 class="section-label">${icons.clipboard} Acceptance Criteria</h3>
    <div class="lock-banner">🔒 A ticket can move to <strong>Done</strong> only when all its criteria are <strong>Accepted</strong>. Use <strong>Blocked</strong> for anything that can't be checked yet, and <strong>Invalid</strong> (with a comment) for anything that no longer applies.</div>
    <ol class="ac-list">
      ${v.parsed.criteria.map((c) => `<li class="ac-row state-${c.state}" data-index="${c.index}">
        <div class="state-group" role="group" aria-label="State of criterion ${c.index}">
          ${STATE_BUTTONS.map(([s, glyph, label]) => `<button type="button" data-state="${s}" class="st-${s}${c.state === s ? ' on' : ''}" aria-pressed="${c.state === s}" title="${label}" aria-label="${label}">${glyph}</button>`).join('')}
        </div>
        <span class="ac-text">${mdInline(c.text)}</span>
        <span class="ac-tools" aria-hidden="true">${icons.pencil}<span class="bubble">${icons.bubble}<u>0</u></span>${icons.trash}</span>
      </li>`).join('') || '<li class="muted">No acceptance criteria yet.</li>'}
    </ol>
    <form class="add-ac"><input placeholder="Add an acceptance criterion..." aria-label="New acceptance criterion"><button class="btn btn-primary" type="submit" aria-label="Add criterion">+</button></form>`;

  panel.querySelectorAll('.ac-row').forEach((row) => {
    row.querySelectorAll('[data-state]').forEach((b) => b.addEventListener('click', async () => {
      try {
        const updated = await gh.updateTicket(v.number, { body: setCriterionState(v.issue.body, Number(row.dataset.index), b.dataset.state) });
        Object.assign(v.issue, updated);
        renderBoard(); renderDrawer();
      } catch (err) { handleWriteError(err); }
    }));
  });
  panel.querySelector('#testing-url').addEventListener('change', async (e) => {
    try {
      const updated = await gh.updateTicket(v.number, { body: setTestingUrl(v.issue.body, e.target.value.trim()) });
      Object.assign(v.issue, updated); toast('Testing URL saved'); renderDrawer();
    } catch (err) { handleWriteError(err); }
  });
  panel.querySelector('.add-ac').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = e.target.querySelector('input').value.trim();
    if (!text) return;
    try {
      const updated = await gh.updateTicket(v.number, { body: addCriterion(v.issue.body, text) });
      Object.assign(v.issue, updated); renderBoard(); renderDrawer();
    } catch (err) { handleWriteError(err); }
  });
}

async function renderComments(panel, v) {
  panel.innerHTML = '<p class="muted">Loading comments…</p>';
  let comments = [];
  try { comments = await gh.listComments(v.number); } catch (err) { panel.innerHTML = `<p class="form-error">${escapeHtml(err.message)}</p>`; return; }
  if (openNumber !== v.number || activeTab !== 'comments') return;
  panel.innerHTML = `
    <div class="comments">${comments.length ? comments.map((c) => `
      <article class="comment${/github-actions|claude/i.test(c.user?.login || '') ? ' bot' : ''}">
        <header><span class="avatar sm">${escapeHtml((c.user?.login || '?').slice(0, 2).toUpperCase())}</span>
          <strong>${escapeHtml(c.user?.login === 'github-actions[bot]' ? 'QA Agent (github-actions)' : c.user?.login)}</strong>
          <span class="muted small">${formatDateTime(c.created_at)}</span></header>
        <div class="markdown-box">${md(c.body)}</div>
      </article>`).join('') : '<p class="muted">No comments yet</p>'}</div>
    <form class="comment-form">
      <textarea rows="2" placeholder="Add a comment... (Shift+Enter for newline)" aria-label="Add a comment"></textarea>
      <button class="btn btn-primary send" type="submit" aria-label="Send comment">${icons.send}</button>
    </form>`;
  const form = panel.querySelector('.comment-form');
  const ta = form.querySelector('textarea');
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ta.value.trim()) return;
    try {
      await gh.addComment(v.number, ta.value.trim());
      v.issue.comments = (v.issue.comments || 0) + 1;
      renderDrawer();
    } catch (err) { handleWriteError(err); }
  });
}

async function renderHistory(panel, v) {
  panel.innerHTML = '<p class="muted">Loading history…</p>';
  let events = [];
  try { events = await gh.listEvents(v.number); } catch (err) { panel.innerHTML = `<p class="form-error">${escapeHtml(err.message)}</p>`; return; }
  if (openNumber !== v.number || activeTab !== 'history') return;
  const rows = events.filter((e) => ['labeled', 'unlabeled', 'closed', 'reopened', 'renamed'].includes(e.event)).map((e) => {
    const who = e.actor?.login === 'github-actions[bot]' ? 'QA Agent' : e.actor?.login || 'someone';
    let what = e.event;
    if (e.event === 'labeled' && e.label?.name.startsWith('status:')) {
      const st = STATUSES.find((s) => s.id === e.label.name.slice(7));
      what = `moved this to <strong>${escapeHtml(st ? st.name : e.label.name)}</strong>`;
    } else if (e.event === 'labeled') what = `added <code>${escapeHtml(e.label.name)}</code>`;
    else if (e.event === 'unlabeled') return '';
    return `<li><span class="muted small">${formatDateTime(e.created_at)}</span> <strong>${escapeHtml(who)}</strong> ${what}</li>`;
  }).filter(Boolean);
  panel.innerHTML = `<ul class="history"><li><span class="muted small">${formatDateTime(v.issue.created_at)}</span> <strong>${escapeHtml(v.issue.user?.login || '')}</strong> created this ticket</li>${rows.join('')}</ul>`;
}

// ------------------------------------------------------------ settings
function openSettings() {
  const token = gh.getToken();
  settings.innerHTML = `<form method="dialog" class="settings-form">
    <h2>Board settings</h2>
    <p>Mini-Tracker keeps its tickets in GitHub issues in <code>${escapeHtml(currentRepo())}</code>.
    Anyone can read them. To move tickets or change acceptance criteria from this board, paste a
    <strong>fine-grained personal access token</strong> limited to this one repository with <em>Issues: Read and write</em>.</p>
    <p class="muted small">The token is saved only in this browser. Never paste a token anywhere else, including chats.</p>
    <label for="gh-token">GitHub token</label>
    <input id="gh-token" type="password" autocomplete="off" placeholder="github_pat_..." value="${token ? '••••••••••••' : ''}">
    <div class="row-end">
      ${token ? '<button class="btn btn-link" value="forget" type="submit">Disconnect</button>' : ''}
      <button class="btn" value="cancel" type="submit">Cancel</button>
      <button class="btn btn-primary" value="save" type="submit">Save</button>
    </div></form>`;
  settings.showModal();
  settings.addEventListener('close', function onClose() {
    settings.removeEventListener('close', onClose);
    const input = settings.querySelector('#gh-token').value;
    if (settings.returnValue === 'forget') { gh.setToken(''); toast('GitHub disconnected'); }
    else if (settings.returnValue === 'save' && input && !input.startsWith('••')) { gh.setToken(input); toast('GitHub connected'); }
    startPolling();
    load();
  });
}

// ------------------------------------------------------------- polling
function startPolling() {
  clearInterval(pollTimer);
  // Signed-in GitHub calls get a generous rate limit; anonymous ones don't.
  const every = gh.isMock() ? 0 : gh.getToken() ? 15_000 : 60_000;
  if (every) pollTimer = setInterval(() => { if (!document.hidden) load({ quiet: true }); }, every);
}

await load();
startPolling();
const deepLink = Number(new URLSearchParams(location.search).get('ticket'));
if (deepLink && tickets.some((t) => t.number === deepLink)) openDrawer(deepLink);
