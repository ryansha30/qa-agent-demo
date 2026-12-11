#!/usr/bin/env node
// Creates the board's labels and the demo tickets from setup/demo-tickets.json.
// Safe to run more than once: existing labels and tickets are left alone.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const repo = process.env.GITHUB_REPOSITORY
  || execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner'], { encoding: 'utf8' }).trim();
const stageUrl = process.env.STAGE_URL || `https://${repo.split('/')[0].toLowerCase()}.github.io/${repo.split('/')[1]}/`;
const { tickets } = JSON.parse(readFileSync(new URL('./demo-tickets.json', import.meta.url), 'utf8'));

function gh(args, input) {
  return execFileSync('gh', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
}
const api = (method, path, body) => JSON.parse(gh(['api', '--method', method, path, '--input', '-'], JSON.stringify(body ?? {})) || 'null');

const LABELS = {
  ticket: ['5b5fc7', 'A Mini-Tracker ticket'],
  'status:backlog': ['d4d4d8', 'Board column: Backlog'],
  'status:todo': ['bfdbfe', 'Board column: To Do'],
  'status:in-progress': ['fde68a', 'Board column: In Progress'],
  'status:testing': ['67e8f9', 'Board column: Testing (starts the QA agent)'],
  'status:approved': ['86efac', 'Board column: Approved'],
  'status:done': ['22c55e', 'Board column: Done'],
  'qa:needs-human': ['f97316', 'The QA agent needs a person to look'],
};
for (const t of tickets) for (const l of t.labels) if (!LABELS[l]) LABELS[l] = [l.startsWith('epic:') ? 'c4b5fd' : 'e5e7eb', ''];

const existingLabels = new Set(JSON.parse(gh(['api', `repos/${repo}/labels?per_page=100`])).map((l) => l.name));
for (const [name, [color, description]] of Object.entries(LABELS)) {
  if (existingLabels.has(name)) continue;
  api('POST', `repos/${repo}/labels`, { name, color, description });
  console.log(`Created label ${name}`);
}

const existing = JSON.parse(gh(['api', `repos/${repo}/issues?state=all&labels=ticket&per_page=100`]));
const existingTitles = new Set(existing.map((i) => i.title));
if (existing.length === 0) {
  const all = JSON.parse(gh(['api', `repos/${repo}/issues?state=all&per_page=1`]));
  if (all.length) console.log('Note: this repository already has other issues or pull requests, so ticket numbers will not start at TRK-1.');
}

for (const t of tickets) {
  if (existingTitles.has(t.title)) { console.log(`Skipped "${t.title}" (already exists)`); continue; }
  const issue = api('POST', `repos/${repo}/issues`, {
    title: t.title,
    body: t.body.replaceAll('{{STAGE_URL}}', stageUrl),
    labels: ['ticket', `status:${t.status}`, ...t.labels],
  });
  console.log(`Created TRK-${issue.number}: ${t.title}`);
}
console.log(`\nDone. Open the board: ${stageUrl}board.html`);
