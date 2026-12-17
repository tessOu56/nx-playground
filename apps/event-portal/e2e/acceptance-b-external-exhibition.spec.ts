import { expect, test } from '@playwright/test';

const SCREENSHOT = '/opt/cursor/artifacts/acceptance-b-external-exhibition.png';

test.describe('B — external exhibitions vs Metalcraft demo', () => {
  test('event_ext shows source, closures, 前往官方 only — no register CTA', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_ext_nact_shojo_manga', {
      waitUntil: 'domcontentloaded',
    });
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.getByTestId('exhibition-listing-source')).toContainText(
      'nact-tokyo'
    );
    await expect(page.getByText(/休館/)).toBeVisible();
    await expect(page.getByTestId('exhibition-go-official')).toContainText(
      '前往官方'
    );
    await expect(page.getByTestId('exhibition-register-cta')).toHaveCount(0);

    await page.screenshot({ path: SCREENSHOT, fullPage: true });
  });
});