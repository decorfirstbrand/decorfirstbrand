"use client";

import React from 'react';
import { X } from 'lucide-react';
import { ORDER_STATUSES, normalizeOrderStatus } from '@/lib/orderStatus';

interface OrderStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStatus: string;
  onStatusChange: (newStatus: string) => void;
  orderId: string;
}

const statusMeta: Record<string, { icon: string; description: string }> = {
  Pending: { icon: '🕒', description: 'Order has been placed and is awaiting processing' },
  Processing: { icon: '🔄', description: 'Order is being processed' },
  Fulfilled: { icon: '✅', description: 'Order has been fulfilled' },
  Delivered: { icon: '📦', description: 'Order has been delivered to the customer' },
  'RTO In Transit': { icon: '🚚', description: 'Return shipment is in transit' },
  'Waiting Confirmation from Customer': { icon: '⏳', description: 'Awaiting customer confirmation' },
  'No Confirmation from Customer': { icon: '⌛', description: 'Customer did not confirm the order' },
  'Cancelled by Customer': { icon: '🙅', description: 'Order was cancelled by customer' },
  'RTO (Returned to Vendor)': { icon: '↩️', description: 'Shipment returned to vendor' },
  Failed: { icon: '❌', description: 'Order processing failed' },
  'Pin Code Not Servicable on COD': { icon: '📍', description: 'COD is not serviceable for this pincode' },
};

const statusColorMap: Record<string, { color: string; backgroundColor: string }> = {
  Pending: { color: '#D97706', backgroundColor: 'rgba(217, 119, 6, 0.14)' },
  Processing: { color: '#EAB308', backgroundColor: 'rgba(234, 179, 8, 0.14)' },
  Fulfilled: { color: '#22C55E', backgroundColor: 'rgba(34, 197, 94, 0.14)' },
  Delivered: { color: '#16A34A', backgroundColor: 'rgba(22, 163, 74, 0.14)' },
  'RTO In Transit': { color: '#8B5CF6', backgroundColor: 'rgba(139, 92, 246, 0.14)' },
  'Waiting Confirmation from Customer': { color: '#F97316', backgroundColor: 'rgba(249, 115, 22, 0.14)' },
  'No Confirmation from Customer': { color: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  'Cancelled by Customer': { color: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  Failed: { color: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  'RTO (Returned to Vendor)': { color: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
  'Pin Code Not Servicable on COD': { color: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.14)' },
};

export default function OrderStatusModal({
  isOpen,
  onClose,
  currentStatus,
  onStatusChange,
  orderId,
}: OrderStatusModalProps) {
  if (!isOpen) return null;
  const normalizedCurrentStatus = normalizeOrderStatus(currentStatus);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-lg w-full max-w-md max-h-[85vh] overflow-hidden">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-gray-200">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-800">Update Order Status</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto max-h-[calc(85vh-80px)]">
          <p className="text-xs sm:text-sm text-gray-600 mb-3">Order ID: {orderId}</p>

          <div className="space-y-2.5">
            {ORDER_STATUSES.map((statusValue) => {
              const meta = statusMeta[statusValue] || { icon: '📦', description: '' };
              const statusStyle = statusColorMap[statusValue] || {
                color: '#1F2937',
                backgroundColor: 'rgba(243, 244, 246, 1)',
              };
              const isCurrentStatus = normalizedCurrentStatus === statusValue;

              return (
                <button
                  key={statusValue}
                  onClick={() => {
                    onStatusChange(statusValue);
                    onClose();
                  }}
                  className="w-full p-3 text-left rounded-lg transition-all duration-200 hover:opacity-90"
                  style={{
                    color: statusStyle.color,
                    backgroundColor: isCurrentStatus ? statusStyle.backgroundColor : 'transparent',
                    boxShadow: isCurrentStatus ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="text-lg mr-2.5" role="img" aria-label={statusValue}>
                        {meta.icon}
                      </span>
                      <div>
                        <div className="font-medium text-sm sm:text-base leading-snug">{statusValue}</div>
                        <div className="text-xs text-gray-500 leading-snug">{meta.description}</div>
                      </div>
                    </div>
                    {isCurrentStatus && (
                      <div
                        className="flex items-center justify-center w-6 h-6 rounded-full"
                        style={{ backgroundColor: statusStyle.backgroundColor }}
                      >
                        <svg
                          className="w-4 h-4"
                          style={{ color: statusStyle.color }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
