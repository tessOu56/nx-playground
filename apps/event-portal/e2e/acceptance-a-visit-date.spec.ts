import { expect, test } from '@playwright/test';

const SCREENSHOT = '/opt/cursor/artifacts/acceptance-a-visit-date.png';

test.describe('A — catalog visit date filter', () => {
  test('labels active filter and excludes closure days when 當天開館', async ({
    page,
  }) => {
    const closureDay =
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-30&visitMode=open_that_day';
    await page.goto(closureDay, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('catalog-results').first()).toBeVisible();
    await expect(page.getByTestId('catalog-visit-filter-active')).toContainText(
      '2026-12-30'
    );
    await expect(page.getByTestId('catalog-visit-filter-active')).toContainText(
      '當天開館'
    );
    await expect
      .poll(() =>
        page.getByRole('link', { name: /少女漫画・インフィニティ/ }).count()
      )
      .toBe(0);

    const withinRun =
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-30&visitMode=within_run';
    await page.goto(withinRun, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('catalog-results').first()).toBeVisible();
    await expect(page.getByTestId('catalog-visit-filter-active')).toContainText(
      '在展期內'
    );
    await expect(
      page.getByRole('link', { name: /少女漫画・インフィニティ/ })
    ).toBeVisible({ timeout: 15_000 });

    await page.screenshot({ path: SCREENSHOT, fullPage: true });
  });
});