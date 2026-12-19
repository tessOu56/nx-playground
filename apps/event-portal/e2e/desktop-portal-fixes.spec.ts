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
    await expect(page.getByTestId('checkout-ticket-heading')).toHaveText(
      '登記開賣通知'
    );
    await expect(page.locator('[data-ticket-selector]')).not.toContainText(
      '查看可購買的票券'
    );
    await expect(page.locator('[data-ticket-selector]')).toContainText(
      '選好場次後即可登記開賣通知'
    );
  });

  test('clear filters after returning from a dated list resets city and date', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(page.getByTestId('catalog-results').locator('li').first()).toBeVisible();
    await page.getByRole('link', { name: /查看詳情/ }).first().click();
    await page.getByRole('link', { name: '回到展覽目錄' }).click();
    await expect(page).toHaveURL(/city=TOKYO/);
    await page.locator('#event-search').fill('方丈記');
    await expect(page).toHaveURL(/q=/);
    await page.getByRole('button', { name: '清除篩選' }).click();
    await expect(page).toHaveURL(/\/zh-TW\/events\/?$/);
    await expect(page.locator('#event-search')).toHaveValue('');
    await expect(page.getByRole('button', { name: '東京', pressed: true })).toHaveCount(
      0
    );
  });

  test('silver ring checkout explains optional LINE login and payment next step', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_taipei_silver_ring/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('checkout-ticket-heading')).toHaveText(
      '選擇票種'
    );
    await expect(page.locator('[data-ticket-selector]')).not.toContainText(
      '查看可購買的票券'
    );
    await expect(page.getByText('週六班')).toBeVisible();
    await expect(page.getByText('週日班')).toBeVisible();
    await expect(page.getByText('2027-03-13')).toBeVisible();
    await expect(page.getByText('2027-03-14')).toBeVisible();
    await expect(page.getByTestId('checkout-register-selection-hint')).toContainText(
      '付款方式'
    );
    await page.getByTestId('session-radiogroup').locator('label').first().click();
    const increment = page.locator('[data-testid^="ticket-increment-"]').first();
    await increment.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    const summary = page.getByTestId('checkout-order-summary');
    await summary.scrollIntoViewIfNeeded();
    await expect(summary).toContainText('共 2 張票券');
    await expect(page.getByTestId('checkout-order-total')).toContainText('6,400');
    await expect(page.getByTestId('checkout-register-selection-hint')).toContainText(
      '付款方式'
    );
    await expect(page.getByTestId('attendee-demo-identity')).toContainText(
      '不必先登入'
    );
    await expect(page.getByRole('button', { name: '參加' })).toBeDisabled();
    await page.getByText('現場付費', { exact: true }).click();
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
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

  test('home hero does not show unexplained LINE preparing copy', async ({
    page,
  }) => {
    await page.goto('/zh-TW', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('準備中…')).toHaveCount(0);
    await expect(
      page.getByTestId('catalog-card-illustrative-cover').first()
    ).toBeVisible();
    const firstCard = page.locator('a.catalog-card').first();
    const title = firstCard.locator('h2');
    const visit = firstCard.getByTestId('catalog-card-visit-status');
    const venue = firstCard.getByTestId('catalog-card-venue');
    await expect(title).toBeVisible();
    await expect(visit).toBeVisible();
    await expect(venue).toBeVisible();
    const titleBox = await title.boundingBox();
    const visitBox = await visit.boundingBox();
    const venueBox = await venue.boundingBox();
    expect(titleBox && visitBox && titleBox.y < visitBox.y).toBeTruthy();
    expect(visitBox && venueBox && visitBox.y < venueBox.y).toBeTruthy();
    await expect(page.getByText(/資料來源：/)).toHaveCount(0);
  });
});

function assertViewport(
  viewport: { width: number; height: number } | null
): asserts viewport is { width: number; height: number } {
  if (!viewport) {
    throw new Error('viewport missing');
  }
}