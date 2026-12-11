#!/usr/bin/env node
// The QA agent's connector to the ticket system. Today the tickets are
// GitHub issues; to point the agent at another ticket system (like a
// company's own), only this file needs rewriting against that system's API.
//
// Usage:
//   node qa/ticket.mjs get <number>                     ticket as JSON (title, status, testing URL, criteria)
//   node qa/ticket.mjs key <number>                     prints the ticket key, e.g. TRK-3
//   node qa/ticket.mjs set-ac <number> <index> <state>  state: pending | accepted | failed | blocked | invalid
//   node qa/ticket.mjs move <number> <status>           status: backlog | todo | in-progress | testing | approved | done
//   node qa/ticket.mjs comment <number> <file.md>       posts the file as a comment
//   node qa/ticket.mjs label <number> add|remove <name> adds or removes one label
import { execFileSync } from 'node:child_process';
import {
  parseTicketBody, setCriterionState, statusFromLabels, labelValue, withStatus, ticketKey, STATUSES, AC_STATES,
} from '../app/js/ticket-format.js';

const repo = process.env.GITHUB_REPOSITORY
  || execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner'], { encoding: 'utf8' }).trim();

function gh(args, input) {
  return execFileSync('gh', args, { encoding: 'utf8', input, maxBuffer: 20 * 1024 * 1024 });
}
const getIssue = (n) => JSON.parse(gh(['api', `repos/${repo}/issues/${n}`]));
function patchIssue(n, fields) {
  return JSON.parse(gh(['api', '--method', 'PATCH', `repos/${repo}/issues/${n}`, '--input', '-'], JSON.stringify(fields)));
}

const [command, numberArg, ...rest] = process.argv.slice(2);
const number = Number(numberArg);
if (!command || !number) {
  console.error('Usage: node qa/ticket.mjs <get|key|set-ac|move|comment|label> <number> [...]');
  process.exit(2);
}

try {
switch (command) {
  case 'get': {
    const issue = getIssue(number);
    const parsed = parseTicketBody(issue.body);
    console.log(JSON.stringify({
      number,
      key: ticketKey(number),
      title: issue.title,
      status: statusFromLabels(issue.labels),
      epic: labelValue(issue.labels, 'epic'),
      testingUrl: parsed.testingUrl,
      description: parsed.description,
      acceptanceCriteria: parsed.criteria.map(({ index, text, state }) => ({ index, text, state })),
    }, null, 2));
    break;
  }
  case 'key':
    console.log(ticketKey(number));
    break;
  case 'set-ac': {
    const [index, state] = rest;
    if (!AC_STATES.includes(state)) throw new Error(`State must be one of: ${AC_STATES.join(', ')}`);
    const issue = getIssue(number);
    patchIssue(number, { body: setCriterionState(issue.body, Number(index), state) });
    console.log(`${ticketKey(number)} criterion ${index} -> ${state}`);
    break;
  }
  case 'move': {
    const [status] = rest;
    if (!STATUSES.some((s) => s.id === status)) throw new Error(`Status must be one of: ${STATUSES.map((s) => s.id).join(', ')}`);
    const issue = getIssue(number);
    patchIssue(number, { labels: withStatus(issue.labels, status) });
    console.log(`${ticketKey(number)} moved to ${STATUSES.find((s) => s.id === status).name}`);
    break;
  }
  case 'comment': {
    const [file] = rest;
    gh(['issue', 'comment', String(number), '--repo', repo, '--body-file', file]);
    console.log(`Commented on ${ticketKey(number)}`);
    break;
  }
  case 'label': {
    const [action, name] = rest;
    const flag = action === 'remove' ? '--remove-label' : '--add-label';
    gh(['issue', 'edit', String(number), '--repo', repo, flag, name]);
    console.log(`${action === 'remove' ? 'Removed' : 'Added'} label ${name} on ${ticketKey(number)}`);
    break;
  }
  default:
    console.error(`Unknown command "${command}"`);
    process.exit(2);
}
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
