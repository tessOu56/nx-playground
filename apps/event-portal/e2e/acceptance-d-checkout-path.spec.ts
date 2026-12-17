import { expect, test } from '@playwright/test';

import { completeMetalcraftCheckoutPath } from './helpers/checkout-path';

const KEYBOARD_SHOT = '/opt/cursor/artifacts/acceptance-d-keyboard.png';
const MOBILE_SHOT = '/opt/cursor/artifacts/acceptance-d-mobile-375.png';
const ZOOM_SHOT = '/opt/cursor/artifacts/acceptance-d-zoom-200.png';

const TICKET_ID = 'event_mc_anvil_open-ticket';

test.describe('D — checkout path 選場次 → 選票 → 看總計', () => {
  test('keyboard only', async ({ page }) => {
    await page.goto('/zh-TW/events/event_mc_anvil_open/checkout', {
      waitUntil: 'domcontentloaded',
    });
    const sessionRadio = page.getByRole('radio', { name: /上午場/ });
    await sessionRadio.focus();
    await page.keyboard.press('Space');
    const increment = page.getByTestId(`ticket-increment-${TICKET_ID}`);
    await increment.focus();
    await page.keyboard.press('Enter');
    const summary = page.getByTestId('checkout-order-summary');
    await summary.scrollIntoViewIfNeeded();
    await expect(summary).toContainText('訂單總計');
    await expect(summary).toContainText('共 1 張票券');
    await page.screenshot({ path: KEYBOARD_SHOT, fullPage: true });
  });

  test('narrow mobile viewport 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await completeMetalcraftCheckoutPath(page);
    await page.screenshot({ path: MOBILE_SHOT, fullPage: true });
  });

  test('200% zoom', async ({ page }) => {
    await completeMetalcraftCheckoutPath(page);
    await page.addStyleTag({ content: 'html { zoom: 2; }' });
    const summary = page.getByTestId('checkout-order-summary');
    await summary.scrollIntoViewIfNeeded();
    await expect(summary).toContainText('訂單總計');
    await expect(summary).toContainText('共 1 張票券');
    await page.screenshot({ path: ZOOM_SHOT, fullPage: true });
  });
});