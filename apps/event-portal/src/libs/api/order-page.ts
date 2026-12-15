import type { Metadata } from 'next';

export async function prefetchOrderPage(
  _queryClient: unknown,
  _orderId: string
): Promise<void> {
  return undefined;
}

export async function generateOrderMetadata({
  params,
}: {
  params: Promise<{ orderId: string; locale?: string }>;
}): Promise<Metadata> {
  const { orderId } = await params;
  return {
    title: `訂單 ${orderId} | Metalcraft Events`,
    robots: { index: false, follow: false },
  };
}