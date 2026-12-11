// Signs in to stage the way a person would: username, password, then a
// 6-digit code from an authenticator app. The QA agent's account has its
// own authenticator key, so the code can be generated here instead of on
// a phone. The signed-in session is saved and reused by every test.
import { test as setup, expect } from '@playwright/test';
import * as OTPAuth from 'otpauth';
import { mkdirSync } from 'node:fs';

const AUTH_FILE = '.auth/qa-agent.json';

setup('sign in as the QA agent', async ({ page }) => {
  mkdirSync('.auth', { recursive: true });
  await page.goto('discussions.html');
  await expect(page).toHaveURL(/index\.html/);

  await page.getByLabel('Username').fill(process.env.QA_USERNAME || 'qa.agent');
  await page.getByLabel('Password').fill(process.env.QA_PASSWORD || 'QA-Agent-2026!');
  await page.getByRole('button', { name: 'Next' }).click();

  const totp = new OTPAuth.TOTP({ secret: process.env.QA_TOTP_SECRET || 'MINITRACKERQATESTERDEMOSECRETKEY' });
  await page.getByLabel('Verification code').fill(totp.generate());
  await page.getByRole('button', { name: 'Verify' }).click();

  await expect(page).toHaveURL(/discussions\.html/);
  await expect(page.getByRole('heading', { name: 'Discussions', level: 1 })).toBeVisible();
  // Start every test with fresh sample data.
  await page.evaluate(() => localStorage.removeItem('mtrack.discussions'));
  await page.context().storageState({ path: AUTH_FILE });
});
