'use client';

import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';

interface SizeOption {
  id: string;
  size: string;
  price: number;
  stock: number;
}

interface CheckoutItemControlsProps {
  item: {
    id: string;
    productId: string;
    size?: string;
    price: number;
    quantity: number;
  };
  onMessage?: (message: string, type?: 'success' | 'error') => void;
}

// Cache product sizes across items/renders so each product is fetched once
const sizesCache = new Map<string, Promise<SizeOption[]>>();

function loadSizes(productId: string): Promise<SizeOption[]> {
  if (!sizesCache.has(productId)) {
    const p = fetch(`/api/products/${productId}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => (data?.product?.sizes ?? []) as SizeOption[])
      .catch(() => {
        sizesCache.delete(productId);
        return [] as SizeOption[];
      });
    sizesCache.set(productId, p);
  }
  return sizesCache.get(productId)!;
}

export default function CheckoutItemControls({ item, onMessage }: CheckoutItemControlsProps) {
  const { updateQuantity } = useCart();
  const [sizes, setSizes] = useState<SizeOption[] | null>(null);

  useEffect(() => {
    let active = true;
    loadSizes(item.productId).then(s => {
      if (active) setSizes(s);
    });
    return () => {
      active = false;
    };
  }, [item.productId]);

  const current = sizes?.find(s => s.size === item.size);
  const maxQty = current ? current.stock : Infinity;

  const handleDecrease = () => {
    if (item.quantity <= 1) return;
    updateQuantity(item.id, -1);
  };

  const handleIncrease = () => {
    if (item.quantity >= maxQty) {
      onMessage?.(`Only ${maxQty} available in size ${item.size}`, 'error');
      return;
    }
    updateQuantity(item.id, 1);
  };

  return (
    <>
    <p className="mt-1 text-sm text-gray-500">Size: {item.size}</p>
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-lg border border-gray-300">
        <button
          type="button"
          onClick={handleDecrease}
          disabled={item.quantity <= 1}
          className="flex h-8 w-8 items-center justify-center text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent rounded-l-lg"
          aria-label="Decrease quantity"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-9 text-center text-sm font-semibold text-gray-900" aria-live="polite">
          {item.quantity}
        </span>
        <button
          type="button"
          onClick={handleIncrease}
          disabled={item.quantity >= maxQty}
          className="flex h-8 w-8 items-center justify-center text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent rounded-r-lg"
          aria-label="Increase quantity"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {current && current.stock > 0 && current.stock <= 5 && (
        <span className="text-xs font-medium text-orange-500">Only {current.stock} left</span>
      )}
    </div>
    </>
  );
}
