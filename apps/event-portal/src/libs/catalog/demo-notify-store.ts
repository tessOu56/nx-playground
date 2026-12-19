const STORAGE_KEY = 'nx-labelled-demo-notify-v1';

export type DemoNotifyKind = 'waitlist' | 'notify';

function storageKey(eventId: string, sessionId: string): string {
  return `${eventId}:${sessionId}`;
}

function readAll(): Record<string, DemoNotifyKind> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DemoNotifyKind>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function readDemoNotify(
  eventId: string,
  sessionId: string
): DemoNotifyKind | null {
  if (!eventId || !sessionId) return null;
  return readAll()[storageKey(eventId, sessionId)] ?? null;
}

export function saveDemoNotify(
  eventId: string,
  sessionId: string,
  kind: DemoNotifyKind
) {
  if (typeof window === 'undefined' || !eventId || !sessionId) return;
  const rows = readAll();
  rows[storageKey(eventId, sessionId)] = kind;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}
