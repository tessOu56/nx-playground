import { eventListKind } from '../api/event-stack-map';
import { demoCopy } from '../i18n/demo-copy';
import type { Event } from '../../types';

const STALE_NOT_HELD =
  /活動尚未舉行|尚未舉行|has not (yet )?taken place|まだ開催されていません/i;

export function exhibitionStatusSentence(
  event: Pick<Event, 'status' | 'date' | 'endsAt' | 'sessions'>,
  locale: string
): string {
  const copy = demoCopy(locale);
  const kind = eventListKind(event as Event);
  if (kind === 'completed') return copy.eventStatusEnded(event.date);
  if (kind === 'sale_ended') return copy.eventStatusSaleEnded;
  if (kind === 'ongoing') return copy.eventStatusOngoing;
  if (kind === 'cancelled') return copy.status.cancelled;
  return copy.eventStatusUpcoming(event.date);
}

export function displayExhibitionDescription(
  event: Pick<Event, 'description' | 'status' | 'date' | 'endsAt' | 'sessions'>,
  locale: string
): string {
  const description = event.description?.trim() ?? '';
  const kind = eventListKind(event as Event);
  if (kind !== 'completed' || !STALE_NOT_HELD.test(description)) {
    return description;
  }
  const cleaned = description
    .split(/(?<=[。.!？?])/)
    .map(part => part.trim())
    .filter(part => part && !STALE_NOT_HELD.test(part))
    .join('');
  return cleaned || exhibitionStatusSentence(event, locale);
}
