import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isFreeAdmission, parseAdmissionFilter } from './admission-price';

describe('isFreeAdmission', () => {
  it('keeps published free admission and rejects a free prefix with a paid amount', () => {
    assert.equal(isFreeAdmission({ priceText: 'Free' }), true);
    assert.equal(isFreeAdmission({ priceText: '免費' }), true);
    assert.equal(isFreeAdmission({ priceText: '無料' }), true);
    assert.equal(
      isFreeAdmission({ priceText: 'Free（開幕座談 ¥3,000 現地）' }),
      false
    );
    assert.equal(
      isFreeAdmission({ priceText: 'Free（開幕座談 3,000円）' }),
      false
    );
    assert.equal(isFreeAdmission({ priceText: '¥2,200 現地' }), false);
    assert.equal(isFreeAdmission({ priceText: '票價待公告' }), false);
  });

  it('treats a zero ticket price as free only when the listing has ticket prices', () => {
    assert.equal(
      isFreeAdmission({ price: 0, hasTicketPrices: true }),
      true
    );
    assert.equal(isFreeAdmission({ price: 0 }), false);
    assert.equal(parseAdmissionFilter('free'), 'free');
    assert.equal(parseAdmissionFilter('paid'), '');
  });
});
