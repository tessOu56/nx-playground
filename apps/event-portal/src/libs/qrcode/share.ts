export async function shareQRCodeToVendor(
  url: string,
  _kind: string,
  _options?: Record<string, unknown>
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    await navigator.share({ url, title: document.title });
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
  }
}

export function shareOrderQrPayload(orderId: string): string {
  return orderId;
}