import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { catalogPriceLabel, demoCopy, priceFromLabel } from './demo-copy';

describe('demo-copy', () => {
  it('localizes exhibition discovery copy in zh-TW and en', () => {
    assert.match(priceFromLabel(800, 'zh-TW'), /800.*起/);
    assert.match(priceFromLabel(800, 'en'), /From.*800/);
    assert.equal(priceFromLabel(0, 'en'), 'Free');
    assert.equal(
      catalogPriceLabel({ price: 0, priceText: '¥1,800' }, 'en'),
      '¥1,800'
    );
    assert.match(demoCopy('en').homeLead, /Taipei and Tokyo/);
    assert.match(demoCopy('zh-TW').demoBannerBody, /官方頁面/);
    assert.equal(demoCopy('en').searchEvents, 'Search exhibitions');
    assert.match(demoCopy('en').searchHint, /type/);
    assert.match(demoCopy('en').searchKeyboardHint, /Enter/);
    assert.equal(demoCopy('zh-TW').searchErrorRateLimit.includes('太多'), true);
    assert.equal(demoCopy('ja').searching, '検索中…');
    assert.equal(demoCopy('zh-TW').backToEvents, '回到展覽目錄');
    assert.match(demoCopy('zh-TW').checkoutSubmitFailed, /沒有成立/);
    assert.match(demoCopy('en').checkoutSubmitFailed, /not created/);
    assert.match(demoCopy('ja').checkoutSubmitFailed, /成立していません/);
    assert.equal(demoCopy('en').sessions, 'Schedule');
    assert.equal(demoCopy('en').skipToContent, 'Skip to content');
    assert.equal(demoCopy('en').lineChat, 'Ask on LINE');
    assert.equal(demoCopy('zh-TW').officialSource, '官方頁面');
    assert.equal(
      demoCopy('en').emptyCity('TOKYO'),
      'No exhibitions listed in Tokyo'
    );
    assert.equal(demoCopy('zh-TW').endedNotice, '這檔展覽已結束');
    assert.equal(
      demoCopy('en').lineLoginCancelled,
      'LINE sign-in was cancelled'
    );
    assert.equal(
      demoCopy('ja').lineOutside,
      'このページは LINE で開いてください'
    );
    assert.equal(demoCopy('en').shareListing, 'Share this listing');
    assert.equal(demoCopy('zh-TW').orderReceiptFree.includes('無需付款'), true);
    assert.equal(demoCopy('en').ticketNumber, 'Ticket number');
    assert.match(demoCopy('zh-TW').orderReceiptNextFree, /同一張票/);
    assert.equal(
      demoCopy('zh-TW').orderReceiptNextFree.includes('這個瀏覽器'),
      false
    );
    assert.match(demoCopy('en').orderReceiptNextFree, /same ticket/);
    assert.equal(demoCopy('ja').orderReceiptFree.includes('支払い'), true);
    assert.match(demoCopy('zh-TW').orderReceiptPayOnSite, /報名已成立/);
    assert.equal(demoCopy('zh-TW').orderPayOnSitePending, '入場時付款');
    assert.equal(demoCopy('zh-TW').orderPayOnSiteMethod, '現場付費');
    assert.equal(demoCopy('zh-TW').orderShowQr, '出示 QR 入場券');
    assert.equal(demoCopy('zh-TW').orderScanCheckIn, '掃描簽到');
    assert.match(demoCopy('zh-TW').showQrLead, /出示這個 QR/);
    assert.match(demoCopy('zh-TW').scanLead, /工作人員/);
    assert.equal(demoCopy('zh-TW').orderTicketKinds(1, 2), '共 1 種票券，總計 2 張');
    assert.equal(demoCopy('zh-TW').navTickets, '我的票券');
    assert.equal(demoCopy('en').addToCalendar, 'Add to calendar');
    assert.equal(demoCopy('ja').admissionFree, '無料');
    assert.equal(demoCopy('zh-TW').retryLogin, '再試一次登入');
    assert.equal(demoCopy('ja').appError, 'ページで問題が起きました');
    assert.equal(demoCopy('en').navAccount, 'Account');
    assert.equal(demoCopy('en').passkeyLogin, 'Sign in with passkey');
    assert.match(
      demoCopy('en').alreadyLinkedToOtherUser,
      /already linked to another user/
    );
    assert.match(demoCopy('zh-TW').lastSignInMethod, /至少要保留/);
    assert.match(demoCopy('en').sessionNotFresh, /Sign in again/);
  });

  it('localizes Japanese discovery and registration copy', () => {
    const copy = demoCopy('ja');
    assert.equal(copy.navEvents, '展覧会');
    assert.equal(copy.venue, '会場');
    assert.equal(copy.when, '会期');
    assert.equal(copy.free, '無料');
    assert.match(copy.homeLead, /台北と東京/);
    assert.equal(copy.searchEvents, '展覧会を検索');
    assert.equal(copy.skipToContent, '本文へスキップ');
    assert.equal(copy.langJa, '日本語');
    assert.equal(copy.checkoutTitle, '申込受付中');
    assert.equal(copy.cash, '現地払い');
    assert.equal(copy.region.TOKYO, '東京');
  });

  it('localizes ticket notify signup copy for sale states', () => {
    const zh = demoCopy('zh-TW');
    assert.equal(zh.notifyOnSaleTitle, '尚未開賣');
    assert.match(zh.notifyOnSaleBody, /不會發票或 QR/);
    assert.equal(zh.notifyWaitlistButton, '登記候補');
    assert.match(zh.notifyWaitlistConfirmed, /模擬登記，不會發送通知/);
    assert.equal(zh.demoEventsTitle, '示範活動');
    assert.equal(demoCopy('en').category.exhibition, 'Exhibition');
    assert.equal(zh.notifyOnSaleButton, '登記開賣通知');
    assert.equal(zh.checkoutExternalTitle, '外部展覽');
    assert.match(zh.checkoutNotifySelectSessionHint, /不會發票或 QR/);
    assert.equal(zh.checkoutSelectTicketsTitle, '可報名');
    assert.equal(zh.checkoutTitle, '可報名');
    assert.equal(zh.visitBadgeClosed, '當日休館');
    assert.equal(zh.visitBadgeOpen, '確認開館');
    assert.equal(zh.visitBadgeUnknown, '未確認');
    assert.match(zh.checkoutIdentityOptional, /不必先登入/);
    assert.match(zh.checkoutIdentityOptionalBind, /LINE 登入/);
    assert.equal(zh.illustrativeCover.includes('示意'), true);
    assert.equal(zh.visitDayClosed('2026-12-29'), '2026-12-29 當天休館');
    assert.match(zh.notifyWaitlistConfirmed, /模擬登記，不會發送通知/);
    assert.equal(zh.notifyWaitlistTitle, '已額滿可候補');
    assert.match(zh.notifyWaitlistBody, /候補僅登記通知/);
    assert.match(zh.notifyWaitlistBody, /確認釋出席次後才會發票與 QR/);
    const en = demoCopy('en');
    assert.match(en.notifyOnSaleTitle, /Not on sale yet/i);
    assert.match(en.notifyWaitlistBody, /notice-only/i);
  });
});
