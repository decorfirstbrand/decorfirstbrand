// /lib/fullCod.ts

/**
 * Determines if an order qualifies for full COD (Cash on Delivery)
 * @param cartTotal - Total cart amount before discounts
 * @param couponDiscount - Discount from applied coupon
 * @returns boolean - true if full COD is allowed, false otherwise
 */
export function isFullCodAllowed(
  cartTotal: number,
  couponDiscount: number = 0
): boolean {
  const finalAmount = cartTotal - couponDiscount;
  
  // Example conditions (customize based on your business rules):
  // 1. Maximum order value for full COD
  const MAX_COD_AMOUNT = 5000; // 2000
  
  // 2. Minimum order value (optional)
  const MIN_COD_AMOUNT = 0;
  
  // Return true if order qualifies for full COD
//   return finalAmount <= MAX_COD_AMOUNT && finalAmount >= MIN_COD_AMOUNT;
    return true;
}