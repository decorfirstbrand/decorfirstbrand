'use client';

export type AnalyticsEventType =
  | 'page_view'
  | 'category_view'
  | 'subcategory_view'
  | 'product_view'
  | 'add_to_cart'
  | 'purchase';

export async function trackEvent(
  type: AnalyticsEventType,
  payload: Record<string, any> = {}
) {
  try {
    const websiteDataRaw = typeof window !== 'undefined' ? localStorage.getItem('websiteData') : null;
    let visitorId: string | null = null;
    if (websiteDataRaw) {
      try {
        const websiteData = JSON.parse(websiteDataRaw);
        visitorId = websiteData?.visitorId || null;
      } catch {}
    }
    if (!visitorId && typeof window !== 'undefined') {
      visitorId = localStorage.getItem('visitId');
    }

    const body = {
      type,
      visitorId,
      page: typeof window !== 'undefined' ? window.location.pathname : undefined,
      ...payload,
    };

    // Fire and forget; we don't block UI
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch (e) {
    // swallow errors to avoid impacting UX
  }
}