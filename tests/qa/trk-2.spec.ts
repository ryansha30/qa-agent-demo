import { test, expect } from '@playwright/test';

test('AC1: each row shows title, author, date, comment count and preview', async ({ page }) => {
  await page.goto('discussions.html#/');
  const row = page.getByRole('link', { name: /Sprint 1 retro/ });
  await expect(row).toBeVisible();
  await expect(row.getByText('Sprint 1 retro: what should we keep?')).toBeVisible();
  await expect(row.getByText('Ana Rivera')).toBeVisible();
  await expect(row.getByText('Dec 10, 2026')).toBeVisible();
  await expect(row.getByLabel('0 comments')).toBeVisible();
  await expect(row.getByText(/Drop your thoughts before Friday/)).toBeVisible();
});

test('AC2: search narrows the list by title and author', async ({ page }) => {
  await page.goto('discussions.html#/');
  const box = page.getByRole('searchbox', { name: 'Search Discussions' });
  const rows = page.getByRole('list', { name: 'Messages' }).getByRole('listitem');
  await expect(rows).toHaveCount(4);
  await box.pressSequentially('maya');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Discussions pilot kickoff');
  await box.fill('retro');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Sprint 1 retro');
});

test('AC3: no match shows the empty message', async ({ page }) => {
  await page.goto('discussions.html#/');
  await page.getByRole('searchbox', { name: 'Search Discussions' }).fill('zzzz');
  await expect(page.getByText('Nothing in Discussions matches “zzzz”')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Messages' }).getByRole('listitem')).toHaveCount(0);
});

test('AC4: clicking a message opens its page', async ({ page }) => {
  await page.goto('discussions.html#/');
  await page.getByRole('link', { name: /Sprint 1 retro/ }).click();
  await expect(page).toHaveURL(/#\/m\/retro/);
  await expect(page.getByRole('heading', { name: 'Sprint 1 retro: what should we keep?', level: 1 })).toBeVisible();
});
