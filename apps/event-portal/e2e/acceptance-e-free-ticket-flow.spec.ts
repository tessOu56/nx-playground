import { expect, test, type Page } from '@playwright/test';

const CHECKOUT = '/zh-TW/events/event_mc_riverside_fair/checkout';

async function registerTwoFreeTickets(page: Page) {
  await page.goto(CHECKOUT, { waitUntil: 'domcontentloaded' });
  await page
    .getByTestId('session-radiogroup')
    .locator('label')
    .filter({ hasText: '市集日' })
    .click();
  const increment = page.getByTestId(
    'ticket-increment-event_mc_riverside_fair-ticket'
  );
  await increment.click();
  await increment.click();
  await expect(page.getByTestId('checkout-order-summary')).toContainText(
    '免費入場 × 2'
  );
  await expect(page.getByTestId('checkout-order-total')).toHaveText('免費');

  let posts = 0;
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('/api/orders')) {
      posts += 1;
    }
  });

  const register = page.getByRole('button', { name: '參加' });
  await register.evaluate(button => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await expect(page).toHaveURL(/\/orders\//);
  await expect(page.getByTestId('order-ticket-number')).toHaveCount(2);
  await expect(page.getByText('共 1 種票券，總計 2 張')).toBeVisible();
  await expect(page.getByTestId('order-receipt-status')).toContainText('無需付款');
  expect(posts).toBe(1);

  const orderUrl = page.url();
  const ticketNumbers = await page
    .getByTestId('order-ticket-number')
    .allInnerTexts();
  await page.reload();
  await expect(page).toHaveURL(orderUrl);
  await expect(page.getByTestId('order-ticket-number')).toHaveText(ticketNumbers);
  await expect(page.getByText('共 1 種票券，總計 2 張')).toBeVisible();
}

test.describe('free ticket flow from checkout to a reloadable receipt', () => {
  for (const viewport of [
    { name: 'phone', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1440, height: 900 },
  ]) {
    test(`${viewport.name} ${viewport.width}px issues two tickets once`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await registerTwoFreeTickets(page);
    });
  }

  test('320px keeps the free receipt readable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await registerTwoFreeTickets(page);
    const ticket = page.getByTestId('order-ticket-number').first();
    await expect(ticket).toBeVisible();
    const box = await ticket.boundingBox();
    expect(box && box.width).toBeLessThanOrEqual(320);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth - doc.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(1);
    const action = page.getByRole('button', { name: '填寫報名表' }).first();
    await expect(action).toBeVisible();
    const actionBox = await action.boundingBox();
    expect(actionBox && actionBox.width).toBeGreaterThan(actionBox?.height ?? 0);
  });

  test('native 200% zoom keeps the same ticket numbers after reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
    await registerTwoFreeTickets(page);
  });

  test('failed free submit keeps the selection and explains that no order was created', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/orders', async route => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable' }),
        });
        return;
      }
      await route.continue();
    });
    await page.goto(CHECKOUT, { waitUntil: 'domcontentloaded' });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '市集日' })
      .click();
    await page
      .getByTestId('ticket-increment-event_mc_riverside_fair-ticket')
      .click();
    await page.getByRole('button', { name: '參加' }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByTestId('checkout-submit-error')).toHaveText(
      '報名沒有成立。場次與票數都還在，請再試一次。'
    );
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
    await expect(page.getByTestId('checkout-order-summary')).toContainText(
      '免費入場 × 1'
    );
  });

  test('pay-on-site checkout can continue after two tickets', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/zh-TW/events/event_mc_tokyo_showcase/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .first()
      .click();
    const increment = page.getByTestId(
      'ticket-increment-event_mc_tokyo_showcase-ticket'
    );
    await increment.click();
    await increment.click();
    await expect(page.getByTestId('checkout-order-total')).toContainText('4,400');
    await expect(page.getByRole('button', { name: '參加' })).toBeEnabled();
    await expect(page.getByTestId('checkout-register-selection-hint')).toHaveCount(
      0
    );
  });

  test('pay-on-site registration is not marked paid', async ({ page }) => {
    await page.goto('/zh-TW/events/event_mc_forged_light/checkout', {
      waitUntil: 'domcontentloaded',
    });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '展期通票' })
      .click();
    await page.getByTestId('ticket-increment-event_mc_forged_light-ticket').click();
    await page.getByRole('button', { name: '參加' }).click();
    await expect(page).toHaveURL(/\/orders\//);
    await expect(page.getByTestId('order-next-steps')).toContainText('報名已成立');
    await expect(page.getByTestId('order-next-steps')).toContainText('入場時再付款');
    await expect(page.getByText('付款已確認')).toHaveCount(0);
    await expect(page.getByTestId('order-payment-status')).toHaveText('入場時付款');
    await expect(page.getByTestId('order-payment-method')).toHaveText('現場付費');
    await expect(page.getByText('轉帳帳號')).toHaveCount(0);
    await expect(page.getByText('繳款期限')).toHaveCount(0);
    await expect(page.getByTestId('order-ticket-number')).toHaveCount(1);
    const ticketNumber = await page.getByTestId('order-ticket-number').innerText();
    await page.reload();
    await expect(page.getByText('付款已確認')).toHaveCount(0);
    await expect(page.getByTestId('order-payment-status')).toHaveText('入場時付款');
    await expect(page.getByTestId('order-payment-method')).toHaveText('現場付費');
    await expect(page.getByText('轉帳帳號')).toHaveCount(0);
    await expect(page.getByText('繳款期限')).toHaveCount(0);
    await expect(page.getByTestId('order-next-steps')).toContainText('報名已成立');
    await expect(page.getByTestId('order-ticket-number')).toHaveText(ticketNumber);
  });

  test('show QR and scan check-in are separate entries', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(CHECKOUT, { waitUntil: 'domcontentloaded' });
    await page
      .getByTestId('session-radiogroup')
      .locator('label')
      .filter({ hasText: '市集日' })
      .click();
    await page
      .getByTestId('ticket-increment-event_mc_riverside_fair-ticket')
      .click();
    await page.getByRole('button', { name: '參加' }).click();
    await expect(page).toHaveURL(/\/orders\//);
    const ticketText = await page.getByTestId('order-ticket-number').innerText();
    const ticketId = ticketText.replace(/^票號\s*/, '').trim();

    await page.getByRole('link', { name: '出示 QR 入場券' }).click();
    await expect(page).toHaveURL(/\/check-in/);
    await expect(page.getByRole('heading', { name: '出示入場券' })).toBeVisible();
    await expect(page.getByText('這頁只負責出示')).toBeVisible();
    await expect(page.getByText('掃描 QR Code 完成活動簽到')).toHaveCount(0);
    await expect(page.getByTestId('ticket-qr')).toBeVisible();

    await page.goto('/zh-TW/tickets/scan', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '掃描簽到' })).toBeVisible();
    await expect(page.getByText('這頁給工作人員')).toBeVisible();
    await expect(page.getByTestId('ticket-qr')).toHaveCount(0);
    await page.getByTestId('ticket-scan-input').fill(ticketId);
    await page.getByRole('button', { name: '核對這張票' }).click();
    await expect(page).toHaveURL(new RegExp(`/tickets/verify/${ticketId}`));
    await expect(page.getByRole('heading', { name: '票券驗證' })).toBeVisible();
  });
});
