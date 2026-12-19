import { expect, test } from '@playwright/test';

test.describe('Desktop portal E2E regressions', () => {
  test('silver ring sessions show Sat/Sun labels aligned to dates', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_taipei_silver_ring/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(
      page.getByTestId('session-display-name-event_mc_taipei_silver_ring-session-sat')
    ).toHaveText('週六班');
    await expect(
      page.getByTestId('session-display-name-event_mc_taipei_silver_ring-session-sun')
    ).toHaveText('週日班');
    await expect(page.getByText('2027-03-15')).toHaveCount(0);
  });

  test('riverside fair free ticket enables register without pay-on-site copy', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_riverside_fair/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '市集日' })
      .click();
    await expect(page.locator('[data-ticket-selector]')).not.toContainText(
      '請先選擇場次'
    );
    await page
      .getByTestId('ticket-increment-event_mc_riverside_fair-ticket')
      .click();
    await expect(
      page.getByRole('heading', { name: '選擇付款方式' })
    ).toHaveCount(0);
    await expect(page.getByTestId('checkout-free-registration-note')).toBeVisible();
    await expect(page.getByTestId('checkout-order-total')).toHaveText('免費');
    const summary = page.getByTestId('checkout-order-summary');
    await summary.scrollIntoViewIfNeeded();
    await expect(summary).toContainText('共 1 張票券');
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
  });

  test('on-sale alert checkout shows notify copy on initial load', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_ticket_tbd/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('checkout-intro-title')).toHaveText(
      '登記開賣通知'
    );
    await expect(page.getByTestId('checkout-intro-lead')).toContainText(
      '不會發票或 QR'
    );
    await expect(page.getByTestId('checkout-mock-payment-banner')).toContainText(
      '登記開賣通知'
    );
    await expect(page.getByTestId('checkout-mock-payment-banner')).not.toContainText(
      '模擬報名'
    );
  });

  test('catalog default list surfaces Taipei/Tokyo before ended Taichung row', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/zh-TW/events', { waitUntil: 'networkidle' });
    const cards = page.getByTestId('catalog-results').locator('li');
    await expect(cards.first()).toBeVisible();
    const firstTitle = await cards.first().locator('h2').innerText();
    expect(firstTitle).not.toMatch(/夏日開源小聚/);
    const summerIndex = await cards.evaluateAll((nodes, title) => {
      return nodes.findIndex(node =>
        (node.textContent ?? '').includes(title)
      );
    }, '夏日開源小聚');
    if (summerIndex >= 0) {
      expect(summerIndex).toBeGreaterThan(0);
    }
  });

  test('desktop filter bar leaves first result row above the fold', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/zh-TW/events', { waitUntil: 'networkidle' });
    const filterBar = page.getByTestId('catalog-filter-bar');
    const firstCard = page.getByTestId('catalog-results').locator('li').first();
    await expect(filterBar).toBeVisible();
    await expect(firstCard).toBeVisible();
    const viewport = page.viewportSize();
    assertViewport(viewport);
    const filterBottom = (await filterBar.boundingBox())?.y ?? 0;
    const filterHeight = (await filterBar.boundingBox())?.height ?? 0;
    const cardTop = (await firstCard.boundingBox())?.y ?? 9999;
    expect(filterBottom + filterHeight).toBeLessThan(520);
    expect(cardTop).toBeLessThan(viewport.height - 40);
  });
});

function assertViewport(
  viewport: { width: number; height: number } | null
): asserts viewport is { width: number; height: number } {
  if (!viewport) {
    throw new Error('viewport missing');
  }
}