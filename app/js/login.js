import { checkPassword, checkCode, startSession, getSession } from './auth.js';

const params = new URLSearchParams(location.search);
const next = params.get('next') || 'board.html';
const safeNext = /^[\w.-]+\.html/.test(next) ? next : 'board.html';

if (getSession()) location.replace(safeNext);

const pwForm = document.getElementById('password-step');
const codeForm = document.getElementById('code-step');
let pendingUser = null;

function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.hidden = !msg;
}

pwForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const user = checkPassword(pwForm.username.value, pwForm.password.value);
  if (!user) return showError('password-error', 'That username and password combination is not correct.');
  showError('password-error', '');
  pendingUser = user;
  document.getElementById('code-user').textContent = user.displayName;
  pwForm.hidden = true;
  codeForm.hidden = false;
  codeForm.code.value = '';
  codeForm.code.focus();
});

codeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = codeForm.code.value.trim();
  if (!/^\d{6}$/.test(code)) return showError('code-error', 'Enter the 6-digit code.');
  if (!(await checkCode(pendingUser, code))) return showError('code-error', 'That code is not valid. Codes change every 30 seconds.');
  startSession(pendingUser);
  location.replace(safeNext);
});

document.getElementById('back-to-password').addEventListener('click', () => {
  pendingUser = null;
  codeForm.hidden = true;
  pwForm.hidden = false;
  pwForm.username.focus();
});
