// Mini-Tracker settings. Everything here is demo-only: there is no real
// server, and these accounts protect nothing. In a real company the
// QA agent's password and authenticator secret would be GitHub secrets.

export const CONFIG = {
  appName: 'Mini-Tracker',
  projectName: 'Demo Project',
  sprint: { key: 'TRK-S1', name: 'Sprint 1', start: 'Dec 7, 2026', end: 'Dec 21, 2026',
    goal: 'Ship the Discussions MVP: list view, discussion page, comments and subscriptions.' },

  // Which GitHub repository holds the tickets. Leave empty to work it out
  // from the GitHub Pages address (https://OWNER.github.io/REPO/).
  repo: '',
  fallbackRepo: 'ryansha30/qa-agent-demo',

  // Demo accounts. Each has its own authenticator secret, like a real
  // MFA app. Add the secret to Microsoft Authenticator ("Enter code
  // manually") to log in with your phone, just like at work.
  users: [
    { username: 'demo.admin', password: 'Demo-Admin-2026!', displayName: 'Demo Admin', initials: 'DA',
      totpSecret: 'MINITRACKERDEMOADMINSECRETKEYABC' },
    { username: 'qa.agent', password: 'QA-Agent-2026!', displayName: 'QA Agent', initials: 'QA',
      totpSecret: 'MINITRACKERQATESTERDEMOSECRETKEY' },
  ],

  // ---------------------------------------------------------------
  // PLANTED BUG for the demo. While this is true, the "Replying to"
  // bar on a Discussions message names the wrong person.
  // To "fix" the bug like a developer would: change true to false,
  // commit, and wait a minute for stage to redeploy.
  // ---------------------------------------------------------------
  bugs: {
    replyShowsWrongName: false,
  },
};

export function currentRepo() {
  if (CONFIG.repo) return CONFIG.repo;
  const host = location.hostname;
  if (host.endsWith('.github.io')) {
    const owner = host.split('.')[0];
    const repo = location.pathname.split('/').filter(Boolean)[0];
    if (repo) return `${owner}/${repo}`;
  }
  return CONFIG.fallbackRepo;
}
