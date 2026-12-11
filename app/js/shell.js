// The top navigation bar shared by every page, plus small UI helpers.
import { CONFIG } from './config.js';
import { signOut } from './auth.js';

export const icons = {
  logo: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><circle cx="5" cy="6" r="3" fill="currentColor"/><circle cx="19" cy="6" r="3" fill="currentColor"/><circle cx="12" cy="18" r="3" fill="currentColor"/><path d="M5 6 L12 18 L19 6" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="currentColor"/></svg>',
  board: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z" fill="currentColor"/></svg>',
  chat: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M3 5h14v9H8l-5 4zM19 8h2v12l-4-3h-8v-1h10z" fill="currentColor"/></svg>',
  help: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><text x="12" y="17" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">?</text></svg>',
  bell: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z" fill="currentColor"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m12 2 3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.6 5.6 21.2l1.6-7.1L1.8 9.3 9 8.6z" fill="#1d6ff2"/></svg>',
  bug: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 4l2 2h4l2-2 1 1-2 2a5 5 0 0 1 2 4h3v2h-3v1h3v2h-3a5 5 0 0 1-10 0H4v-2h3v-1H4v-2h3a5 5 0 0 1 2-4L7 5z" fill="#dc3545"/></svg>',
  task: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" fill="#6c757d"/><path d="m7 12 3 3 7-7" stroke="#fff" stroke-width="2.5" fill="none"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M9 2h6v3H9zM6 4h2v3h8V4h2a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="currentColor"/></svg>',
  flask: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M9 2h6v2h-1v5l6 10a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3l6-10V4H9z" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#198754"/><path d="m7 12 3 3 7-7" stroke="#fff" stroke-width="2.5" fill="none"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="2"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12H5m6-7-7 7 7 7" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 21 23 12 2 3v7l15 2-15 2z" fill="currentColor"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 17.2V21h3.8L18 9.8 14.2 6zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8z" fill="currentColor"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 7h12l-1 14H7zM9 3h6l1 2h4v2H4V5h4z" fill="currentColor"/></svg>',
  bubble: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 4h16v12H8l-4 4z" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 19a5 5 0 0 1-.6-10A6 6 0 0 1 18 8a4.5 4.5 0 0 1 0 11z" fill="currentColor"/></svg>',
};

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderShell(session, active) {
  const nav = [
    ['board', 'board.html', icons.board, 'Board'],
    ['discussions', 'discussions.html#/', icons.chat, 'Discussions'],
    ['help', 'help.html', icons.help, 'Help'],
  ];
  const header = document.createElement('header');
  header.className = 'topnav';
  header.innerHTML = `
    <a class="brand" href="board.html">${icons.logo}<span>${escapeHtml(CONFIG.appName)}</span></a>
    <nav aria-label="Main">
      <a href="board.html" class="nav-link">${icons.home}<span>Home</span></a>
      ${nav.map(([id, href, icon, label]) => `<a href="${href}" class="nav-link${active === id ? ' active' : ''}"${active === id ? ' aria-current="page"' : ''}>${icon}<span>${label}</span></a>`).join('')}
    </nav>
    <div class="nav-right">
      <span class="nav-icon" title="Dark mode (not in this demo)">${icons.moon}</span>
      <span class="nav-icon bell" title="Email digest">${icons.bell}<span class="bell-count">3</span></span>
      <button class="user-menu" type="button" aria-haspopup="true" aria-expanded="false">
        <span class="avatar sm">${escapeHtml(session.initials)}</span>
        <span>${escapeHtml(session.displayName)}</span><span class="caret">▾</span>
      </button>
      <div class="user-dropdown" hidden><button type="button" class="sign-out">Sign out</button></div>
    </div>`;
  document.body.prepend(header);
  const btn = header.querySelector('.user-menu');
  const dd = header.querySelector('.user-dropdown');
  btn.addEventListener('click', () => { dd.hidden = !dd.hidden; btn.setAttribute('aria-expanded', String(!dd.hidden)); });
  header.querySelector('.sign-out').addEventListener('click', signOut);
}

let toastTimer;
export function toast(message, kind = 'info') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = message;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
