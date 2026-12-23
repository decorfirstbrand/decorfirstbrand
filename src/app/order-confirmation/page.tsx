'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';
import { Suspense } from 'react';

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      setTimeout(() => {
        setOrderDetails({
          id: orderId,
          status: 'confirmed',
          estimatedDelivery: '3-5 business days'
        });
        setLoading(false);
      }, 1000);
    } else {
      setLoading(false);
    }
  }, [orderId]);

  // Meta Purchase is tracked by Meta's Event Setup Tool (URL contains /order-confirmation), not from code.

 
  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 pt-12 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading order details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 pt-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100">
              <svg className="h-10 w-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            <h1 className="mt-6 text-3xl font-extrabold text-gray-900">Order Confirmed!</h1>
            
            {orderId ? (
              <p className="mt-4 text-lg text-gray-600">
                Thank you for your order. Your order <span className="font-semibold">#{orderId}</span> has been confirmed.
              </p>
            ) : (
              <p className="mt-4 text-lg text-gray-600">
                Thank you for your order. Your order has been confirmed.
              </p>
            )}
            
            <div className="mt-8 bg-gray-50 rounded-lg p-6 text-left">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Details</h2>
              
              {orderId && (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order Number:</span>
                    <span className="font-medium">#{orderId}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className="font-medium text-green-600">Confirmed</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Estimated Delivery:</span>
                    <span className="font-medium">3-5 business days</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/shop"
                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900"
              >
                Continue Shopping
              </Link>
              
              {orderId && (
                <>
                  <Link
                    href={`/orders/${orderId}`}
                    className="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900"
                  >
                    View Order Details
                  </Link>
                  
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={
      <Layout>
        <div className="min-h-screen bg-gray-50 pt-12 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading order details...</p>
          </div>
        </div>
      </Layout>
    }>
      <OrderConfirmationContent />
    </Suspense>
  );
}
