# Mini-Tracker QA demo

A sandbox that shows an AI agent doing QA on tickets.

- `app/`: the Mini-Tracker web app (plain HTML, CSS and JavaScript, no build step). Deployed to
  GitHub Pages as "stage" by `.github/workflows/deploy-stage.yml`.
- Tickets are GitHub issues labeled `ticket`. Board columns are `status:*` labels. Acceptance
  criteria are checkboxes under `## Acceptance criteria`; see `app/js/ticket-format.js`.
- `qa/`: the QA agent. `qa/QA_AGENT.md` is its playbook; `qa/ticket.mjs` is its connector to the
  ticket system.
- `tests/`: Playwright tests. `tests/qa/` holds tests the QA agent wrote, one file per ticket.

When running as the QA agent, follow `qa/QA_AGENT.md` exactly and never edit `app/`.

Local commands: `npm run serve` (app at http://localhost:4173/qa-agent-demo/),
`npx playwright test` (starts the app itself when `STAGE_URL` is unset), `node qa/totp.mjs demo.admin`.
