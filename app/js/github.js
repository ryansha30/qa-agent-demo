// Mini-Tracker stores its tickets as GitHub issues. This file is the only
// place that talks to GitHub, so swapping the backend (for example, for
// a company's own ticket system) means rewriting just this file.
import { currentRepo } from './config.js';

const TOKEN_KEY = 'mtrack.githubToken';
const API = 'https://api.github.com';

export function getToken() { return localStorage.getItem(TOKEN_KEY) || ''; }
export function setToken(t) { t ? localStorage.setItem(TOKEN_KEY, t.trim()) : localStorage.removeItem(TOKEN_KEY); }
export const isMock = () => new URLSearchParams(location.search).has('mock') || sessionStorage.getItem('mtrack.mock') === '1';
if (new URLSearchParams(location.search).has('mock')) sessionStorage.setItem('mtrack.mock', '1');

async function api(path, options = {}) {
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, { ...options, headers, cache: 'no-store' });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).message || ''; } catch { /* ignore */ }
    const err = new Error(`GitHub said ${res.status}${detail ? `: ${detail}` : ''}`);
    err.status = res.status;
    err.rateLimited = res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0';
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

// ---------- Mock mode (preview without GitHub: add ?mock to the URL) ----------
let mockState = null;
async function mock() {
  if (!mockState) {
    const data = await (await fetch('data/demo-tickets.json')).json();
    const stage = new URL('.', location.href).href;
    mockState = {
      issues: data.tickets.map((t, i) => ({
        number: i + 1, title: t.title, body: t.body.replaceAll('{{STAGE_URL}}', stage),
        labels: ['ticket', `status:${t.status}`, ...(t.labels || [])].map((name) => ({ name })),
        created_at: '2026-12-07T15:00:00Z', updated_at: '2026-12-08T15:00:00Z',
        user: { login: 'demo.admin' }, comments: 0, html_url: '#',
      })),
      comments: {},
      events: {},
    };
  }
  return mockState;
}

// ---------- Public API used by the board ----------
export async function listTickets() {
  if (isMock()) return structuredClone((await mock()).issues);
  const repo = currentRepo();
  const issues = await api(`/repos/${repo}/issues?state=all&labels=ticket&per_page=100&sort=created&direction=asc`);
  return issues.filter((i) => !i.pull_request);
}

export async function getTicket(number) {
  if (isMock()) return structuredClone((await mock()).issues.find((i) => i.number === number));
  return api(`/repos/${currentRepo()}/issues/${number}`);
}

export async function listComments(number) {
  if (isMock()) return structuredClone((await mock()).comments[number] || []);
  return api(`/repos/${currentRepo()}/issues/${number}/comments?per_page=100`);
}

export async function listEvents(number) {
  if (isMock()) return structuredClone((await mock()).events[number] || []);
  return api(`/repos/${currentRepo()}/issues/${number}/events?per_page=100`);
}

export async function updateTicket(number, changes) {
  if (isMock()) {
    const st = await mock();
    const issue = st.issues.find((i) => i.number === number);
    if (changes.body !== undefined) issue.body = changes.body;
    if (changes.labels) {
      const before = issue.labels.map((l) => l.name);
      issue.labels = changes.labels.map((name) => ({ name }));
      const added = changes.labels.filter((n) => !before.includes(n));
      (st.events[number] ||= []).push(...added.map((name) => ({ event: 'labeled', label: { name }, actor: { login: 'you (mock)' }, created_at: new Date().toISOString() })));
    }
    issue.updated_at = new Date().toISOString();
    return structuredClone(issue);
  }
  requireToken();
  return api(`/repos/${currentRepo()}/issues/${number}`, { method: 'PATCH', body: JSON.stringify(changes) });
}

export async function addComment(number, body) {
  if (isMock()) {
    const st = await mock();
    const c = { id: Date.now(), body, user: { login: 'you (mock)' }, created_at: new Date().toISOString() };
    (st.comments[number] ||= []).push(c);
    st.issues.find((i) => i.number === number).comments += 1;
    return c;
  }
  requireToken();
  return api(`/repos/${currentRepo()}/issues/${number}/comments`, { method: 'POST', body: JSON.stringify({ body }) });
}

function requireToken() {
  if (!getToken()) {
    const err = new Error('Connect GitHub first (Board settings) so Mini-Tracker can save changes.');
    err.needsToken = true;
    throw err;
  }
}

export function repoUrl() { return `https://github.com/${currentRepo()}`; }
