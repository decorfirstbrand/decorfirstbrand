'use client';

type UserType = 'user' | 'guest';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
let currentUserType: UserType = 'guest';

function isBrowser() {
  return typeof window !== 'undefined';
}

function gtagExists() {
  return isBrowser() && typeof (window as any).gtag === 'function' && !!GA_ID;
}

export function setUserType(userType: UserType) {
  currentUserType = userType;
  if (!gtagExists()) return;
  (window as any).gtag('set', 'user_properties', { user_type: userType });
}

function withUserType<T extends Record<string, any>>(params: T): T & { user_type: UserType } {
  return { ...params, user_type: currentUserType };
}

export function pageview(params?: { title?: string; location?: string; referrer?: string }) {
  if (!gtagExists()) return;
  const payload = withUserType({
    page_title: params?.title ?? (isBrowser() ? document.title : ''),
    page_location: params?.location ?? (isBrowser() ? window.location.href : ''),
    page_referrer: params?.referrer ?? (isBrowser() ? document.referrer : ''),
  });
  (window as any).gtag('event', 'page_view', payload);
}

type GAItem = {
  item_id: string;
  item_name?: string;
  item_category?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
};

function normalizeItem(item: Partial<GAItem> & { productId?: string; name?: string; category?: string; size?: string; price?: number; quantity?: number }): GAItem {
  return {
    item_id: item.item_id || item.productId || '',
    item_name: item.item_name || item.name,
    item_category: item.item_category || item.category,
    item_variant: item.item_variant || item.size,
    price: item.price,
    quantity: item.quantity ?? 1,
  };
}

export function viewItem(params: { items: GAItem[]; value?: number; currency?: string }) {
  if (!gtagExists()) return;
  const payload = withUserType({
    currency: params.currency || 'INR',
    value: params.value ?? params.items.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0),
    items: params.items,
  });
  (window as any).gtag('event', 'view_item', payload);
}

export function addToCart(params: { items: GAItem[]; value?: number; currency?: string }) {
  if (!gtagExists()) return;
  const payload = withUserType({
    currency: params.currency || 'INR',
    value: params.value ?? params.items.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0),
    items: params.items,
  });
  (window as any).gtag('event', 'add_to_cart', payload);
}

export function beginCheckout(params: { items: GAItem[]; value?: number; currency?: string; coupon?: string | null }) {
  if (!gtagExists()) return;
  const payload = withUserType({
    currency: params.currency || 'INR',
    value: params.value ?? params.items.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0),
    items: params.items,
    coupon: params.coupon || undefined,
  });
  (window as any).gtag('event', 'begin_checkout', payload);
}

export function purchase(params: { transaction_id: string; items: GAItem[]; value: number; currency?: string; coupon?: string | null; shipping?: number; tax?: number }) {
  if (!gtagExists()) return;
  const payload = withUserType({
    transaction_id: params.transaction_id,
    currency: params.currency || 'INR',
    value: params.value,
    items: params.items,
    coupon: params.coupon || undefined,
    shipping: params.shipping ?? 0,
    tax: params.tax ?? 0,
  });
  (window as any).gtag('event', 'purchase', payload);
}

// Convenience exports to build items from local shapes
export const buildItem = (input: { productId: string; name?: string; category?: string; size?: string; price?: number; quantity?: number }): GAItem =>
  normalizeItem({ productId: input.productId, name: input.name, category: input.category, size: input.size, price: input.price, quantity: input.quantity });