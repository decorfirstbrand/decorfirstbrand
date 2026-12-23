"use client";

import React from 'react';
import { BadgePercent, ChevronRight, CreditCard, Receipt, Tag, Truck, Wallet, Banknote } from 'lucide-react';
import { formatCurrency } from '@/utils/currency';

export type CheckoutPaymentMethod = 'online_full' | 'cod';

export function UseCouponsButton({
  appliedCouponCode,
  couponDiscount,
  onClick,
}: {
  appliedCouponCode?: string | null;
  couponDiscount: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full bg-white rounded-2xl shadow-sm px-5 py-4 mb-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
    >
      <span className="flex items-center gap-3">
        <BadgePercent className="w-6 h-6 text-blue-600" />
        <span>
          <span className="block text-lg font-semibold text-gray-900">Use Coupons</span>
          {appliedCouponCode && (
            <span className="block text-sm text-green-700">
              {appliedCouponCode} applied · You save {formatCurrency(couponDiscount)}
            </span>
          )}
        </span>
      </span>
      <ChevronRight className="w-5 h-5 text-gray-500" />
    </button>
  );
}

function BillRow({
  icon,
  label,
  value,
  valueClassName = 'text-gray-900',
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
  value: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="flex items-center gap-2.5 text-gray-700">
        {icon}
        {label}
      </span>
      <span className={`font-medium ${valueClassName}`}>{value}</span>
    </div>
  );
}

export function BillDetails({
  itemsTotal,
  deliveryCharge,
  prepaidDiscount,
  couponDiscount,
  couponCode,
  extraDiscount,
  grandTotal,
}: {
  itemsTotal: number;
  deliveryCharge: number;
  prepaidDiscount: number;
  couponDiscount: number;
  couponCode?: string | null;
  extraDiscount?: { label: string; amount: number } | null;
  grandTotal: number;
}) {
  const iconClass = 'w-5 h-5 text-gray-600';

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Bill Details</h2>
      <div className="text-sm sm:text-base">
        <BillRow icon={<Receipt className={iconClass} />} label="Items Total" value={formatCurrency(itemsTotal)} />
        <BillRow
          icon={<Truck className={iconClass} />}
          label="Delivery Charge"
          value={deliveryCharge > 0 ? formatCurrency(deliveryCharge) : 'Free'}
          valueClassName={deliveryCharge > 0 ? 'text-gray-900' : 'text-green-600'}
        />
        {prepaidDiscount > 0 && (
          <BillRow
            icon={<Wallet className={iconClass} />}
            label="Prepaid Discount"
            value={`-${formatCurrency(prepaidDiscount)}`}
            valueClassName="text-green-600"
          />
        )}
        {couponDiscount > 0 && (
          <BillRow
            icon={<Tag className={iconClass} />}
            label={
              <span>
                Coupon Discount
                {couponCode && <span className="ml-1 text-xs text-gray-500">({couponCode})</span>}
              </span>
            }
            value={`-${formatCurrency(couponDiscount)}`}
            valueClassName="text-green-600"
          />
        )}
        {extraDiscount && extraDiscount.amount > 0 && (
          <BillRow
            icon={<BadgePercent className={iconClass} />}
            label={extraDiscount.label}
            value={`-${formatCurrency(extraDiscount.amount)}`}
            valueClassName="text-green-600"
          />
        )}
      </div>
      <div className="flex items-center justify-between border-t border-gray-200 mt-3 pt-3">
        <span className="text-lg font-semibold text-gray-900">Grand Total</span>
        <span className="text-lg font-bold text-gray-900">{formatCurrency(grandTotal)}</span>
      </div>
    </div>
  );
}

export function PaymentOptions({
  value,
  onChange,
  children,
}: {
  value: CheckoutPaymentMethod;
  onChange: (method: CheckoutPaymentMethod) => void;
  children?: React.ReactNode;
}) {
  const options: { id: CheckoutPaymentMethod; label: string; hint: string; icon: React.ReactNode }[] = [
    {
      id: 'online_full',
      label: 'Online (UPI/Cards/Net Banking)',
      hint: 'Get an extra 5% off on prepaid orders',
      icon: <CreditCard className="w-5 h-5 text-gray-700" />,
    },
    // Cash On Delivery hidden from the UI for now. Uncomment to show it again.
    // {
    //   id: 'cod',
    //   label: 'Cash On Delivery',
    //   hint: 'Pay when your order is delivered',
    //   icon: <Banknote className="w-5 h-5 text-gray-700" />,
    // },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Payment Option</h2>
      <div className="space-y-3">
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <label
              key={option.id}
              htmlFor={`payment-${option.id}`}
              className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${
                selected ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-400'
              }`}
            >
              <input
                type="radio"
                id={`payment-${option.id}`}
                name="paymentMethod"
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
                className="h-4 w-4 text-gray-900 focus:ring-gray-900 border-gray-300"
              />
              {option.icon}
              <span>
                <span className="block text-sm font-semibold text-gray-900">{option.label}</span>
                <span className="block text-xs text-gray-500">{option.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
      {children}
    </div>
  );
}

export function PlaceOrderButton({
  amount,
  onClick,
  disabled,
}: {
  amount: number;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full mt-2 mb-10 flex items-center justify-between rounded-2xl px-5 py-3 text-white bg-green-700 hover:bg-green-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
    >
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xl font-semibold">{formatCurrency(amount)}</span>
        <span className="text-xs font-medium tracking-wider">TOTAL</span>
      </span>
      <span className="flex items-center gap-1 text-xl font-semibold">
        Place Order
        <ChevronRight className="w-5 h-5" />
      </span>
    </button>
  );
}
