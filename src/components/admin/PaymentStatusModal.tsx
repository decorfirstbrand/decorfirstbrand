"use client";

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';

interface PaymentStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPaymentStatus: string;
  onPaymentStatusChange: (newStatus: string) => void;
  orderId: string;
}

export default function PaymentStatusModal({ 
  isOpen, 
  onClose, 
  currentPaymentStatus, 
  onPaymentStatusChange,
  orderId
}: PaymentStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState(currentPaymentStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paymentStatuses = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-500' },
    { value: 'completed', label: 'Completed', color: 'bg-green-500' },
    { value: 'failed', label: 'Failed', color: 'bg-red-500' },
    { value: 'refunded', label: 'Refunded', color: 'bg-blue-500' }
  ];

  const handleSubmit = async () => {
    if (selectedStatus === currentPaymentStatus) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      await onPaymentStatusChange(selectedStatus);
      onClose();
    } catch (error) {
      console.error('Error updating payment status:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      {/* <div className="inline-block w-full max-w-md p-6 my-8 text-left align-middle transition-all transform bg-white shadow-xl rounded-lg"> */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium leading-6 text-gray-900">Update Payment Status</h3>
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

        <div className="mt-4">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Order ID: <span className="font-mono text-sm">{orderId}</span>
            </label>
            
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Payment Status: 
              <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium text-white ${
                currentPaymentStatus === 'completed' ? 'bg-green-500' :
                currentPaymentStatus === 'failed' ? 'bg-red-500' :
                currentPaymentStatus === 'pending' ? 'bg-yellow-500' :
                currentPaymentStatus === 'refunded' ? 'bg-blue-500' :
                'bg-gray-500'
              }`}>
                {currentPaymentStatus.charAt(0).toUpperCase() + currentPaymentStatus.slice(1)}
              </span>
            </label>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              New Payment Status
            </label>
            <div className="space-y-2">
              {paymentStatuses.map((status) => (
                <div key={status.value} className="flex items-center">
                  <input
                    id={`status-${status.value}`}
                    name="payment-status"
                    type="radio"
                    value={status.value}
                    checked={selectedStatus === status.value}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                  />
                  <label
                    htmlFor={`status-${status.value}`}
                    className="ml-3 block text-sm text-gray-700"
                  >
                    <span className={`inline-block w-3 h-3 rounded-full mr-2 ${status.color}`}></span>
                    {status.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              className="inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              onClick={handleSubmit}
              disabled={isSubmitting || selectedStatus === currentPaymentStatus}
            >
              {isSubmitting ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </div>
      {/* </div> */}
    </Modal>
  );
}