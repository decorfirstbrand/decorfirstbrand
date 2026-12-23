type PixelItem = { productId: string; quantity: number; price?: number };

const productParams = (items: PixelItem[]) => ({
  content_type: 'product',
  content_ids: items.map((item) => item.productId),
  contents: items.map((item) => ({ id: item.productId, quantity: item.quantity, item_price: item.price })),
  num_items: items.reduce((sum, item) => sum + (item.quantity || 0), 0),
});

/**
 * Sends Meta Pixel's standard InitiateCheckout event with the cart value in INR.
 * Checkout pages call it once per visit, once the cart has items.
 */
export function trackMetaInitiateCheckout({ value, items }: { value: number; items: PixelItem[] }) {
  const fbq = typeof window !== 'undefined' ? (window as any).fbq : undefined;
  if (!fbq || !Number.isFinite(value) || items.length === 0) return;

  try {
    fbq('track', 'InitiateCheckout', {
      value: Math.round(value * 100) / 100,
      currency: 'INR',
      ...productParams(items),
    });
  } catch {}
}

/**
 * Sends Meta Pixel's standard Purchase event with the order value in INR.
 *
 * Called from checkout at the moment an order succeeds (COD placed, or online
 * payment verified), where the real final total is known. The order id is sent
 * as the eventID so Meta counts a purchase only once, even if it is reported twice.
 */
export function trackMetaPurchase({
  orderId,
  value,
  items,
}: {
  orderId: string;
  value: number;
  items: PixelItem[];
}) {
  const fbq = typeof window !== 'undefined' ? (window as any).fbq : undefined;
  if (!fbq || !Number.isFinite(value)) return;

  try {
    fbq(
      'track',
      'Purchase',
      {
        value: Math.round(value * 100) / 100,
        currency: 'INR',
        ...productParams(items),
      },
      { eventID: `purchase_${orderId}` }
    );
  } catch {}
}
