export const ORDER_STATUSES = [
  'Pending',
  'Processing',
  'Fulfilled',
  'Delivered',
  'RTO In Transit',
  'Waiting Confirmation from Customer',
  'No Confirmation from Customer',
  'Cancelled by Customer',
  'RTO (Returned to Vendor)',
  'Failed',
  'Pin Code Not Servicable on COD',
] as const;

export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export function normalizeOrderStatus(status?: string | null): string {
  if (!status) return 'Processing';
  if (status.toLowerCase() === 'pending') return 'Pending';
  return status;
}
