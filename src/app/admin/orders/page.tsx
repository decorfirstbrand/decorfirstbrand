"use client";

import React, { useState, useEffect } from 'react';
import Toast from '@/components/ui/Toast';
import AdminLayout from '@/components/admin/AdminLayout';
import OrderStatusModal from '@/components/admin/OrderStatusModal';
import ViewOrderModal from '@/components/admin/ViewOrderModal';
import PaymentStatusModal from '@/components/admin/PaymentStatusModal';
import OrderTrackingModal from '@/components/admin/OrderTrackingModal';
import Modal from '@/components/ui/Modal';
import { Eye, FileSpreadsheet, Edit3, Trash2 } from 'lucide-react';
import { ORDER_STATUSES, normalizeOrderStatus } from '@/lib/orderStatus';
import { buildTrackingLink, getTrackingCompanyName, normalizeTrackingProvider } from '@/lib/tracking';
import type { TrackingProvider } from '@/lib/tracking';

type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'Fulfilled'
  | 'Delivered'
  | 'RTO In Transit'
  | 'Waiting Confirmation from Customer'
  | 'No Confirmation from Customer'
  | 'Cancelled by Customer'
  | 'RTO (Returned to Vendor)'
  | 'Failed'
  | 'Pin Code Not Servicable on COD';

const statusStyles: Record<string, { color: string; backgroundColor: string }> = {
  Pending: {
    color: '#D97706',
    backgroundColor: 'rgba(217, 119, 6, 0.14)'
  },
  Processing: {
    color: '#EAB308',
    backgroundColor: 'rgba(234, 179, 8, 0.14)'
  },
  Fulfilled: {
    color: '#22C55E',
    backgroundColor: 'rgba(34, 197, 94, 0.14)'
  },
  Delivered: {
    color: '#16A34A',
    backgroundColor: 'rgba(22, 163, 74, 0.14)'
  },
  'RTO In Transit': {
    color: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.14)'
  },
  'Waiting Confirmation from Customer': {
    color: '#F97316',
    backgroundColor: 'rgba(249, 115, 22, 0.14)'
  },
  'No Confirmation from Customer': {
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.14)'
  },
  'Cancelled by Customer': {
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.14)'
  },
  'RTO (Returned to Vendor)': {
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.14)'
  },
  Failed: {
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.14)'
  },
  'Pin Code Not Servicable on COD': {
    color: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.14)'
  }
};

