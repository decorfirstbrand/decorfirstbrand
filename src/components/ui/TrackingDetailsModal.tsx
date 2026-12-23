"use client";

import React from 'react';
import Modal from '@/components/ui/Modal';

interface TrackingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackingCompany?: string | null;
  trackingId?: string | null;
}

export default function TrackingDetailsModal({
  isOpen,
  onClose,
  trackingCompany,
  trackingId,
}: TrackingDetailsModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">Tracking Details</h3>

      <dl className="space-y-3">
        <div>
          <dt className="text-sm text-gray-500">Shipping Via</dt>
          <dd className="text-sm font-medium text-gray-900 break-words">{trackingCompany || '—'}</dd>
        </div>
        <div>
          <dt className="text-sm text-gray-500">Tracking ID</dt>
          <dd className="text-sm font-medium text-gray-900 break-all">{trackingId || '—'}</dd>
        </div>
      </dl>

      <div className="flex justify-end mt-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}
