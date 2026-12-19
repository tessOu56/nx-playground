import { expect, test } from '@playwright/test';

test.describe('P1 — AI Search provenance link boundary', () => {
  test('verified museum exhibition shows catalog-search provenance link', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_ext_nact_shojo_manga', {
      waitUntil: 'domcontentloaded',
    });
    const link = page.getByTestId('exhibition-data-provenance-link');
    await expect(link).toBeVisible();
    await expect(link).toContainText('查看資料來源與更新時間');
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    expect(href).toContain('/catalog-search?');
    expect(href).toContain('source=nx-playground');
    expect(href).toContain('eventSource=nact-tokyo');
    expect(href).toContain('scope=public');
    expect(href).not.toContain('localhost:3000');
  });

  test('Metalcraft demo has no AI Search Portal link', async ({ page }) => {
    await page.goto('/zh-TW/events/event_mc_forged_light', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('exhibition-data-provenance-link')).toHaveCount(
      0
    );
    await expect(
      page.getByTestId('exhibition-data-provenance-link-header')
    ).toHaveCount(0);
    await expect(page.locator('a[href*="/catalog-search"]')).toHaveCount(0);
  });
});