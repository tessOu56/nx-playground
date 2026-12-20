import { expect, test } from '@playwright/test';

const SCREENSHOT = '/opt/cursor/artifacts/acceptance-b-external-exhibition.png';

test.describe('B — external exhibitions vs Metalcraft demo', () => {
  test('list opens the official exhibition page without in-site registration', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/zh-TW/events?city=TOKYO&q=少女漫画', {
      waitUntil: 'domcontentloaded',
    });
    const card = page
      .getByTestId('catalog-results')
      .getByRole('link', { name: /少女漫画/ });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/\/zh-TW\/events\/event_ext_nact_shojo_manga/);
    await expect(page.getByRole('link', { name: /前往官方/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /前往官方/ })).toHaveAttribute(
      'href',
      /nact\.jp/
    );
    await expect(page.getByRole('link', { name: '參加' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: '報名' })).toHaveCount(0);
  });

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