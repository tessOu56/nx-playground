import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  resolveSessionDisplayName,
  sessionDisplayNameForEvent,
} from './session-label';

describe('session-label', () => {
  it('maps 週六班 / 週日班 to actual calendar weekdays in Taipei', () => {
    const sat = resolveSessionDisplayName(
      { name: '週六班', date: '2027-03-13' },
      'zh-TW',
      'Asia/Taipei'
    );
    const sun = resolveSessionDisplayName(
      { name: '週日班', date: '2027-03-14' },
      'zh-TW',
      'Asia/Taipei'
    );
    assert.equal(sat, '週六班');
    assert.equal(sun, '週日班');
  });

  it('corrects drift when fixture date was a Monday labeled 週日班', () => {
    const mislabeled = resolveSessionDisplayName(
      { name: '週日班', date: '2027-03-15' },
      'zh-TW',
      'Asia/Taipei'
    );
    assert.equal(mislabeled, '週一班');
  });

  it('leaves non-weekday-class names unchanged', () => {
    assert.equal(
      resolveSessionDisplayName(
        { name: '上午場', date: '2027-04-25' },
        'zh-TW',
        'Asia/Taipei'
      ),
      '上午場'
    );
  });

  it('uses region timezone helper', () => {
    assert.equal(
      sessionDisplayNameForEvent(
        { name: '週六班', date: '2027-03-13' },
        'en',
        'TAIPEI',
        'Asia/Taipei'
      ),
      'Sat class'
    );
  });
});