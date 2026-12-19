import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { demoCopy } from '@/libs/i18n/demo-copy';

import {
  checkoutSelectionHintCopy,
  shouldShowCheckoutSelectionHint,
} from './order-summary-hint';

describe('checkout register selection hint', () => {
  it('shows when ready but session and tickets are incomplete', () => {
    assert.equal(
      shouldShowCheckoutSelectionHint({
        hasError: false,
        isReady: true,
        canProceedToNext: false,
      }),
      true
    );
  });

  it('hides once checkout can proceed', () => {
    assert.equal(
      shouldShowCheckoutSelectionHint({
        hasError: false,
        isReady: true,
        canProceedToNext: true,
      }),
      false
    );
  });

  it('uses localized checkout hint copy for zh-TW, en, and ja', () => {
    assert.match(
      demoCopy('zh-TW').checkoutRegisterSelectionHint,
      /場次與票數/
    );
    assert.match(
      demoCopy('en').checkoutRegisterSelectionHint.toLowerCase(),
      /session/
    );
    assert.match(demoCopy('ja').checkoutRegisterSelectionHint, /枚数/);
    assert.equal(
      checkoutSelectionHintCopy(demoCopy('zh-TW'), false),
      demoCopy('zh-TW').checkoutRegisterSelectionHint
    );
    assert.equal(
      checkoutSelectionHintCopy(demoCopy('zh-TW'), true),
      demoCopy('zh-TW').checkoutRegisterSelectionHintFree
    );
  });

  it('hides while identity is loading or data is invalid', () => {
    assert.equal(
      shouldShowCheckoutSelectionHint({
        hasError: false,
        isReady: false,
        canProceedToNext: false,
      }),
      false
    );
    assert.equal(
      shouldShowCheckoutSelectionHint({
        hasError: true,
        isReady: true,
        canProceedToNext: false,
      }),
      false
    );
  });
});