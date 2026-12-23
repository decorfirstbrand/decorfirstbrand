export type OrderTrackingFields = {
  trackingProvider: string | null;
  trackingId: string | null;
  customShippingService: string | null;
  dispatchedAt: string | null;
};

function parseTransactionDetails(transactionDetails: unknown): Record<string, unknown> {
  if (transactionDetails && typeof transactionDetails === 'object' && !Array.isArray(transactionDetails)) {
    return { ...(transactionDetails as Record<string, unknown>) };
  }
  return {};
}

function toIsoString(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
}

export function getOrderTrackingFields(order: {
  trackingProvider?: string | null;
  trackingId?: string | null;
  customShippingService?: string | null;
  dispatchedAt?: Date | string | null;
  transactionDetails?: unknown;
}): OrderTrackingFields {
  const td = parseTransactionDetails(order.transactionDetails);

  return {
    trackingProvider:
      (order.trackingProvider as string | null | undefined) ??
      (td.trackingProvider as string | null | undefined) ??
      null,
    trackingId:
      (order.trackingId as string | null | undefined) ??
      (td.trackingId as string | null | undefined) ??
      null,
    customShippingService:
      (order.customShippingService as string | null | undefined) ??
      (td.customShippingService as string | null | undefined) ??
      null,
    dispatchedAt:
      toIsoString(order.dispatchedAt) ?? toIsoString(td.dispatchedAt) ?? null,
  };
}

export function formatOrderDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
