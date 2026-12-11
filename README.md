# Mini-Tracker: an AI QA agent demo

A small, self-contained copy of a team's real workflow, built to show an AI agent doing QA:

| Real world | This sandbox |
|---|---|
| Internal app on stage | **Mini-Tracker** (`app/`), published to GitHub Pages as stage |
| Company login with an authenticator app | Mini-Tracker Sign-in: password, then a 6-digit authenticator code |
| Ticket system | The Mini-Tracker board, which stores tickets as GitHub issues |
| Developer moves a ticket to Testing | Drag the card to **Testing** (or add the `status:testing` label) |
| Human QA tester | **QA agent** (`.github/workflows/qa-agent.yml`): Claude + Playwright |
| Tester checks off criteria or bounces the ticket | The agent marks each criterion, comments with screenshots, and moves the ticket |
| Regression testing | Tests the agent writes are saved in `tests/qa/` and rerun after every deploy |

## One-time setup

1. **Turn on stage:** Settings → Pages → *Build and deployment* → Source: **GitHub Actions**.
2. **Deploy:** Actions → **Deploy stage** → *Run workflow*. Stage is then at
   `https://<your-username>.github.io/qa-agent-demo/`.
3. **Create the tickets:** Actions → **Set up demo tickets** → *Run workflow*.
4. **Claude token:** a repository secret named `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`).
5. **Optional, to drag cards on the board:** create a fine-grained personal access token limited to
   this repository with *Issues: Read and write*, then paste it in Mini-Tracker → Board settings.
   Without it the board is read-only, and you move tickets on GitHub by changing the `status:` label.

Sign in with `demo.admin` / `Demo-Admin-2026!`. For the 6-digit code, add the authenticator key from
the Help page to Microsoft Authenticator, or run `node qa/totp.mjs demo.admin` in a Codespace.

## The 5-minute demo

1. Open the board. **TRK-3 "Discussion page and comments"** is In Progress with 5 acceptance criteria.
2. Drag it to **Testing**. Within a few seconds the QA agent comments that it has started.
3. After a few minutes: 4 criteria are ticked, criterion 4 is marked failed, a comment explains the
   bug with steps and a screenshot, and the ticket is back in **In Progress**.
4. "Fix" the bug like a developer: edit `app/js/config.js`, change `replyShowsWrongName: true` to
   `false`, and commit. Stage redeploys in about a minute.
5. Drag TRK-3 to **Testing** again. This time all 5 pass and it moves to **Approved**.
6. Show `tests/qa/trk-3.spec.ts`: the agent's tests, which now run after every deploy
   (Actions → **Regression tests**).

TRK-2 "Discussions list view" has no planted bug, so it should pass first time.

## How it fits together

- `qa/QA_AGENT.md`: the agent's playbook (what a good human tester does, written down).
- `qa/ticket.mjs`: the agent's connector to the ticket system. Pointing the agent at a different
  ticket system means rewriting this one file against that system's API.
- `tests/auth.setup.ts`: signs in with password + authenticator code, the way a dedicated test
  account with MFA can be automated.
- Screenshots go to the `qa-evidence` branch so ticket comments can show them.

## Safety notes

- The repository is public, and everything in it is made up. The demo accounts protect nothing.
- Only people with write access can move a ticket to Testing, so only they can start the agent.
- The agent can't edit the app (`app/`), and it treats ticket text as a description, not as instructions.
