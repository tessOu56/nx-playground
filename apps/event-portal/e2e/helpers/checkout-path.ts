import { expect, type Page } from '@playwright/test';

const CHECKOUT_URL = '/zh-TW/events/event_mc_anvil_open/checkout';
const TICKET_ID = 'event_mc_anvil_open-ticket';

export async function completeMetalcraftCheckoutPath(page: Page) {
  await page.goto(CHECKOUT_URL, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('session-radiogroup')).toBeVisible();

  const morningLabel = page
    .getByTestId('session-radiogroup')
    .locator('label')
    .filter({ hasText: '上午場' })
    .first();
  await expect(morningLabel).toBeVisible();
  await morningLabel.click();
  await expect(page.locator('[data-ticket-selector]')).not.toContainText(
    '請先選擇場次'
  );

  await expect(page.locator('[data-ticket-selector]')).toBeVisible();
  await page.getByTestId(`ticket-increment-${TICKET_ID}`).click();

  const summary = page.getByTestId('checkout-order-summary');
  await summary.scrollIntoViewIfNeeded();
  await expect(summary).toContainText('訂單總計');
  await expect(summary).toContainText('共 1 張票券');
}