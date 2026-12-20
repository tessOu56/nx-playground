import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ hasTouch: true });

test.describe('catalog date picker and event cards', () => {
  test('card titles stay at least one line tall', async ({ page }) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/zh-TW/events', { waitUntil: 'domcontentloaded' });
      const cards = page.getByTestId('catalog-results').locator('li');
      await expect(cards.first()).toBeVisible();
      const count = Math.min(await cards.count(), 10);
      for (let index = 0; index < count; index += 1) {
        const title = cards.nth(index).locator('h2');
        const metrics = await title.evaluate(element => ({
          height: element.getBoundingClientRect().height,
          lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
        }));
        expect(metrics.height + 1).toBeGreaterThanOrEqual(metrics.lineHeight);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(1);
    }
  });

  test('date picker and long event titles stay usable by keyboard and touch', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(page.getByTestId('catalog-results').locator('li').first()).toBeVisible();

    const toggle = page.getByRole('button', { name: '進階篩選' });
    if (await toggle.isVisible()) {
      await toggle.click();
    }
    const picker = page.getByRole('button', { name: /參觀日期/ });
    await expect(picker).toBeVisible();
    await picker.focus();
    await expect(picker).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();

    const closed = await new AxeBuilder({ page })
      .include('#event-visit-date')
      .include('[role="dialog"]')
      .analyze();
    expect(closed.violations, JSON.stringify(closed.violations, null, 2)).toEqual(
      []
    );

    await page.keyboard.press('Escape');
    const card = page
      .getByTestId('catalog-results')
      .locator('li')
      .filter({ hasText: '少女漫画' })
      .first();
    await expect(card.locator('h2')).toContainText('少女漫画');
    const titleMetrics = await card.locator('h2').evaluate(node => ({
      scroll: node.scrollHeight,
      client: node.clientHeight,
    }));
    expect(titleMetrics.scroll).toBeLessThanOrEqual(titleMetrics.client + 1);

    const cards = await new AxeBuilder({ page })
      .include('[data-testid="catalog-results"]')
      .analyze();
    expect(cards.violations, JSON.stringify(cards.violations, null, 2)).toEqual(
      []
    );

    await card.getByRole('link').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/zh-TW\/events\/event_ext_/);
  });

  test('event card link has a touch target and opens from tap', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/zh-TW/events?city=TOKYO', {
      waitUntil: 'domcontentloaded',
    });
    const link = page
      .getByTestId('catalog-results')
      .locator('li')
      .first()
      .getByRole('link');
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box && box.height).toBeGreaterThanOrEqual(44);
    await link.tap();
    await expect(page).toHaveURL(/\/zh-TW\/events\/[^/?]+/);
  });
});