export default function OrdersPage() {
  const escapeCsvValue = (value: unknown) => {
    const stringValue = value === null || value === undefined ? '' : String(value);
    return `"${stringValue.replace(/"/g, '""')}"`;
  };

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isOrderStatusModalOpen, setIsOrderStatusModalOpen] = useState(false);
  const [isPaymentStatusModalOpen, setIsPaymentStatusModalOpen] = useState(false);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<{
    id: string;
    customerName: string;
    nickname: string;
    email: string;
    phone: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
    };
    items: {
      id: string;
      name: string;
      price: number;
      quantity: number;
      size: string;
      image: string;
    }[];
    total: number;
    orderDate: string;
    status: OrderStatus;
    paymentMethod: string;
    paymentStatus: string;
    trackingProvider?: string | null;
    trackingId?: string | null;
  } | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [checkedOrderIds, setCheckedOrderIds] = useState<Set<string>>(new Set());
  const [ordersToDelete, setOrdersToDelete] = useState<string[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Move the handlePaymentStatusUpdate function here to fix the reference error
  const handlePaymentStatusUpdate = async (orderId: string, newPaymentStatus: string) => {
    try {
      const response = await fetch(`/api/admin/order/${orderId}/payment-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(prevOrders =>
          prevOrders.map(order =>
            order.id === orderId ? { ...order, paymentStatus: newPaymentStatus } : order
          )
        );
        setToastMessage('Payment status updated successfully');
        setToastType('success');
      } else {
        setToastMessage(data.error || 'Failed to update payment status');
        setToastType('error');
      }
      setShowToast(true);
    } catch (error) {
      console.error('Error updating payment status:', error);
      setToastMessage('Failed to update payment status');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleExportOrders = () => {
    const csvHeader = [
      'Order ID',
      'Order Number',
      'Customer Name',
      'Customer Email',
      'Order Date',
      'Total Amount',
      'Order Status',
      'Payment Status',
      'Payment Method',
      'Items',
      'Shipping Address'
    ].map(escapeCsvValue).join(',');

    const hasFiltersApplied = Boolean(
      paymentFilter !== 'all' ||
      statusFilter !== 'all' ||
      searchQuery.trim()
    );

    const exportOrders = hasFiltersApplied ? filteredOrders : orders;

    const csvContent = csvHeader + '\n' +
      exportOrders.map(order => {
        const customerName = order.user?.name || order.guestInfo?.name || 'Guest Customer';
        const customerEmail = order.user?.email || order.guestInfo?.email || order.guestInfo?.phone || 'N/A';
        const itemsList = order.items.map(item => `${item.product?.name || item.name || 'Item'}(${item.quantity || 0})`).join('; ');
        const shippingAddress = order.shippingAddress ? 
          `${order.shippingAddress.street}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}` : 'N/A';
        
        return [
          escapeCsvValue(order.id),
          escapeCsvValue(order.orderNumber || order.transactionDetails?.orderNumber || 'N/A'),
          escapeCsvValue(customerName),
          escapeCsvValue(customerEmail),
          escapeCsvValue(new Date(order.createdAt).toLocaleDateString()),
          escapeCsvValue(order.total.toLocaleString('en-IN')),
          escapeCsvValue(order.status),
          escapeCsvValue(order.paymentStatus),
          escapeCsvValue(order.paymentMethod || order.payment || 'N/A'),
          escapeCsvValue(itemsList),
          escapeCsvValue(shippingAddress)
        ].join(',');
      }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'orders.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDeleteModal = (orderIds: string[]) => {
    setOrdersToDelete(orderIds);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteOrders = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: ordersToDelete }),
      });
      const data = await response.json();

      if (response.ok) {
        const deletedIds = new Set(ordersToDelete);
        setOrders(prevOrders => prevOrders.filter(order => !deletedIds.has(order.id)));
        setCheckedOrderIds(prevIds => new Set(Array.from(prevIds).filter(id => !deletedIds.has(id))));
        setIsDeleteModalOpen(false);
        setToastMessage(
          ordersToDelete.length === 1
            ? 'Order deleted successfully'
            : `${ordersToDelete.length} orders deleted successfully`
        );
        setToastType('success');
      } else {
        setToastMessage(data.error || 'Failed to delete orders');
        setToastType('error');
      }
      setShowToast(true);
    } catch (error) {
      console.error('Error deleting orders:', error);
      setToastMessage('Failed to delete orders');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleOrderChecked = (orderId: string) => {
    setCheckedOrderIds(prevIds => {
      const nextIds = new Set(prevIds);
      if (nextIds.has(orderId)) {
        nextIds.delete(orderId);
      } else {
        nextIds.add(orderId);
      }
      return nextIds;
    });
  };

  const toggleAllVisibleChecked = () => {
    setCheckedOrderIds(prevIds => {
      const nextIds = new Set(prevIds);
      filteredOrders.forEach(order => {
        if (allVisibleChecked) {
          nextIds.delete(order.id);
        } else {
          nextIds.add(order.id);
        }
      });
      return nextIds;
    });
  };

  const handleTrackingUpdate = async (
    orderId: string,
    trackingProvider: TrackingProvider | null,
    trackingId: string | null,
    customShippingService?: string | null
  ): Promise<boolean> => {
    try {
      const response = await fetch(`/api/admin/order/${orderId}/tracking`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ trackingProvider, trackingId, customShippingService }),
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(prevOrders =>
          prevOrders.map(order => {
            if (order.id !== orderId) return order;
            const updatedTransactionDetails = {
              ...(order.transactionDetails || {}),
              trackingProvider: data.trackingProvider,
              trackingId: data.trackingId,
              customShippingService: data.customShippingService ?? null,
            };
            return {
              ...order,
              trackingProvider: data.trackingProvider,
              trackingId: data.trackingId,
              customShippingService: data.customShippingService ?? null,
              transactionDetails: updatedTransactionDetails,
            };
          })
        );
        setToastMessage('Tracking details updated successfully');
        setToastType('success');
        setShowToast(true);
        return true;
      }

      setToastMessage(data.error || 'Failed to update tracking details');
      setToastType('error');
      setShowToast(true);
      return false;
    } catch (error) {
      console.error('Error updating tracking details:', error);
      setToastMessage('Failed to update tracking details');
      setToastType('error');
      setShowToast(true);
      return false;
    }
  };

  // Function to render order status toggle buttons
  const renderOrderStatusToggle = (order: any) => {
    const style = statusStyles[order.status] || {
      color: '#1F2937',
      backgroundColor: 'rgba(243, 244, 246, 1)'
    };

    return (
      <button
        onClick={() => {
          setSelectedOrderId(order.id);
          setIsOrderStatusModalOpen(true);
        }}
        className="px-2 py-1 text-xs rounded-full hover:opacity-85 transition-opacity"
        style={{
          color: style.color,
          backgroundColor: style.backgroundColor
        }}
      >
        {order.status}
      </button>
    );
  };

  // Function to render payment status toggle buttons
  const renderPaymentStatusToggle = (order: any) => {
    return (
      <button
        onClick={() => {
          setSelectedOrderId(order.id);
          setIsPaymentStatusModalOpen(true);
        }}
        className={`px-2 py-1 text-xs rounded-full ${
          order.paymentStatus === 'completed'
            ? 'bg-green-100 text-green-800'
            : order.paymentStatus === 'failed'
            ? 'bg-red-100 text-red-800'
            : order.paymentStatus === 'pending'
            ? 'bg-yellow-100 text-yellow-800'
            : 'bg-blue-100 text-blue-800'
        } hover:opacity-80 transition-opacity`}
      >
        {order.paymentStatus}
      </button>
    );
  };

  const handleViewOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/admin/order/${orderId}`);
      const data = await response.json();

      if (response.ok) {
        const orderDetails = {
          id: data.id,
          customerName: data.user ? data.user.name : (data.guestInfo?.name || 'Guest'),
          nickname: '',
          email: data.user ? data.user.email : (data.guestInfo?.email || 'No email'),
          phone: data.user ? data.user.phoneNumber : (data.guestInfo?.phone || 'No phone'),
          address: data.shippingAddress,
          items: data.items.map((item: any) => ({
            id: item.id,
            name: item.product.name,
            nickname: item.product.nickname,
            price: item.price,
            size: item.size,
            quantity: item.quantity,
            image: item.product.images[0] || '/images/placeholder.jpg'
          })),
          total: data.total,
          orderDate: new Date(data.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          }),
          status: normalizeOrderStatus(data.status) as OrderStatus,
          paymentMethod: data.paymentMethod || data.paymentMode || 'Not specified', // Use paymentMethod first, fallback to paymentMode
          paymentStatus: data.paymentStatus,
          trackingProvider: data.trackingProvider || null,
          trackingId: data.trackingId || null,
          customShippingService: data.customShippingService || null
        };

        setSelectedOrder(orderDetails);
        setIsViewModalOpen(true);
      } else {
        setToastMessage(data.error || 'Failed to fetch order details');
        setToastType('error');
        setShowToast(true);
      }

    } catch (error) {
      console.error('Error in handleViewOrder:', error);
      setToastMessage('Error loading order details');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const response = await fetch(`/api/admin/order/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(prevOrders =>
          prevOrders.map(order => {
            if (order.id !== orderId) return order;
            const updatedTransactionDetails = { ...(order.transactionDetails || {}) };
            return {
              ...order,
              status: newStatus,
              transactionDetails: updatedTransactionDetails,
            };
          })
        );
        setToastMessage('Order status updated successfully');
        setToastType('success');
      } else {
        setToastMessage(data.error || 'Failed to update order status');
        setToastType('error');
      }
      setShowToast(true);
    } catch (error) {
      console.error('Error updating order status:', error);
      setToastMessage('Failed to update order status');
      setToastType('error');
      setShowToast(true);
    }
  };

  const [orders, setOrders] = useState<Array<{
    id: string;
    orderNumber?: string;
    status: OrderStatus;
    items: any[];
    size: string;
    quantity: number;
    shippingAddress: any;
    user: { name: string; email: string; phoneNumber?: string } | null;
    guestInfo?: { name?: string; email?: string; phone?: string } | null;
    createdAt: string;
    total: number;
    payment: string;
    paymentStatus: string;
    paymentMethod?: string; // Add paymentMethod field
    trackingProvider?: string | null;
    trackingId?: string | null;
    customShippingService?: string | null;
    transactionDetails?: Record<string, any> | null;
  }>>([]);

  const selectedOrderForTracking = orders.find(o => o.id === selectedOrderId);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch('/api/admin/orders');
        const data = await response.json();
        if (response.ok) {
          const formattedOrders = data.map((order: any) => ({
            ...order,
            orderNumber: order.transactionDetails?.orderNumber || '',
            status: normalizeOrderStatus(order.status) as OrderStatus,
            trackingProvider: order.trackingProvider ?? null,
            trackingId: order.trackingId ?? null,
            customShippingService: order.customShippingService ?? null
          }));
          setOrders(formattedOrders);
        } else {
          setToastMessage(data.error || 'Failed to fetch orders');
          setToastType('error');
          setShowToast(true);
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
        setToastMessage('Failed to fetch orders');
        setToastType('error');
        setShowToast(true);
      }
    };

    fetchOrders();
  }, []);

  const [paymentFilter, setPaymentFilter] = useState<'all' | 'online' | 'cod'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  const filteredOrders = orders.filter(order => {
    // Payment method filter - anything that is not COD is shown as Online in the table
    const paymentMatch =
      paymentFilter === 'all' ||
      (order.paymentMethod === 'cod' ? 'cod' : 'online') === paymentFilter;

    // Search query filter - handle both user and guest orders
    const customerName = order.user ? order.user.name : (order.guestInfo?.name || '');
    const customerEmail = order.user ? order.user.email : (order.guestInfo?.email || '');
    const customerPhone = order.user ? (order.user.phoneNumber || '') : (order.guestInfo?.phone || '');
    
    const searchMatch = !searchQuery || 
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customerPhone.toLowerCase().includes(searchQuery.toLowerCase());

    // Status filter
    const statusMatch = statusFilter === 'all' || order.status.toLowerCase() === statusFilter.toLowerCase();

    return paymentMatch && searchMatch && statusMatch;
  });

  // Only rows that are currently visible can be bulk deleted, so a ticked order
  // hidden by a filter is never removed by accident.
  const visibleCheckedIds = filteredOrders
    .filter(order => checkedOrderIds.has(order.id))
    .map(order => order.id);
  const allVisibleChecked =
    filteredOrders.length > 0 && visibleCheckedIds.length === filteredOrders.length;

  const orderStatuses = ['all', ...ORDER_STATUSES];

  return (
    <AdminLayout title="Orders Page">
      {selectedOrder && (
        <ViewOrderModal
          isOpen={isViewModalOpen}
          onClose={() => {
            console.log('Closing modal');
            setIsViewModalOpen(false);
            setSelectedOrder(null);
          }}
          order={selectedOrder}
          onPaymentStatusUpdate={handlePaymentStatusUpdate}
        />
      )}

      {/* Add PaymentStatusModal component */}
      <PaymentStatusModal
        isOpen={isPaymentStatusModalOpen}
        onClose={() => {
          setIsPaymentStatusModalOpen(false);
          setSelectedOrderId(null);
        }}
        currentPaymentStatus={orders.find(o => o.id === selectedOrderId)?.paymentStatus || ''}
        onPaymentStatusChange={(newStatus) => {
          handlePaymentStatusUpdate(selectedOrderId!, newStatus);
          setIsPaymentStatusModalOpen(false);
        }}
        orderId={selectedOrderId || ''}
      />

      <OrderStatusModal
        isOpen={isOrderStatusModalOpen}
        onClose={() => {
          setIsOrderStatusModalOpen(false);
          setSelectedOrderId(null);
        }}
        currentStatus={orders.find(o => o.id === selectedOrderId)?.status || ''}
        onStatusChange={(newStatus) => {
          handleStatusUpdate(selectedOrderId!, newStatus as OrderStatus);
          setIsOrderStatusModalOpen(false);
        }}
        orderId={selectedOrderId || ''}
      />

      <OrderTrackingModal
        isOpen={isTrackingModalOpen}
        onClose={() => {
          setIsTrackingModalOpen(false);
          setSelectedOrderId(null);
        }}
        orderId={selectedOrderId || ''}
        currentTrackingProvider={selectedOrderForTracking?.trackingProvider || null}
        currentTrackingId={selectedOrderForTracking?.trackingId || null}
        currentCustomShippingService={selectedOrderForTracking?.customShippingService || null}
        onTrackingUpdate={(trackingProvider, trackingId, customShippingService) =>
          handleTrackingUpdate(selectedOrderId!, trackingProvider, trackingId, customShippingService)
        }
      />

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteModalOpen(false);
        }}
      >
        <h3 className="text-lg font-medium leading-6 text-gray-900 mb-2">
          {ordersToDelete.length === 1 ? 'Delete order?' : `Delete ${ordersToDelete.length} orders?`}
        </h3>
        <p className="text-sm text-gray-600">
          {ordersToDelete.length === 1
            ? 'This order will be permanently deleted from the database. This cannot be undone.'
            : 'These orders will be permanently deleted from the database. This cannot be undone.'}
        </p>
        <div className="flex justify-end space-x-3 mt-6">
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(false)}
            disabled={isDeleting}
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteOrders}
            disabled={isDeleting}
            className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>

      <Toast
        message={toastMessage}
        type={toastType}
        show={showToast}
        onClose={() => setShowToast(false)}
        duration={3000}
      />

      <div className="bg-white rounded-lg shadow-lg">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
            <div className="flex-1 max-w-xl">
              <h2 className="text-2xl font-semibold text-gray-800 mb-1">Manage Orders</h2>
              <p className="text-sm text-gray-500">View and manage customer orders</p>
            </div>
            <button
              onClick={handleExportOrders}
              className="flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors duration-200 shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Export Orders
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex-1 min-w-[240px] max-w-md">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by Order ID, Name, Email, or Phone"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                />
                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="w-[140px]">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
                className="w-full px-2.5 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              >
                {orderStatuses.map(status => (
                  <option key={status} value={status.toLowerCase()}>
                    {status === 'all' ? 'All Statuses' : status}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-[140px]">
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as 'all' | 'online' | 'cod')}
                aria-label="Filter by payment method"
                className="w-full px-2.5 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              >
                <option value="all">All Payments</option>
                <option value="online">Online</option>
                <option value="cod">COD</option>
              </select>
            </div>
            {visibleCheckedIds.length > 0 && (
              <button
                type="button"
                onClick={() => openDeleteModal(visibleCheckedIds)}
                className="flex items-center px-3 py-1.5 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors duration-200"
              >
                <Trash2 className="w-4 h-4 mr-1.5" />
                Delete Selected ({visibleCheckedIds.length})
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th scope="col" className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={allVisibleChecked}
                    onChange={toggleAllVisibleChecked}
                    disabled={filteredOrders.length === 0}
                    aria-label="Select all orders"
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order Number</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tracking</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={checkedOrderIds.has(order.id)}
                      onChange={() => toggleOrderChecked(order.id)}
                      aria-label={`Select order ${order.id}`}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{order.id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{order.orderNumber || '—'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {order.user 
                            ? order.user.name 
                            : order.guestInfo 
                              ? `${order.guestInfo.name} (Guest)` 
                              : 'Unknown Customer'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {order.user 
                            ? order.user.email || order.user.phoneNumber 
                            : order.guestInfo 
                              ? order.guestInfo.phone 
                              : 'No contact info'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {/* Replace the span with toggle button */}
                    {renderOrderStatusToggle(order)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="text-sm text-gray-900">
                        {order.paymentMethod === 'cod' ? 'COD' : 'Online'}
                      </div>
                      {/* Replace the toggle buttons with a single button that opens modal */}
                      {renderPaymentStatusToggle(order)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ₹{order.total.toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {(() => {
                      if (normalizeTrackingProvider(order.trackingProvider) === 'OTHERS') {
                        return (
                          <span className="text-gray-900">
                            {getTrackingCompanyName(order.trackingProvider, order.customShippingService)}
                          </span>
                        );
                      }
                      const trackingUrl = buildTrackingLink(
                        order.trackingProvider,
                        order.trackingId
                      );
                      if (!trackingUrl) {
                        return <span className="text-gray-400">—</span>;
                      }
                      return (
                        <a
                          href={trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-3 py-1 text-xs font-medium text-blue-700 border border-blue-300 bg-blue-50 rounded-md hover:bg-blue-100"
                        >
                          Track Order
                        </a>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleViewOrder(order.id)}
                      className="text-indigo-600 hover:text-indigo-900 mr-3"
                    >
                      <Eye className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedOrderId(order.id);
                        setIsTrackingModalOpen(true);
                      }}
                      className="text-gray-600 hover:text-gray-900 mr-3"
                      title="Update tracking details"
                    >
                      <Edit3 className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => openDeleteModal([order.id])}
                      className="text-red-600 hover:text-red-800"
                      title="Delete order"
                      aria-label={`Delete order ${order.id}`}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </AdminLayout>
  );
}
