export type TrackingProvider = 'DTDC' | 'DELHIVERY' | 'AMAZON' | 'OTHERS';

export function normalizeTrackingProvider(provider?: string | null): TrackingProvider | null {
  if (!provider) return null;
  const normalized = provider.trim().toUpperCase();
  if (normalized === 'DTDC') return 'DTDC';
  if (normalized === 'DELHIVERY') return 'DELHIVERY';
  if (normalized === 'AMAZON' || normalized === 'AMAZON SHIPPING') return 'AMAZON';
  if (normalized === 'OTHERS' || normalized === 'OTHER') return 'OTHERS';
  return null;
}

export function getTrackingCompanyName(
  provider?: string | null,
  customShippingService?: string | null
): string | null {
  const normalizedProvider = normalizeTrackingProvider(provider);

  if (normalizedProvider === 'DTDC') return 'DTDC';
  if (normalizedProvider === 'DELHIVERY') return 'Delhivery';
  if (normalizedProvider === 'AMAZON') return 'Amazon Shipping';
  if (normalizedProvider === 'OTHERS') return customShippingService?.trim() || 'Others';
  return null;
}

export function buildTrackingLink(
  provider?: string | null,
  trackingId?: string | null
): string | null {
  const normalizedProvider = normalizeTrackingProvider(provider);
  const normalizedTrackingId = trackingId?.trim();

  if (!normalizedProvider || !normalizedTrackingId) {
    return null;
  }

  const encodedTrackingId = encodeURIComponent(normalizedTrackingId);

  if (normalizedProvider === 'DTDC') {
    return `https://txk.dtdc.com/ctbs-tracking/customerInterface.tr?submitName=showCITrackingDetails&cType=Consignment&cnNo=${encodedTrackingId}`;
  }

  if (normalizedProvider === 'AMAZON') {
    return `https://track.amazon.in/tracking/${encodedTrackingId}?trackingId=${encodedTrackingId}`;
  }

  if (normalizedProvider === 'DELHIVERY') {
    return `https://www.delhivery.com/track-v2/package/${encodedTrackingId}`;
  }

  return null;
}
