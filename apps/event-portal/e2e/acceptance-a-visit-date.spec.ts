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
    const visitFilter = page.getByTestId('catalog-visit-filter-active').first();
    await expect(visitFilter).toContainText('2026-12-30');
    await expect(visitFilter).toContainText('當天開館');
    await expect
      .poll(() =>
        page.getByRole('link', { name: /少女漫画・インフィニティ/ }).count()
      )
      .toBe(0);

    const withinRun =
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-30&visitMode=within_run';
    await page.goto(withinRun, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('catalog-results').first()).toBeVisible();
    await expect(
      page.getByTestId('catalog-visit-filter-active').first()
    ).toContainText('在展期內');
    await expect(
      page.getByRole('link', { name: /少女漫画・インフィニティ/ })
    ).toBeVisible({ timeout: 15_000 });
    const shojoCard = page
      .locator('li')
      .filter({ hasText: '少女漫画・インフィニティ' })
      .first();
    await expect(shojoCard.getByTestId('catalog-card-visit-status')).toContainText(
      '當天休館'
    );
    await expect(shojoCard.locator('h2')).toContainText('少女漫画');
    const titleBox = await shojoCard.locator('h2').boundingBox();
    expect(titleBox && titleBox.height >= 28).toBeTruthy();

    await page.screenshot({ path: SCREENSHOT, fullPage: true });
  });

  test('excludes 21_21 during the published New Year closure', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-30&visitMode=open_that_day',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(page.getByTestId('catalog-results').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /方丈記/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /珠洲/ })).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: /森万里子|森萬里子/ })
    ).toBeVisible();
  });

  test('shows within-run CTA when 當天開館 has no confirmed rows', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events?q=zzzznotfoundxyz&visitDate=2026-12-29&visitMode=open_that_day',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(
      page.getByTestId('events-visit-open-that-day-empty').first()
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: '沒有確認當天開館的展覽' }).first()
    ).toBeVisible();
    const switchCta = page.getByTestId('catalog-visit-switch-within-run').first();
    await expect(switchCta).toBeVisible();
    await switchCta.click();
    await expect(page).toHaveURL(/visitMode=within_run/);
    await expect(page).toHaveURL(/visitDate=2026-12-29/);
  });

  test('open_that_day on 2026-12-29 lists confirmed TFAM exhibitions', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events?city=TAIPEI&visitDate=2026-12-29&visitMode=open_that_day',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(page.getByTestId('catalog-results').first()).toBeVisible();
    await expect
      .poll(() =>
        page.getByRole('link', { name: /I Spy Love/ }).count()
      )
      .toBeGreaterThan(0);
    await expect(
      page
        .locator('li')
        .filter({ hasText: 'I Spy Love' })
        .first()
        .getByTestId('catalog-card-visit-status')
    ).toContainText('當天可去');
  });

  test('date picker opens from the keyboard and keeps the chosen visit date', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/zh-TW/events?city=TOKYO', {
      waitUntil: 'domcontentloaded',
    });
    const picker = page.getByRole('button', { name: '參觀日期' });
    await expect(picker).toBeVisible();
    await picker.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await picker.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/visitDate=\d{4}-\d{2}-\d{2}/);
    await expect(page).toHaveURL(/city=TOKYO/);
  });
});