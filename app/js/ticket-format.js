// Shared ticket format used by the Mini-Tracker board (in the browser)
// and by the QA agent's helper script (qa/ticket.mjs, in Node).
//
// A ticket is a GitHub issue with the label "ticket". Its body looks like:
//
//   **Testing URL:** https://example.github.io/qa-agent-demo/discussions.html
//
//   **User Story:** As a ...
//   ...
//
//   ## Acceptance criteria
//   - [ ] A criterion that hasn't been checked yet
//   - [x] A criterion that was accepted
//   - [ ] A criterion that failed <!-- ac:failed -->
//   - [ ] A criterion that couldn't be verified <!-- ac:blocked -->
//   - [ ] A criterion that no longer applies <!-- ac:invalid -->
//
// The HTML comments are invisible on GitHub but let Mini-Tracker show
// five states: pending, accepted, failed, blocked and invalid.

export const AC_STATES = ['pending', 'accepted', 'failed', 'blocked', 'invalid'];

export const STATUSES = [
  { id: 'backlog', name: 'Backlog' },
  { id: 'todo', name: 'To Do' },
  { id: 'in-progress', name: 'In Progress' },
  { id: 'testing', name: 'Testing' },
  { id: 'approved', name: 'Approved' },
  { id: 'done', name: 'Done' },
];

const AC_HEADING = /^#{2,3}\s*acceptance criteria\s*$/i;
const AC_LINE = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/;
const MARKER = /\s*<!--\s*ac:(failed|blocked|invalid)\s*-->\s*$/;
const TESTING_URL = /^\*\*Testing URL:\*\*\s*(\S*)\s*$/im;

export function ticketKey(number) {
  return `TRK-${number}`;
}

export function parseTicketBody(body) {
  const lines = (body || '').replace(/\r\n/g, '\n').split('\n');
  const headingIndex = lines.findIndex((l) => AC_HEADING.test(l.trim()));
  const criteria = [];
  if (headingIndex !== -1) {
    for (let i = headingIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^#{1,6}\s/.test(line.trim())) break;
      const m = line.match(AC_LINE);
      if (!m) continue;
      let text = m[2];
      let state = m[1].toLowerCase() === 'x' ? 'accepted' : 'pending';
      const mk = text.match(MARKER);
      if (mk) {
        text = text.replace(MARKER, '');
        if (state !== 'accepted') state = mk[1];
      }
      criteria.push({ index: criteria.length + 1, line: i, text: text.trim(), state });
    }
  }
  const urlMatch = (body || '').match(TESTING_URL);
  const descriptionLines = (headingIndex === -1 ? lines : lines.slice(0, headingIndex))
    .filter((l) => !TESTING_URL.test(l));
  return {
    testingUrl: urlMatch ? urlMatch[1] : '',
    description: descriptionLines.join('\n').trim(),
    criteria,
    hasCriteriaSection: headingIndex !== -1,
  };
}

function formatCriterion(text, state) {
  const box = state === 'accepted' ? '[x]' : '[ ]';
  const marker = ['failed', 'blocked', 'invalid'].includes(state) ? ` <!-- ac:${state} -->` : '';
  return `- ${box} ${text}${marker}`;
}

// Returns a new body with criterion `index` (1-based) set to `state`.
export function setCriterionState(body, index, state) {
  if (!AC_STATES.includes(state)) throw new Error(`Unknown state "${state}". Use one of: ${AC_STATES.join(', ')}`);
  const parsed = parseTicketBody(body);
  const ac = parsed.criteria.find((c) => c.index === Number(index));
  if (!ac) throw new Error(`Ticket has no acceptance criterion #${index} (it has ${parsed.criteria.length}).`);
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  lines[ac.line] = formatCriterion(ac.text, state);
  return lines.join('\n');
}

export function addCriterion(body, text) {
  const parsed = parseTicketBody(body);
  const normalized = (body || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  if (!parsed.hasCriteriaSection) return `${normalized}\n\n## Acceptance criteria\n${formatCriterion(text, 'pending')}\n`;
  const lines = normalized.split('\n');
  const last = parsed.criteria.length ? parsed.criteria[parsed.criteria.length - 1].line
    : lines.findIndex((l) => AC_HEADING.test(l.trim()));
  lines.splice(last + 1, 0, formatCriterion(text, 'pending'));
  return lines.join('\n') + '\n';
}

export function setTestingUrl(body, url) {
  const normalized = (body || '').replace(/\r\n/g, '\n');
  if (TESTING_URL.test(normalized)) return normalized.replace(TESTING_URL, `**Testing URL:** ${url}`);
  return `**Testing URL:** ${url}\n\n${normalized}`;
}

export function statusFromLabels(labels) {
  const names = labels.map((l) => (typeof l === 'string' ? l : l.name));
  const s = names.find((n) => n.startsWith('status:'));
  return s ? s.slice('status:'.length) : 'backlog';
}

export function labelValue(labels, prefix) {
  const names = labels.map((l) => (typeof l === 'string' ? l : l.name));
  const s = names.find((n) => n.startsWith(prefix + ':'));
  return s ? s.slice(prefix.length + 1) : '';
}

export function withStatus(labels, status) {
  const names = labels.map((l) => (typeof l === 'string' ? l : l.name)).filter((n) => !n.startsWith('status:'));
  return [...names, `status:${status}`];
}
