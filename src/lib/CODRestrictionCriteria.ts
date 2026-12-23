/**
 * COD Restriction Criteria
 *
 * Add new criteria here to automatically disable COD and highlight the
 * offending cart item in red on the checkout pages.
 *
 * Each criterion is a plain object with:
 *   - check(item): returns true when the item VIOLATES this criterion
 *   - reason: the message shown under the item when the criterion fires
 */

export interface CartItemForCod {
  size?: string;
  [key: string]: any;
}

interface CodCriterion {
  check: (item: CartItemForCod) => boolean;
  reason: string;
}

const COD_CRITERIA: CodCriterion[] = [
  {
    check: (item) => !!item.size?.includes('Single'),
    reason: 'Single size not eligible for COD',
  },
  // ── Add more criteria below ──────────────────────────────────────────────
  // Example:
  // {
  //   check: (item) => item.price > 5000,
  //   reason: 'Items above ₹5000 are not eligible for COD',
  // },
];

/** Returns the first matching restriction for an item, or null if none. */
export function getItemCodRestriction(
  item: CartItemForCod
): { restricted: true; reason: string } | { restricted: false } {
  for (const criterion of COD_CRITERIA) {
    if (criterion.check(item)) {
      return { restricted: true, reason: criterion.reason };
    }
  }
  return { restricted: false };
}

/** True when at least one cart item hits any COD restriction criterion. */
export function hasAnyCodRestrictedItems(cartItems: CartItemForCod[]): boolean {
  return cartItems.some((item) => getItemCodRestriction(item).restricted);
}
