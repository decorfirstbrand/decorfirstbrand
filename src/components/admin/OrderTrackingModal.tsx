"use client";

import React, { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import type { TrackingProvider } from '@/lib/tracking';

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  currentTrackingProvider?: string | null;
  currentTrackingId?: string | null;
  currentCustomShippingService?: string | null;
  onTrackingUpdate: (
    trackingProvider: TrackingProvider | null,
    trackingId: string | null,
    customShippingService?: string | null
  ) => Promise<boolean>;
}

export default function OrderTrackingModal({
  isOpen,
  onClose,
  orderId,
  currentTrackingProvider,
  currentTrackingId,
  currentCustomShippingService,
  onTrackingUpdate,
}: OrderTrackingModalProps) {
  const [trackingProvider, setTrackingProvider] = useState<TrackingProvider | ''>('');
  const [trackingId, setTrackingId] = useState('');
  const [customShippingService, setCustomShippingService] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const provider = currentTrackingProvider?.toUpperCase() || '';
    if (
      provider === 'DTDC' ||
      provider === 'DELHIVERY' ||
      provider === 'AMAZON' ||
      provider === 'OTHERS'
    ) {
      setTrackingProvider(provider as TrackingProvider);
    } else {
      setTrackingProvider('');
    }
    setTrackingId(currentTrackingId || '');
    setCustomShippingService(currentCustomShippingService || '');
  }, [currentTrackingProvider, currentTrackingId, currentCustomShippingService, isOpen]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const trimmedTrackingId = trackingId.trim();
      const trimmedCustomService = customShippingService.trim();
      const success = await onTrackingUpdate(
        trimmedTrackingId ? (trackingProvider || null) : null,
        trimmedTrackingId || null,
        trackingProvider === 'OTHERS' ? trimmedCustomService || null : null
      );
      if (success) {
        onClose();
      }
    } catch (error) {
      console.error('Error updating tracking details:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const requiresCustomService = trackingProvider === 'OTHERS';
  const saveDisabled =
    isSubmitting ||
    (trackingId.trim().length > 0 && !trackingProvider) ||
    (requiresCustomService && trackingId.trim().length > 0 && !customShippingService.trim());

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium leading-6 text-gray-900">Update Tracking Details</h3>
        <button
          type="button"
          className="text-gray-400 hover:text-gray-500"
          onClick={onClose}
        >
          <span className="sr-only">Close</span>
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Order ID: <span className="font-mono">{orderId}</span>
        </p>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Service</label>
          <select
            value={trackingProvider}
            onChange={(e) => setTrackingProvider(e.target.value as TrackingProvider | '')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select shipping service</option>
            <option value="DTDC">DTDC</option>
            <option value="DELHIVERY">Delhivery</option>
            <option value="AMAZON">Amazon Shipping</option>
            <option value="OTHERS">Others</option>
          </select>
        </div>

        {requiresCustomService && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Service Name</label>
            <input
              type="text"
              value={customShippingService}
              onChange={(e) => setCustomShippingService(e.target.value)}
              placeholder="Enter shipping service name"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tracking ID</label>
          <input
            type="text"
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            placeholder="Enter tracking ID"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50"
            onClick={handleSubmit}
            disabled={saveDisabled}
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
