"use client";

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { BadgePercent, X } from 'lucide-react';

export interface CheckoutCoupon {
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountAmount: number;
  maxDiscount?: number;
  minPurchase: number;
  codEnabled: boolean;
  prepaidEnabled: boolean;
}

interface CouponsModalProps {
  isOpen: boolean;
  onClose: () => void;
  coupons: CheckoutCoupon[];
  cartTotal: number;
  paymentMethod: 'online_full' | 'cod';
  appliedCouponCode?: string | null;
  isValidating: boolean;
  onApply: (code: string) => Promise<boolean>;
  onRemove: () => void;
}

const describeDiscount = (coupon: CheckoutCoupon) => {
  if (coupon.discountType === 'percentage') {
    return coupon.maxDiscount
      ? `${coupon.discountAmount}% off up to ₹${coupon.maxDiscount}`
      : `${coupon.discountAmount}% off`;
  }
  return `₹${coupon.discountAmount} off`;
};

export default function CouponsModal({
  isOpen,
  onClose,
  coupons,
  cartTotal,
  paymentMethod,
  appliedCouponCode,
  isValidating,
  onApply,
  onRemove,
}: CouponsModalProps) {
  const [manualCode, setManualCode] = useState('');

  const handleApply = async (code: string) => {
    const applied = await onApply(code);
    if (applied) {
      setManualCode('');
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Coupons</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Close coupons"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Manual code entry */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualCode.trim()) handleApply(manualCode.trim());
        }}
        className="flex gap-2 mb-5"
      >
        <input
          type="text"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value.toUpperCase())}
          placeholder="Enter coupon code"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900"
          disabled={isValidating}
        />
        <button
          type="submit"
          disabled={isValidating || !manualCode.trim()}
          className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isValidating ? 'Applying...' : 'Apply'}
        </button>
      </form>

      <h4 className="text-sm font-medium text-gray-500 mb-2">Available coupons</h4>
      {coupons.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center">No coupons available right now.</p>
      ) : (
        <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
          {coupons.map((coupon) => {
            const isApplied = appliedCouponCode === coupon.code;
            const incompatible = paymentMethod === 'cod' ? !coupon.codEnabled : !coupon.prepaidEnabled;
            const belowMinPurchase = cartTotal < coupon.minPurchase;
            const unavailable = incompatible || belowMinPurchase;

            return (
              <div
                key={coupon.code}
                className={`flex items-start justify-between gap-3 border rounded-xl p-4 ${
                  isApplied ? 'border-green-500 bg-green-50' : 'border-gray-200'
                } ${unavailable && !isApplied ? 'opacity-70' : ''}`}
              >
                <div className="flex gap-3">
                  <BadgePercent className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900 tracking-wide">{coupon.code}</p>
                    <p className="text-sm text-gray-700">{describeDiscount(coupon)}</p>
                    {coupon.description && (
                      <p className="text-xs text-gray-500 mt-0.5">{coupon.description}</p>
                    )}
                    {incompatible ? (
                      <p className="text-xs text-red-600 mt-1">
                        Only valid for {coupon.codEnabled ? 'Cash on Delivery' : 'Online Payment'}
                      </p>
                    ) : belowMinPurchase ? (
                      <p className="text-xs text-red-600 mt-1">
                        Add items worth ₹{Math.ceil(coupon.minPurchase - cartTotal)} more to use this coupon
                      </p>
                    ) : null}
                  </div>
                </div>
                {isApplied ? (
                  <button
                    type="button"
                    onClick={onRemove}
                    disabled={isValidating}
                    className="text-sm font-semibold text-red-600 hover:text-red-700 whitespace-nowrap"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApply(coupon.code)}
                    disabled={isValidating || unavailable}
                    className="text-sm font-semibold text-green-700 hover:text-green-800 disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Apply
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
