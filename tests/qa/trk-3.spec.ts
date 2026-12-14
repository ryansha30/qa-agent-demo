import { test, expect } from '@playwright/test';

const PAGE = 'discussions.html#/m/kickoff';

test('AC1: page shows badges, title, author, date, notified count and linked ticket tags', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { name: 'Discussions pilot kickoff', level: 1 })).toBeVisible();
  await expect(page.getByText('Announcement')).toBeVisible();
  await expect(page.getByText('Pinned')).toBeVisible();
  await expect(page.getByText('Maya Patel').first()).toBeVisible();
  await expect(page.locator('article time').first()).toBeVisible();
  await expect(page.getByText('Notified 5 people')).toBeVisible();
  await expect(page.getByRole('link', { name: 'TRK-2' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'TRK-3' })).toBeVisible();
});

test('AC2: back button and breadcrumb return to the list', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Discussions pilot kickoff');
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Discussions' }).click();
  await expect(page).toHaveURL(/discussions\.html#\/$/);
  await page.goto(PAGE);
  await page.getByRole('link', { name: '← Back' }).click();
  await expect(page).toHaveURL(/discussions\.html#\/$/);
});

test('AC3: comment editor opens, validates, cancels and Ctrl+Enter posts', async ({ page }) => {
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Add your comment…' }).click();
  await expect(page.getByRole('button', { name: 'Add this comment' })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add your comment…' })).toBeVisible();

  await page.getByRole('button', { name: 'Add your comment…' }).click();
  await page.getByRole('textbox', { name: 'Your comment' }).fill('Ctrl+Enter test comment');
  await expect(page.getByRole('button', { name: 'Add this comment' })).toBeEnabled();
  await page.keyboard.press('Control+Enter');
  await expect(page.getByText('Ctrl+Enter test comment')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Comments (4)' })).toBeVisible();
});

test('AC4: reply bar and posted reply name the author of the replied-to comment', async ({ page }) => {
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Reply to this comment by Ana Rivera' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Replying to' })).toContainText('Replying to Ana Rivera');
  await page.getByRole('textbox', { name: 'Your comment' }).fill('Reply test');
  await page.keyboard.press('Control+Enter');
  await expect(page.getByText('Reply to Ana Rivera')).toBeVisible();
});

test('AC5: Subscribers card lists who is notified and offers Don\'t notify me', async ({ page }) => {
  await page.goto(PAGE);
  const card = page.getByRole('complementary', { name: 'Subscribers' });
  await expect(card.getByText('Maya Patel')).toBeVisible();
  await expect(card.getByText('QA Agent (you)')).toBeVisible();
  await card.getByRole('button', { name: "Don't notify me" }).click();
  await expect(card.getByRole('button', { name: 'Notify me again' })).toBeVisible();
  await expect(card.getByText('QA Agent (you)')).toHaveCount(0);
});
