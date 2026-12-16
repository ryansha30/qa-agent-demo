import { test, expect } from '@playwright/test';

const PAGE = 'discussions.html#/m/kickoff';

test('AC1: page shows badges, title, author, date, notified count and ticket links', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { name: 'Discussions pilot kickoff', level: 1 })).toBeVisible();
  await expect(page.getByText('Announcement')).toBeVisible();
  await expect(page.getByText('Pinned')).toBeVisible();
  await expect(page.getByText('Maya Patel').first()).toBeVisible();
  await expect(page.getByText('Dec 7, 2:30 PM')).toBeVisible();
  await expect(page.getByText('Notified 5 people')).toBeVisible();
  await expect(page.getByRole('link', { name: 'TRK-2' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'TRK-3' })).toHaveAttribute('href', /ticket=3/);
});

test('AC2: back button and breadcrumb return to the list', async ({ page }) => {
  await page.goto(PAGE);
  await page.getByRole('link', { name: '← Back' }).click();
  await expect(page.getByRole('heading', { name: 'Discussions', level: 1 })).toBeVisible();
  await page.goto(PAGE);
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Discussions' }).click();
  await expect(page.getByRole('heading', { name: 'Discussions', level: 1 })).toBeVisible();
});

test('AC3: comment editor, disabled submit, cancel and Ctrl+Enter', async ({ page }) => {
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Add your comment…' }).click();
  const box = page.getByRole('textbox', { name: 'Your comment' });
  await expect(box).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add this comment' })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add your comment…' })).toBeVisible();
  await page.getByRole('button', { name: 'Add your comment…' }).click();
  const text = `QA comment ${Date.now()}`;
  await box.fill(text);
  await box.press('Control+Enter');
  await expect(page.getByText(text)).toBeVisible();
});

test('AC4: reply bar names the author of the comment being replied to', async ({ page }) => {
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Reply to this comment by Leo Martins' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Replying to' })).toContainText('Leo Martins');
});

test('AC5: Subscribers card lists people and toggles notifications', async ({ page }) => {
  await page.goto(PAGE);
  const card = page.getByRole('complementary', { name: 'Subscribers' });
  await expect(card.getByText('Maya Patel')).toBeVisible();
  await expect(card.getByText('QA Agent (you)')).toBeVisible();
  await card.getByRole('button', { name: "Don't notify me" }).click();
  await expect(card.getByRole('button', { name: 'Notify me again' })).toBeVisible();
  await card.getByRole('button', { name: 'Notify me again' }).click();
  await expect(card.getByRole('button', { name: "Don't notify me" })).toBeVisible();
});
