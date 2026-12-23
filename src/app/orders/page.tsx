"use client";

import React, { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Layout from '@/components/layout/Layout';
// import Image from 'next/image';
import { Package, ChevronRight, ShoppingBag, Truck, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import Preloader from '@/components/ui/preloader';
import { isFullCodAllowed } from '@/lib/fullCod';
import { normalizeOrderStatus } from '@/lib/orderStatus';
import { buildTrackingLink, getTrackingCompanyName } from '@/lib/tracking';
import TrackingDetailsModal from '@/components/ui/TrackingDetailsModal';

// import { Button } from '@/components/ui/button';

interface Order {
  id: string;
  date: string;
  status:
    | 'Pending'
    | 'Processing'
    | 'Fulfilled'
    | 'Waiting Confirmation from Customer'
    | 'No Confirmation from Customer'
    | 'Cancelled by Customer'
    | 'RTO (Returned to Vendor)'
    | 'Failed'
    | 'Pin Code Not Servicable on COD';
  paymentStatus: 'pending' | 'completed' | 'failed';
  paymentMode: string;
  paymentMethod?: string;
  trackingProvider?: string | null;
  trackingId?: string | null;
  customShippingService?: string | null;
  trackingUrl?: string | null;
  total: number;
  items: {
    id: string;
    name: string;
    image: string;
    quantity: number;
    price: number;
    subtotal: number;
  }[];
}

export default function OrdersPage() {
  const { data: session, status } = useSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [guestMode, setGuestMode] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);

  const getPaymentUIState = (order: Order, isFullCod: boolean) => {
    const status = order.paymentStatus || 'pending';

    const statusStyles: Record<'pending' | 'completed' | 'failed', string> = {
      completed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800',
    };

    const label = order.paymentMethod !== 'cod'
      ? 'Online Payment'
      : isFullCod
      ? 'COD'
      : 'COD + Online';

    return {
      status,
      className: statusStyles[status],
      showCheck: status === 'completed',
      label,
    };
  };



  useEffect(() => {
    if (status === 'loading') {
      // Still loading session status, keep showing loading indicator
      return;
    }

    if (status === 'unauthenticated' && !guestMode) {
      // Don't redirect immediately, show guest option instead
      setIsLoading(false);
      return;
    }

    if (guestMode) {
      // In guest mode, we don't fetch orders until phone number is provided
      setIsLoading(false);
      return;
    }

    // Only fetch orders if user is authenticated
    if (status === 'authenticated') {
      const fetchOrders = async () => {
        try {
          const response = await fetch('/api/user/orders');
          if (!response.ok) {
            throw new Error('Failed to fetch orders');
          }
          const data = await response.json();
          setOrders(
            data.map((order: Order) => ({
              ...order,
              status: normalizeOrderStatus(order.status) as Order['status'],
            }))
          );
        } catch (error) {
          setError('Failed to load orders. Please try again later.');
          console.error('Error:', error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchOrders();
    }
  }, [guestMode, status]);

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate phone number
    if (!phoneNumber || !/^\d{10}$/.test(phoneNumber)) {
      setPhoneError('Please enter a valid 10-digit phone number');
      return;
    }
    
    setPhoneError('');
    setIsLoading(true);
    setHasSearched(true); // Mark that search has been performed
    
    try {
      console.log('Fetching orders for phone:', phoneNumber);
      // Fetch guest orders by phone number
      const response = await fetch(`/api/guest-orders?phone=${phoneNumber}`);
      console.log('Response status:', response.status); 
      console.log('Response ok:', response.ok); 
      if (!response.ok) {
        throw new Error('Failed to fetch guest orders');
      }
      const data = await response.json();
      console.log('Fetched data:', data); // ✅ ADD THIS
      console.log('Number of orders:', data.length); // ✅ ADD THIS
      setOrders(
        data.map((order: Order) => ({
          ...order,
          status: normalizeOrderStatus(order.status) as Order['status'],
        }))
      );
    } catch (error) {
      setError('Failed to load orders. Please try again later.');
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || status === 'loading') {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           
            <Preloader/>
          </div>
        </div>
      </Layout>
    );
  }

  // Show guest access option if not authenticated and not in guest mode
  if (status === 'unauthenticated' && !guestMode) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <Package className="w-16 h-16 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900">Access Your Orders</h3>
              <p className="text-gray-600">Please login to view your orders or check as a guest</p>
              
              <div className="flex flex-col sm:flex-row gap-4 mt-6">
                <Link 
                  href="/login"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Login to Continue
                </Link>
                
                <button
                  onClick={() => setGuestMode(true)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  View Orders
                </button>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Show phone number input for guest mode
  if (guestMode && !hasSearched) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="text-center mb-6">
                <Package className="w-12 h-12 text-gray-400 mx-auto" />
                <h2 className="mt-4 text-xl font-bold text-gray-900">Guest Order Lookup</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Enter your phone number to view your orders
                </p>
              </div>
              
              <form onSubmit={handleGuestSubmit} className="space-y-4">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-900 focus:border-gray-900"
                    placeholder="Enter 10-digit phone number"
                    maxLength={10}
                  />
                  {phoneError && (
                    <p className="mt-1 text-sm text-red-600">{phoneError}</p>
                  )}
                </div>
                
                <div className="flex space-x-3">
                  <button
                    type="submit"
                    className="flex-1 bg-gray-900 text-white py-2 px-4 rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900"
                  >
                    View Orders
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setGuestMode(false);
                      setPhoneNumber('');
                      setPhoneError('');
                      setHasSearched(false);
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <XCircle className="w-16 h-16 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900">Access Restricted</h3>
              <p className="text-gray-600">{error}</p>
              <Link 
                href="/login"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Login to Continue
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (orders.length === 0) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-center h-64">
              <ShoppingBag className="w-16 h-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No orders yet</h3>
              <p className="mt-1 text-sm text-gray-500">Start shopping to create your first order</p>
              <Link href="/shop" className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500">
                Browse Products
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const getStatusInfo = (status: Order['status']) => {
    switch (status) {
      case 'Pending':
        return {
          color: 'bg-amber-100 text-amber-800',
          icon: Clock,
          step: 0
        };
      case 'Processing':
        return {
          color: 'bg-blue-100 text-blue-800',
          icon: Package,
          step: 1
        };
      case 'Waiting Confirmation from Customer':
        return {
          color: 'bg-yellow-100 text-yellow-800',
          icon: Truck,
          step: 2
        };
      case 'Fulfilled':
        return {
          color: 'bg-green-100 text-green-800',
          icon: CheckCircle,
          step: 3
        };
      case 'Pin Code Not Servicable on COD':
      case 'No Confirmation from Customer':
      case 'Cancelled by Customer':
      case 'RTO (Returned to Vendor)':
      case 'Failed':
        return {
          color: 'bg-red-100 text-red-800',
          icon: Package,
          step: 0
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-800',
          icon: Package,
          step: 0
        };
    }
  };

  const OrderStatusStepper = ({ status }: { status: Order['status'] }) => {
    const currentStep = getStatusInfo(status).step;
    const steps = [
      { title: 'Processing', icon: Package },
      { title: 'Waiting Confirmation', icon: Truck },
      { title: 'Fulfilled', icon: CheckCircle }
    ];

    return (
      <div className="flex items-center w-full max-w-3xl mx-auto my-4">
        {steps.map((step, index) => (
          <React.Fragment key={step.title}>
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  index < currentStep
                    ? 'bg-green-500 text-white'
                    : index === currentStep
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                } transition-all duration-300`}
              >
                {React.createElement(step.icon, { className: 'w-5 h-5' })}
              </div>
              <span className="text-xs mt-2 font-medium text-gray-600">{step.title}</span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`flex-1 h-1 mx-2 ${
                  index < currentStep ? 'bg-green-500' : 'bg-gray-200'
                } transition-all duration-300`}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const getOrderTrackingUrl = (order: Order): string | null => {
    if (order.trackingUrl) {
      return order.trackingUrl;
    }

    return buildTrackingLink(order.trackingProvider, order.trackingId);
  };


  return (
    <Layout>
      <TrackingDetailsModal
        isOpen={isTrackingModalOpen}
        onClose={() => setIsTrackingModalOpen(false)}
        trackingCompany={getTrackingCompanyName(
          trackingOrder?.trackingProvider,
          trackingOrder?.customShippingService
        )}
        trackingId={trackingOrder?.trackingId}
      />
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
                <p className="mt-2 text-base text-gray-600">Track and manage your orders</p>
              </div>
              {guestMode ? (
                <button
                  onClick={() => {
                    setGuestMode(false);
                    setOrders([]);
                    setPhoneNumber('');
                    setHasSearched(false);
                  }}
                  className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Exit Guest Mode
                </button>
              ) : (
                <Link href="/shop" className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Continue Shopping
                </Link>
              )}
            </div>
          
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Orders</p>
                    <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-full">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Processing</p>
                    <p className="text-2xl font-bold text-gray-900">{orders.filter(order => order.status === 'Processing' || order.status === 'Pending').length}</p>
                  </div>
                  <div className="p-3 bg-yellow-50 rounded-full">
                    <Truck className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Fulfilled</p>
                    <p className="text-2xl font-bold text-gray-900">{orders.filter(order => order.status === 'Fulfilled').length}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-full">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>
              {/* <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Spent</p>
                    <p className="text-2xl font-bold text-gray-900">₹{orders.reduce((total, order) => total + order.total, 0).toFixed(2)}</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-full">
                    <CreditCard className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div> */}
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200 hover:shadow-lg transition-all duration-300">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    {/* <th scope="col" className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th> */}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => 
                    {const isFullCod = isFullCodAllowed(order.total, 0);
                     const paymentUI = getPaymentUIState(order, isFullCod);
                     const trackingUrl = getOrderTrackingUrl(order);

                     return(
                    <tr key={order.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(order.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col space-y-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusInfo(order.status).color}`}>
                            {React.createElement(getStatusInfo(order.status).icon, { className: 'w-4 h-4 mr-1.5' })}
                            {order.status}
                          </span>
                          <OrderStatusStepper status={order.status} />
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          {order.paymentMethod !== 'cod' && (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${paymentUI.className}`}
                            >
                              {paymentUI.showCheck ? (
                                <CheckCircle className="w-3 h-3 mr-1" />
                              ) : (
                                <Clock className="w-3 h-3 mr-1" />
                              )}
                              {paymentUI.status}
                            </span>
                          )}
                          <span className="text-xs text-gray-500">
                            {paymentUI.label}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ₹{order.total.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2 items-center">
                        {trackingUrl ? (
                          <a
                            href={trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                          >
                            <Package className="w-4 h-4 mr-1.5" />
                            Track Order
                          </a>
                        ) : order.trackingId ? (
                          <button
                            type="button"
                            onClick={() => {
                              setTrackingOrder(order);
                              setIsTrackingModalOpen(true);
                            }}
                            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                          >
                            <Package className="w-4 h-4 mr-1.5" />
                            Track Order
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center px-3 py-2 border border-gray-200 text-sm font-medium rounded-md text-gray-400 bg-gray-100 cursor-not-allowed"
                          >
                            <Package className="w-4 h-4 mr-1.5" />
                            Track Order
                          </button>
                        )}
                        <Link href={`/orders/${order.id}`} className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200">
                          View Details
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Link>
                      </td>
                    </tr>
                     )
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Layout>
          
  );
}