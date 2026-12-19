import { expect, test } from '@playwright/test';

const SCREENSHOT = '/opt/cursor/artifacts/acceptance-c-waitlist.png';

test.describe('C — waitlist notify flow', () => {
  test('登記候補 then 等待通知，尚未取得席次 — no order summary', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events/event_mc_anvil_open/checkout?session=event_mc_anvil_open-session-pm-waitlist',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(page.getByTestId('ticket-waitlist-signup')).toContainText(
      '登記候補'
    );
    await expect(page.getByTestId('checkout-order-summary')).toHaveCount(0);
    await expect(page.getByTestId('ticket-increment-event_mc_anvil_open-ticket')).toHaveCount(
      0
    );

    await page.getByTestId('ticket-waitlist-signup').click();
    await expect(page.getByTestId('ticket-notify-confirmed')).toContainText(
      '模擬登記，不會發送通知'
    );
    await page.reload();
    await expect(page.getByTestId('ticket-notify-confirmed')).toContainText(
      '模擬登記，不會發送通知'
    );

    await page.screenshot({ path: SCREENSHOT, fullPage: true });
  });
});