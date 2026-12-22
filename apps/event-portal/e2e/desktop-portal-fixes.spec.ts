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
    await expect(page.getByTestId('checkout-order-summary')).toContainText('免費入場 × 1');
    await expect(page.getByTestId('checkout-order-summary')).not.toContainText('$0');
    const summary = page.getByTestId('checkout-order-summary');
    await summary.scrollIntoViewIfNeeded();
    await expect(summary).toContainText('共 1 張票券');
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
    await page.getByRole('button', { name: '參加' }).click();
    await expect(page).toHaveURL(/\/orders\//);
    await expect(page.getByRole('heading', { name: '電子票券' })).toBeVisible();
    const ticketLink = page.getByRole('link', { name: '出示 QR 入場券' });
    await expect(ticketLink).toBeVisible();
    const orderUrl = page.url();
    await page.reload();
    await expect(page).toHaveURL(orderUrl);
    await expect(ticketLink).toBeVisible();
    await expect(page.getByText('票項明細仍是殼')).toHaveCount(0);
    await expect(page.getByText('付款仍是示範殼')).toHaveCount(0);
    await expect(page.getByText('免費入場')).toBeVisible();
    await expect(page.getByTestId('order-receipt-status')).toContainText('無需付款');
    const fresh = await page.context().browser()?.newContext();
    if (!fresh) throw new Error('browser context unavailable');
    const lookup = await fresh.newPage();
    await lookup.goto(orderUrl, { waitUntil: 'domcontentloaded' });
    await expect(lookup.getByText('免費入場')).toBeVisible();
    await expect(lookup.getByTestId('order-ticket-number')).toContainText('票號');
    await expect(lookup.getByText('票項明細仍是殼')).toHaveCount(0);
    await fresh.close();
    await expect(page.getByTestId('order-settlement')).toHaveText('無需付款');
    await expect(page.getByTestId('order-ticket-number')).toContainText('票號');
    await expect(page.getByText('付款已確認')).toHaveCount(0);
    await expect(page.getByText('現金付款')).toHaveCount(0);
    await ticketLink.click();
    await expect(page).toHaveURL(/\/check-in/);
    await expect(page.getByRole('heading', { name: '出示入場券' })).toBeVisible();
    await expect(page.getByText('掃描 QR Code 完成活動簽到')).toHaveCount(0);
    await expect(page.getByTestId('ticket-qr')).toBeVisible();
    await expect(page.getByText('可報到')).toBeVisible();
    await expect(page.getByText('票券不存在')).toHaveCount(0);
    await page.goto('/zh-TW/orders');
    await expect(page.getByTestId('ticket-wallet')).toBeVisible();
    await expect(page.getByRole('heading', { name: '我的票券' })).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('ticket-wallet')).toBeVisible();
    await page.getByRole('button', { name: '查看票券' }).first().click();
    await expect(page.getByRole('link', { name: '開啟 QR 入場券' })).toBeVisible();
  });

  test('free admission filter and calendar export stay on the listing', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events?admission=free', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('catalog-admission-free')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    const cards = page.getByTestId('catalog-results').locator('li');
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(cards.nth(index)).toContainText(/免費|Free|無料/);
    }
    await page.goto('/zh-TW/events/event_ext_mori_mariko_sansan', {
      waitUntil: 'domcontentloaded',
    });
    const download = page.waitForEvent('download');
    await page.getByTestId('exhibition-add-calendar').click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('event_ext_mori_mariko_sansan.ics');
  });

  test('free registration issues one ticket and a failed retry keeps the session', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let posts = 0;
    await page.route('**/api/orders', async route => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      posts += 1;
      if (posts === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          headers: { 'x-request-id': 'nx01-retry' },
          body: JSON.stringify({
            code: 'INTERNAL',
            message: 'temporary failure',
            requestId: 'nx01-retry',
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/zh-TW/events/event_mc_riverside_fair/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '市集日' })
      .click();
    await page
      .getByTestId('ticket-increment-event_mc_riverside_fair-ticket')
      .click();
    await expect(page.getByTestId('attendee-demo-identity')).toContainText(
      '模擬報名不必先登入'
    );
    const register = page.getByRole('button', { name: '參加' });
    await register.click();
    await expect(page.getByTestId('checkout-error-request-id')).toContainText(
      'nx01-retry'
    );
    await expect(page.getByTestId('checkout-order-total')).toHaveText('免費');
    await expect(
      page.getByTestId('checkout-order-summary').getByText('市集日')
    ).toBeVisible();
    await register.click();
    await register.click({ timeout: 500 }).catch(() => undefined);
    await expect(page).toHaveURL(/\/orders\//);
    await expect(page.getByTestId('order-ticket-number')).toHaveCount(1);
    expect(posts).toBeGreaterThanOrEqual(2);
    await page.reload();
    await expect(page.getByTestId('order-ticket-number')).toBeVisible();
    await expect(page.getByRole('link', { name: '出示 QR 入場券' })).toBeVisible();
  });

  test('on-sale alert checkout shows notify copy on initial load', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_ticket_tbd/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('checkout-intro-title')).toHaveText(
      '尚未開賣'
    );
    await expect(page.getByTestId('checkout-intro-lead')).toContainText(
      '不會發票或 QR'
    );
    await expect(page.getByTestId('checkout-mock-payment-banner')).toContainText(
      '尚未開賣'
    );
    await expect(page.getByTestId('checkout-mock-payment-banner')).not.toContainText(
      '可報名'
    );
    await expect(page.getByTestId('checkout-ticket-heading')).toHaveText(
      '尚未開賣'
    );
    await expect(page.locator('[data-ticket-selector]')).not.toContainText(
      '查看可購買的票券'
    );
    await expect(page.locator('[data-ticket-selector]')).toContainText(
      '選好場次後即可登記開賣通知'
    );
  });

  test('detail back link keeps filters after switching language', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run',
      { waitUntil: 'domcontentloaded' }
    );
    await expect(
      page.getByTestId('catalog-results').locator('li').first()
    ).toBeVisible();
    await page.getByRole('link', { name: /查看詳情/ }).first().click();
    await expect(page).toHaveURL(/\/zh-TW\/events\/[^/?]+/);
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/en\/events\/[^/?]+/);
    await page.getByRole('link', { name: 'Back to exhibitions' }).click();
    await expect(page).toHaveURL(/\/en\/events\?/);
    await expect(page).toHaveURL(/city=TOKYO/);
    await expect(page).toHaveURL(/visitDate=2026-12-29/);
    await expect(page).toHaveURL(/visitMode=within_run/);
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

  test('clear filters after a dated Hammer search resets city and date', async ({
    page,
  }) => {
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run',
      { waitUntil: 'domcontentloaded' }
    );
    await page.getByRole('link', { name: /少女漫畫/ }).first().click();
    await page.getByRole('link', { name: '回到展覽目錄' }).click();
    await expect(page).toHaveURL(/city=TOKYO/);
    await page.locator('#event-search').fill('Hammer');
    await expect(page).toHaveURL(/q=Hammer/);
    await expect(page.getByTestId('events-search-empty')).toBeVisible();
    await page
      .getByTestId('catalog-results')
      .getByRole('button', { name: '清除篩選' })
      .click();
    await expect(page).toHaveURL(/\/zh-TW\/events\/?$/);
    await expect(page.locator('#event-search')).toHaveValue('');
    await expect(
      page.getByRole('button', { name: '東京', pressed: true })
    ).toHaveCount(0);
  });

  test('silver ring checkout explains optional LINE login and payment next step', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_taipei_silver_ring/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('checkout-ticket-heading')).toHaveText(
      '可報名'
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
    await expect(page.getByTestId('attendee-demo-identity')).toContainText(
      '不必先登入'
    );
    await expect(page.getByTestId('checkout-payment-applied')).toContainText(
      '已直接帶入'
    );
    await expect(page.getByRole('button', { name: '現場付費' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
  });

  test('paid Anvil checkout applies on-site payment and waitlist copy stays distinct', async ({
    page,
  }) => {
    await page.goto('/zh-TW/events/event_mc_anvil_open/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByTestId('checkout-intro-title')).toHaveText('可報名');
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '上午場' })
      .click();
    await page.getByTestId('ticket-increment-event_mc_anvil_open-ticket').click();
    await expect(page.getByTestId('checkout-order-total')).toContainText('1,200');
    await expect(page.getByTestId('checkout-payment-applied')).toBeVisible();
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();

    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '下午場' })
      .click();
    await expect(page.getByTestId('checkout-intro-title')).toHaveText(
      '已額滿可候補'
    );
    await expect(page.getByTestId('checkout-intro-lead')).not.toContainText(
      '尚未開賣'
    );
    await expect(page.getByTestId('checkout-ticket-heading')).toHaveText(
      '已額滿可候補'
    );
    await expect(page.getByTestId('ticket-waitlist-signup')).toHaveText(
      '登記候補'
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
    await expect(cards.filter({ hasText: '夏日開源小聚' })).toHaveCount(0);
    await expect(
      page.getByTestId('catalog-demo-events').getByText('夏日開源小聚')
    ).toBeVisible();
  });

  test('narrow catalog shows full titles and keeps date filters advanced', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/zh-TW/events', { waitUntil: 'networkidle' });
    await expect(page.locator('#event-dates')).toBeHidden();
    await expect(
      page.getByTestId('catalog-advanced-filters-toggle')
    ).toBeVisible();
    const firstTitle = page
      .getByTestId('catalog-results')
      .locator('li')
      .first()
      .locator('h2');
    await expect(firstTitle).toBeVisible();
    const titleBox = await firstTitle.boundingBox();
    expect(titleBox && titleBox.y + titleBox.height).toBeLessThanOrEqual(844);
    const cards = page.getByTestId('catalog-results').locator('li');
    const sample = Math.min(9, await cards.count());
    for (let index = 0; index < sample; index += 1) {
      const metrics = await cards.nth(index).locator('h2').evaluate(node => ({
        scroll: node.scrollHeight,
        client: node.clientHeight,
      }));
      expect(metrics.scroll).toBeLessThanOrEqual(metrics.client + 1);
    }
    await page.setViewportSize({ width: 320, height: 700 });
    const traveler = page
      .getByTestId('catalog-results')
      .locator('h2')
      .filter({ hasText: '王雅慧：旅行者' })
      .first();
    await expect(traveler).toBeVisible();
    const travelerHeight = await traveler.evaluate(
      node => node.getBoundingClientRect().height
    );
    expect(travelerHeight).toBeGreaterThanOrEqual(24);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('catalog-advanced-filters-toggle').click();
    await expect(page.locator('#event-dates')).toBeVisible();
    await expect(page.locator('#event-category')).toBeVisible();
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

  test('dated desktop cards show two title lines, venue, and visit badge', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1363, height: 900 });
    await page.goto(
      '/zh-TW/events?city=TOKYO&visitDate=2026-12-29&visitMode=within_run',
      { waitUntil: 'networkidle' }
    );
    const card = page
      .getByTestId('catalog-results')
      .locator('li')
      .filter({ hasText: '少女漫畫' })
      .first();
    await expect(card.getByTestId('catalog-card-visit-badge')).toHaveText(
      '當日休館'
    );
    await expect(card.getByText('展出中')).toHaveCount(0);
    await expect(card.getByText(/東京都港区/)).toHaveCount(0);
    await expect(card.getByText(/資料來源：/)).toHaveCount(0);
    const title = card.locator('h2');
    const venue = card.getByTestId('catalog-card-venue');
    await expect(venue).toContainText('國立新美術館');
    const titleMetrics = await title.evaluate(node => ({
      height: node.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(node).lineHeight),
    }));
    expect(titleMetrics.height).toBeGreaterThanOrEqual(
      titleMetrics.lineHeight * 2 - 1
    );
    const venueMetrics = await venue.evaluate(node => ({
      height: node.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(node).lineHeight),
    }));
    expect(venueMetrics.height).toBeLessThanOrEqual(venueMetrics.lineHeight + 1);
  });
});

function assertViewport(
  viewport: { width: number; height: number } | null
): asserts viewport is { width: number; height: number } {
  if (!viewport) {
    throw new Error('viewport missing');
  }
}