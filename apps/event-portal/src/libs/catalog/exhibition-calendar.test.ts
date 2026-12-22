import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  exhibitionCalendarFile,
  exhibitionCalendarRange,
  nextCalendarDay,
} from './exhibition-calendar';

describe('exhibition calendar', () => {
  it('covers the inclusive run with an exclusive all-day end', () => {
    assert.equal(nextCalendarDay('2026-12-31'), '2027-01-01');
    assert.deepEqual(
      exhibitionCalendarRange({
        id: 'event_ext_2121',
        title: '方丈記',
        date: '2026-10-17',
        endsAt: '2026-12-26T10:00:00.000Z',
      }),
      { start: '2026-10-17', endExclusive: '2026-12-27' }
    );
  });

  it('writes a downloadable all-day calendar file', () => {
    const file = exhibitionCalendarFile({
      id: 'event_ext_mori_mariko_sansan',
      title: '森萬里子：燦燦, Tokyo',
      date: '2026-10-31',
      endsAt: '2027-03-29',
      location: 'Mori Art Museum',
      sourceUrl: 'https://www.mori.art.museum/en/',
    });
    assert.ok(file);
    assert.equal(file.filename, 'event_ext_mori_mariko_sansan.ics');
    assert.match(file.body, /DTSTART;VALUE=DATE:20261031/);
    assert.match(file.body, /DTEND;VALUE=DATE:20270330/);
    assert.match(file.body, /SUMMARY:森萬里子：燦燦\\, Tokyo/);
    assert.match(file.body, /LOCATION:Mori Art Museum/);
    assert.match(file.body, /URL:https:\/\/www\.mori\.art\.museum\/en\//);
  });
});
