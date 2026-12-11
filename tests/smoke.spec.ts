// Basic health checks for stage. These run before every QA session and on
// every deploy, so a broken stage is reported as "stage is down", not as a
// failed ticket.
import { test, expect } from '@playwright/test';

test('stage is up and the QA agent is signed in', async ({ page }) => {
  await page.goto('discussions.html#/');
  await expect(page.getByRole('heading', { name: 'Discussions', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /QA Agent/ })).toBeVisible();
});

test('the board page loads', async ({ page }) => {
  await page.goto('board.html');
  // The board shows either tickets or a clear error, never a blank page.
  await expect(page.locator('.columns, .board-error')).toBeVisible();
});
