/** Read a ticket id from a raw scan, a pasted verify URL, or a typed number. */
export function ticketIdFromScan(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/tickets\/verify\/([^/]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  } catch {
    // The scan is a plain ticket id, not a URL.
  }
  const pathMatch = value.match(/\/tickets\/verify\/([^/?#]+)/);
  if (pathMatch?.[1]) return decodeURIComponent(pathMatch[1]);
  return value;
}
