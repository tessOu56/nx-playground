import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  displayExhibitionDescription,
  exhibitionStatusSentence,
} from './exhibition-status-copy';

const ended = {
  description: '一天把 OpenAPI、Prisma 與模組邊界走完。報名已截止，活動尚未舉行。',
  status: 'completed' as const,
  date: '2026-12-01',
  endsAt: '2026-12-01T16:00:00.000Z',
  sessions: [],
};

describe('exhibition status copy', () => {
  it('derives the ended sentence from the event date', () => {
    assert.equal(
      exhibitionStatusSentence(ended, 'zh-TW'),
      '活動已於 2026-12-01 結束'
    );
  });

  it('drops a stale not-yet-held sentence after the event has ended', () => {
    assert.equal(
      displayExhibitionDescription(ended, 'zh-TW'),
      '一天把 OpenAPI、Prisma 與模組邊界走完。'
    );
  });
});
