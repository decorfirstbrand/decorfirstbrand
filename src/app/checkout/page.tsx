'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Layout from '@/components/layout/Layout';
import { useRouter } from 'next/navigation';
import { initializeRazorpay } from '@/utils/razorpay';
import { useCart } from '@/context/CartContext';
import Image from 'next/image';
import { formatCurrency } from '@/utils/currency';
import Toast from '@/components/ui/Toast';
import PaymentSuccessModal from '@/components/ui/PaymentSuccessModal';
import { trackMetaInitiateCheckout, trackMetaPurchase } from '@/lib/metaPixel';
import PaymentLoadingModal from '@/components/ui/PaymentLoadingModal';
import CouponsModal from '@/components/checkout/CouponsModal';
import CheckoutItemControls from '@/components/checkout/CheckoutItemControls';
import { BillDetails, PaymentOptions, PlaceOrderButton, UseCouponsButton } from '@/components/checkout/CheckoutSections';
import * as gtag from '@/lib/gtag';
import { isFullCodAllowed } from '@/lib/fullCod';
import { getItemCodRestriction, hasAnyCodRestrictedItems } from '@/lib/CODRestrictionCriteria';


interface Address {
  id: string;
  label: string;
  phone: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

interface OrderDetails {
  orderId: string;
  total: number;
  items: any[];
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, cartTotal, clearCart, removeFromCart } = useCart();
  const { data: session, status } = useSession();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [newAddress, setNewAddress] = useState<Address>({
    id: '',
    label: '',
    phone: '',
    street: '',
    apartment: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false
  });
  const [formErrors, setFormErrors] = useState<Partial<Address>>({});
  const [pincodeError, setPincodeError] = useState('');
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [showCouponsModal, setShowCouponsModal] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: 'percentage' | 'fixed';
    discountAmount: number;
    maxDiscount?: number;
    codEnabled?: boolean;
    prepaidEnabled?: boolean;
  } | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<Array<{
    code: string;
    description?: string;
    discountType: 'percentage' | 'fixed';
    discountAmount: number;
    maxDiscount?: number;
    minPurchase: number;
    codEnabled: boolean;
    prepaidEnabled: boolean;
  }>>([]);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'online_full' | 'cod'>('online_full');
  const [resolvedCodEligibleMap, setResolvedCodEligibleMap] = useState<Record<string, boolean>>({});
  const isItemCodEligible = (item: any) => {
    const resolved = resolvedCodEligibleMap[item.productId];
    return typeof resolved === 'boolean' ? resolved : true;
  };
  const ineligibleCodItems = cartItems.filter((item: any) => !isItemCodEligible(item));
  const hasIneligibleCodItems = ineligibleCodItems.length > 0;
  const hasCodCriteriaRestrictedItems = hasAnyCodRestrictedItems(cartItems);
  const isCodDisabled = hasIneligibleCodItems || hasCodCriteriaRestrictedItems;

  // All hooks must be called before any conditional returns
  // Redirect to guest checkout if user is not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/guest-checkout');
    }
  }, [status, router]);

  useEffect(() => {
    // Only fetch addresses if user is authenticated
    if (status === 'authenticated') {
      fetchAddresses();
    }
  }, [status]);

  useEffect(() => {
    const resolveCodEligibility = async () => {
      const missingCodItems = cartItems.filter(
        (item: any) => typeof resolvedCodEligibleMap[item.productId] !== 'boolean'
      );

      if (missingCodItems.length === 0) return;

      try {
        const entries = await Promise.all(
          missingCodItems.map(async (item: any) => {
            const response = await fetch(`/api/products/${item.productId}`);
            if (!response.ok) return [item.productId, true] as const;
            const data = await response.json();
            return [item.productId, data?.product?.codEligible !== false] as const;
          })
        );

        setResolvedCodEligibleMap(prev => {
          const next = { ...prev };
          entries.forEach(([productId, codEligible]) => {
            next[productId] = codEligible;
          });
          return next;
        });
      } catch (error) {
        console.error('Failed to resolve COD eligibility:', error);
      }
    };

    resolveCodEligibility();
  }, [cartItems, resolvedCodEligibleMap]);

  // GA4 begin_checkout on page load when authenticated and items present
  useEffect(() => {
    if (status === 'authenticated' && cartItems.length > 0) {
      try {
        const items = cartItems.map(item => gtag.buildItem({
          productId: item.productId,
          name: item.name,
          size: item.size,
          price: item.price,
          quantity: item.quantity,
        }));
        gtag.beginCheckout({
          items,
          value: Math.max(0, cartTotal - couponDiscount),
          coupon: appliedCoupon?.code || null,
        });
      } catch {}
    }
  }, [status, cartItems, cartTotal, couponDiscount, appliedCoupon]);

  useEffect(() => {
    fetchAvailableCoupons();
  }, []);

  // Meta Pixel InitiateCheckout: once per visit, as soon as the cart has items.
  const sentInitiateCheckout = useRef(false);
  useEffect(() => {
    if (sentInitiateCheckout.current || status !== 'authenticated' || cartItems.length === 0) return;
    sentInitiateCheckout.current = true;
    trackMetaInitiateCheckout({ value: cartTotal, items: cartItems });
  }, [status, cartItems, cartTotal]);

  // Re-validate the applied coupon whenever the payment method changes,
  // since a coupon may be restricted to COD-only or Prepaid-only.
  useEffect(() => {
    if (appliedCoupon) {
      validateCoupon(appliedCoupon.code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod]);

  const showToastMessage = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  };

  const fetchAddresses = async () => {
    try {
      const response = await fetch('/api/address');
      if (!response.ok) throw new Error('Failed to fetch addresses');
      const data = await response.json();
      setAddresses(data);
      
      // Set the default address as selected
      const defaultAddress = data.find((addr: Address) => addr.isDefault);
      if (defaultAddress) setSelectedAddressId(defaultAddress.id);
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const fetchAvailableCoupons = async () => {
    try {
      const response = await fetch('/api/coupons/active');
      if (!response.ok) return;
      const data = await response.json();
      setAvailableCoupons(data.coupons || []);
    } catch (error) {
      console.error('Error fetching available coupons:', error);
    }
  };

  // Re-check an applied coupon whenever the order total changes
  // (quantity or size edited on this page), so the discount stays correct.
  const lastCouponTotal = useRef(cartTotal);
  useEffect(() => {
    if (lastCouponTotal.current === cartTotal) return;
    lastCouponTotal.current = cartTotal;
    if (!appliedCoupon || !couponCode || cartTotal <= 0) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: couponCode, cartTotal, paymentMethod }),
        });
        const data = await response.json();
        if (cancelled) return;
        if (response.ok) {
          setCouponDiscount(data.discount);
          setAppliedCoupon(data.couponDetails);
        } else {
          setCouponDiscount(0);
          setAppliedCoupon(null);
          showToastMessage(data.error || 'Coupon no longer applies to this order', 'error');
        }
      } catch (error) {
        console.error('Error re-validating coupon:', error);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartTotal]);

  const validateCoupon = async (codeOverride?: string): Promise<boolean> => {
    const codeToValidate = codeOverride || couponCode;
    if (!codeToValidate) {
      showToastMessage('Please enter a coupon code', 'error');
      return false;
    }

    setIsValidatingCoupon(true);
    try {
      const response = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: codeToValidate,
          cartTotal: cartTotal,
          paymentMethod: paymentMethod
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setCouponCode(codeToValidate);
        setCouponDiscount(data.discount);
        setAppliedCoupon(data.couponDetails);
        showToastMessage('Coupon applied successfully', 'success');
        return true;
      }
      setCouponDiscount(0);
      setAppliedCoupon(null);
      showToastMessage(data.error || 'Invalid coupon code', 'error');
      return false;
    } catch (error) {
      console.error('Error validating coupon:', error);
      showToastMessage('Failed to validate coupon', 'error');
      setCouponDiscount(0);
      setAppliedCoupon(null);
      return false;
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponDiscount(0);
    setAppliedCoupon(null);
    showToastMessage('Coupon removed', 'success');
  };

  // Handle loading state
  if (status === 'loading') {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-50 pt-12 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading checkout...</p>
          </div>
        </div>
      </Layout>
    );
  }

  // If user is not authenticated, redirect to guest checkout
  if (status === 'unauthenticated') {
    return null; // This will be handled by the useEffect redirect
  }

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const endpoint = editingAddressId ? `/api/address/${editingAddressId}` : '/api/user/address';
      const method = editingAddressId ? 'PUT' : 'POST';
      
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          label: newAddress.label || 'Home',
          fullName: newAddress.label,
          phone: newAddress.phone,
          street: newAddress.street,
          apartment: newAddress.apartment,
          city: newAddress.city,
          state: newAddress.state,
          pincode: newAddress.pincode,
          isDefault: newAddress.isDefault
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save address');
      }
      
      const savedAddress = await response.json();
      
      if (editingAddressId) {
        setAddresses(addresses.map(addr =>
          addr.id === editingAddressId ? savedAddress : addr
        ));
        setEditingAddressId(null);
      } else {
        setAddresses([...addresses, savedAddress]);
      }

      setShowAddForm(false);
      setNewAddress({
        id: '',
        label: '',
        phone: '',
        street: '',
        apartment: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false
      });
    } catch (error: any) {
      console.error('Error saving address:', error);
      showToastMessage(error.message || 'Failed to save address. Please try again.', 'error');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const response = await fetch(`/api/address/${addressId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete address');

      setAddresses(addresses.filter(addr => addr.id !== addressId));
      if (selectedAddressId === addressId) {
        setSelectedAddressId('');
      }
    } catch (error) {
      console.error('Error deleting address:', error);
      showToastMessage('Failed to delete address. Please try again.', 'error');
    }
  };

  const handleMakeDefault = async (addressId: string) => {
    try {
      const response = await fetch(`/api/address/${addressId}/default`, {
        method: 'PUT',
      });

      if (!response.ok) throw new Error('Failed to update default address');

      setAddresses(addresses.map(addr => ({
        ...addr,
        isDefault: addr.id === addressId
      })));
    } catch (error) {
      console.error('Error updating default address:', error);
      alert('Failed to update default address. Please try again.');
    }
  };

  const handleEditAddress = (address: Address) => {
    setNewAddress(address);
    setEditingAddressId(address.id);
    setShowAddForm(true);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToastMessage('Please select a delivery address', 'error');
      return;
    }

    if (cartTotal <= 0) {
      showToastMessage('Your cart is empty', 'error');
      return;
    }

    if (paymentMethod === 'cod' && isCodDisabled) {
      showToastMessage('Some items in your cart are not eligible for Cash on Delivery (COD).', 'error');
      return;
    }

    setShowLoadingModal(true);
    setLoadingMessage('Creating your order...');

    try {
      const response = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: cartItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            size: item.size
          })),
          shippingAddress: addresses.find(addr => addr.id === selectedAddressId),
          couponDiscount: couponDiscount || 0,
          couponCode: appliedCoupon?.code || null,
          onlinePaymentDiscount: onlinePaymentDiscount || 0,
          codCharges: codCharges || 0,
          paymentMethod: paymentMethod
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create order');
      }

      const orderData = await response.json();
      const isFullCod = isFullCodAllowed(cartTotal, couponDiscount);


      if (isFullCod && orderData.isCOD) {
      // Skip Razorpay for COD orders
      setLoadingMessage('Processing your COD order...');
      
      // Clear cart
      await clearCart();
      
      // Show success modal
      setShowSuccessModal(true);
      setOrderDetails({
        orderId: orderData.dbOrderId,
        total: orderData.total || (cartTotal - couponDiscount),
        items: cartItems
      });

      // GA4 purchase event
      try {
        const items = cartItems.map((item) => ({
          item_id: item.productId,
          price: item.price,
          quantity: item.quantity,
        }));
        gtag.purchase({
          transaction_id: orderData.dbOrderId,
          items,
          value: cartTotal - couponDiscount,
        });
      } catch {}

      // Meta Pixel purchase event (COD order placed)
      trackMetaPurchase({
        orderId: orderData.dbOrderId,
        value: orderData.total ?? (cartTotal - couponDiscount),
        items: cartItems,
      });

      // Close loading modal
      setShowLoadingModal(false);

      // Redirect to order confirmation
      setTimeout(() => {
        router.push(`/order-confirmation?orderId=${orderData.dbOrderId}`);
      }, 3000);
      
      return; // Exit early for COD
    }
      
      setLoadingMessage('Initializing payment...');
      
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        image: '/images/brand-logo.png',
        name: 'DecorFirst',
        theme: {
          color: '#3B82F6'
        },
        description: 'Payment for your order',
        order_id: orderData.orderId,
        modal: {
          ondismiss: function() {
            setShowLoadingModal(false);
            router.push('/checkout');
          }
        },
        handler: async function (response: any) {
          setShowLoadingModal(true);
          setLoadingMessage('Verifying payment...');
          try {
            const verifyResponse = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                dbOrderId: orderData.dbOrderId
              }),
            });

            const verificationData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              const errorMessage = verificationData.error || verificationData.message || 'Payment verification failed';
              if (errorMessage.includes('User email not found')) {
                throw new Error('Please ensure you are logged in with a valid email address');
              }
              throw new Error(errorMessage);
            }

            if (!verificationData.order?.updatedOrder) {
              throw new Error('Invalid response from payment verification');
            }
            
            // Clear cart and redirect immediately to order confirmation page
            await clearCart();
            
            // Show success modal with order details
            setShowSuccessModal(true);
            setOrderDetails({
              orderId: verificationData.order.updatedOrder.id,
              total: verificationData.order.updatedOrder.total,
              items: verificationData.order.updatedOrder.items
            });

            // GA4 purchase event
            try {
              const items = (verificationData.order.updatedOrder.items || []).map((it: any) => ({
                item_id: it.productId,
                price: it.price,
                quantity: it.quantity,
              }));
              gtag.purchase({
                transaction_id: verificationData.order.updatedOrder.id,
                items,
                value: verificationData.order.updatedOrder.total,
              });
            } catch {}

            // Meta Pixel purchase event (online payment verified)
            trackMetaPurchase({
              orderId: verificationData.order.updatedOrder.id,
              value: verificationData.order.updatedOrder.total,
              items: verificationData.order.updatedOrder.items || [],
            });

            // Redirect to orders page after a delay
            setTimeout(() => {
              router.push(`/order-confirmation?orderId=${verificationData.order.updatedOrder.id}`);
            }, 3000);
          } catch (error: any) {
            console.error('Payment verification error:', error);
            showToastMessage(error.message || 'Payment verification failed', 'error');
            setShowLoadingModal(false);
          }
        },
        prefill: {
          name: session?.user?.name || selectedAddress?.label || '',
          email: session?.user?.email || ''
        },
      };

      const razorpay = await initializeRazorpay(options);
      razorpay.open();
      setShowLoadingModal(false);
    } catch (error: any) {
      console.error('Order creation error:', error);
      showToastMessage(error.message || 'Failed to place order. Please try again.', 'error');
      setShowLoadingModal(false);
    }
  };

  const validateForm = () => {
    const errors: Partial<Address> = {};
    let isValid = true;

    if (!newAddress.label?.trim()) {
      errors.label = 'Full name is required';
      isValid = false;
    }

    if (!newAddress.phone?.trim()) {
      errors.phone = 'Phone number is required';
      isValid = false;
    } else if (!/^\d{10}$/.test(newAddress.phone)) {
      errors.phone = 'Please enter a valid 10-digit phone number';
      isValid = false;
    }

    if (!newAddress.street?.trim()) {
      errors.street = 'Street address is required';
      isValid = false;
    }

    if (!newAddress.pincode?.trim()) {
      errors.pincode = 'PIN code is required';
      isValid = false;
    } else if (!/^\d{6}$/.test(newAddress.pincode)) {
      errors.pincode = 'Please enter a valid 6-digit PIN code';
      isValid = false;
    }

    if (!newAddress.city?.trim()) {
      errors.city = 'City is required';
      isValid = false;
    }

    if (!newAddress.state?.trim()) {
      errors.state = 'State is required';
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const fetchAddressDetails = async (pincode: string) => {
    if (pincode.length === 6) {
      setPincodeError('');
      try {
        const response = await fetch(
          `https://api.postalpincode.in/pincode/${pincode}`
        );
        const data = await response.json();

        if (data[0].Status === 'Success') {
          const postOffice = data[0].PostOffice[0];
          setNewAddress(prev => ({
            ...prev,
            city: postOffice.District,
            state: postOffice.State,
          }));
        } else {
          setPincodeError('Invalid PIN code. Please enter city and state manually.');
          setNewAddress(prev => ({
            ...prev,
            city: '',
            state: '',
          }));
        }
      } catch (error) {
        setPincodeError('Error fetching address details. Please enter city and state manually.');
        setNewAddress(prev => ({
            ...prev,
            city: '',
            state: '',
          }));
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'pincode') {
      const sanitizedValue = value.replace(/\D/g, '').slice(0, 6);
      setNewAddress(prev => ({ ...prev, [name]: sanitizedValue }));
      if (sanitizedValue.length === 6) {
        fetchAddressDetails(sanitizedValue);
      }
    } else {
      setNewAddress(prev => ({ ...prev, [name]: value }));
    }

    if (formErrors[name as keyof Address]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const selectedAddress = addresses.find(addr => addr.id === selectedAddressId);

  // Calculate COD amount (25% of total)
  // const codAmount = (cartTotal - couponDiscount) * 0.25;
  const remainingAmount = (cartTotal - couponDiscount) * 0.75;
  const onlinePaymentDiscuntPercentage = 0.05;
  // Calculate online payment discount (5% for full online payment)
  const onlinePaymentDiscount = paymentMethod === 'online_full' ? Math.round((cartTotal) * onlinePaymentDiscuntPercentage) : 0;
  const razorpayDiscountOnOrOff = false;
  const razorpayDiscountPercent = 0.10;
  const razorpayDiscount = (paymentMethod === 'online_full' && razorpayDiscountOnOrOff) ? Math.round((cartTotal - onlinePaymentDiscount - couponDiscount) * 0.10) : 0;
  const codAmount = cartTotal - couponDiscount - onlinePaymentDiscount;
  const isFullCod = isFullCodAllowed(cartTotal, couponDiscount);
  const codCharges = paymentMethod === 'cod' && !isCodDisabled ? (cartTotal > 1200 ? 150 : 100) : 0;
  const showOnlineDiscountToCodUsers =  Math.round((cartTotal * onlinePaymentDiscuntPercentage) + (((cartTotal - cartTotal * onlinePaymentDiscuntPercentage) - couponDiscount - onlinePaymentDiscount)*0.10));
  const grandTotal = cartTotal - couponDiscount - onlinePaymentDiscount - razorpayDiscount + codCharges;
  const isPlaceOrderDisabled = !selectedAddressId || cartTotal <= 0 || (paymentMethod === 'cod' && isCodDisabled);


  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 pt-12">
        {showToast && (
          <Toast
            message={toastMessage}
            type={toastType}
            show={showToast}
            onClose={() => setShowToast(false)}
          />
        )}
        {showLoadingModal && (
          <PaymentLoadingModal
            isOpen={showLoadingModal}
            message={loadingMessage}
          />
        )}
        {showSuccessModal && orderDetails && (
          <PaymentSuccessModal
            isOpen={showSuccessModal}
            onClose={() => router.push(`/order-confirmation?orderId=${orderDetails.orderId}`)}
            orderDetails={orderDetails}
          />
        )}
        <CouponsModal
          isOpen={showCouponsModal}
          onClose={() => setShowCouponsModal(false)}
          coupons={availableCoupons}
          cartTotal={cartTotal}
          paymentMethod={paymentMethod}
          appliedCouponCode={appliedCoupon?.code}
          isValidating={isValidatingCoupon}
          onApply={validateCoupon}
          onRemove={removeCoupon}
        />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

          {/* Items */}
          <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
            <h2 className="text-lg text-gray-900 font-semibold mb-2">Items</h2>
            <div className="divide-y divide-gray-200">
              {cartItems.map((item: any) => (
                <div
                  key={item.id}
                  className={`py-4 flex items-center ${paymentMethod === 'cod' && (!isItemCodEligible(item) || getItemCodRestriction(item).restricted) ? 'bg-red-50 border-2 border-red-400 rounded-md px-2' : ''}`}
                >
                  <div className="relative h-20 w-20 rounded overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="ml-4 flex-1">
                    <h3 className="text-base font-medium text-gray-900">{item.name}</h3>
                    <CheckoutItemControls item={item} onMessage={showToastMessage} />
                    {paymentMethod === 'cod' && !isItemCodEligible(item) && (
                      <p className="mt-1 text-sm text-red-600 font-medium">Not eligible for COD</p>
                    )}
                    {paymentMethod === 'cod' && (() => { const r = getItemCodRestriction(item); return r.restricted ? <p className="mt-1 text-sm text-red-600 font-medium">{r.reason}</p> : null; })()}
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <p className="text-base font-medium text-gray-900">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                      aria-label="Remove item"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Coupons */}
          <UseCouponsButton
            appliedCouponCode={appliedCoupon?.code}
            couponDiscount={couponDiscount}
            onClick={() => setShowCouponsModal(true)}
          />

          {/* Bill Details */}
          <BillDetails
            itemsTotal={cartTotal}
            deliveryCharge={codCharges}
            prepaidDiscount={onlinePaymentDiscount}
            couponDiscount={couponDiscount}
            couponCode={appliedCoupon?.code}
            extraDiscount={{ label: 'Razorpay Discount 10% (Limited Time)', amount: razorpayDiscount }}
            grandTotal={grandTotal}
          />

          {/* Address Selection */}
          <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg text-gray-900 font-semibold">Delivery Address</h2>
              <button
                onClick={() => setShowAddForm(true)}
                className="text-gray-900 hover:text-gray-700 text-sm font-medium"
              >
                + Add New Address
              </button>
            </div>

            {addresses.length > 0 ? (
              <div className="space-y-4">
                {addresses.map((address) => (
                  <div key={address.id} className="border p-4 rounded-lg mb-4">
                    <div className="flex items-center gap-4">
                      <input
                        type="radio"
                        name="address"
                        value={address.id}
                        checked={selectedAddressId === address.id}
                        onChange={() => setSelectedAddressId(address.id)}
                        className="w-4 h-4 text-gray-700"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-gray-700">{address.label}</p>
                        <p className="text-gray-600">{address.phone}</p>
                        <p className="text-gray-600">{address.street}</p>
                        {address.apartment && (
                          <p className="text-gray-600">{address.apartment}</p>
                        )}
                        <p className="text-gray-600">
                          {address.city}, {address.state} {address.pincode}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleEditAddress(address)}
                          className="text-primary text-gray-600 hover:text-primary-dark"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteAddress(address.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          Delete
                        </button>
                        {!address.isDefault && (
                          <button
                            onClick={() => handleMakeDefault(address.id)}
                            className="text-gray-600 hover:text-gray-700"
                          >
                            Make Default
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                No addresses added yet. Please add a delivery address.
              </p>
            )}
          </div>

          {/* Payment Option */}
          <PaymentOptions value={paymentMethod} onChange={setPaymentMethod}>
            {paymentMethod === 'cod' && isCodDisabled && (
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg mt-4">
                <p className="text-sm text-red-700 font-medium">
                  Some items in your cart are not eligible for Cash on Delivery (COD).<br />
                  Please remove those items or choose a prepaid payment method to proceed.
                </p>
              </div>
            )}

            {!isFullCod && paymentMethod === 'cod' && !isCodDisabled && (
              <div className="bg-blue-50 p-4 rounded-lg mt-4">
                <p className="text-sm text-blue-800">
                  For Cash on Delivery, you need to pay {formatCurrency(codAmount)} online as advance payment (25% of total amount).
                  The remaining {formatCurrency(remainingAmount)} will be collected at the time of delivery.
                </p>
                <p className="text-sm text-blue-800 font-medium mt-4">
                  ⚠️ We are taking this amount to ensure only genuine customers place orders.
                  Fraud orders are not tolerated.
                </p>
              </div>
            )}

            {isFullCod && paymentMethod === 'cod' && !isCodDisabled && (
              <div className="bg-blue-50 p-4 rounded-lg mt-4">
                <p className="text-sm text-blue-800">
                  ⚠️ <strong>COD Order :</strong> Amount of {formatCurrency(grandTotal)} will be collected at delivery.
                  You'll receive a confirmation call after placing the order - please keep your phone reachable.
                </p>
                <p className="text-sm text-red-600 font-medium mt-2">
                  Note: Fraudulent or fake orders will be reported to authorities.
                </p>
                <p className="text-sm text-blue-800 mt-4">
                  💰 <strong>Save More with Online Payment!</strong>
                </p>
                {/* Show Discount Amount to COD Users */}
                <p className="text-base font-bold text-green-700">
                  Save ₹{showOnlineDiscountToCodUsers} with Online Payment!
                </p>
              </div>
            )}
          </PaymentOptions>

          {/* Address Form */}
          {showAddForm && (
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    {editingAddressId ? 'Edit Address' : 'Add New Address'}
                  </h3>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingAddressId(null);
                      setNewAddress({
                        id: '',
                        label: '',
                        phone: '',
                        street: '',
                        apartment: '',
                        city: '',
                        state: '',
                        pincode: '',
                        isDefault: false
                      });
                      setFormErrors({});
                    }}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <span className="sr-only">Close</span>
                    ×
                  </button>
                </div>

                <form onSubmit={handleAddAddress} className="space-y-4">
                  <div>
                    <label htmlFor="label" className="block text-sm font-medium text-gray-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="label"
                      id="label"
                      value={newAddress.label}
                      onChange={handleInputChange}
                      className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                      placeholder="Enter your full name"
                    />
                    {formErrors.label && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.label}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      id="phone"
                      value={newAddress.phone}
                      onChange={handleInputChange}
                      className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                      placeholder="Enter your phone number"
                      pattern="[0-9]{10}"
                      maxLength={10}
                    />
                    {formErrors.phone && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="street" className="block text-sm font-medium text-gray-700">
                      Address Line 1 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="street"
                      id="street"
                      value={newAddress.street}
                      onChange={handleInputChange}
                      className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                      placeholder="Enter your street address"
                      required
                    />
                    {formErrors.street && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.street}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="apartment" className="block text-sm font-medium text-gray-700">
                      Address Line 2 (Optional)
                    </label>
                    <input
                      type="text"
                      name="apartment"
                      id="apartment"
                      value={newAddress.apartment}
                      onChange={handleInputChange}
                      className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                      placeholder="Apartment, suite, etc. (optional)"
                    />
                  </div>

                  <div>
                    <label htmlFor="pincode" className="block text-sm font-medium text-gray-700">
                      PIN Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      id="pincode"
                      value={newAddress.pincode}
                      onChange={handleInputChange}
                      className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                      placeholder="Enter 6-digit PIN code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                    />
                    {formErrors.pincode && (
                      <p className="mt-1 text-sm text-red-600">{formErrors.pincode}</p>
                    )}
                    {pincodeError && (
                      <p className="mt-1 text-sm text-red-600">{pincodeError}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="city" className="block text-sm font-medium text-gray-700">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="city"
                        id="city"
                        value={newAddress.city}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                        placeholder="Enter city name"
                        required
                      />
                      {formErrors.city && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.city}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="state" className="block text-sm font-medium text-gray-700">
                        State <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="state"
                        id="state"
                        value={newAddress.state}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent transition duration-200 ease-in-out placeholder-gray-400 hover:border-gray-400"
                        placeholder="Enter state name"
                        required
                      />
                      {formErrors.state && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.state}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setEditingAddressId(null);
                        setNewAddress({
                          id: '',
                          label: '',
                          phone: '',
                          street: '',
                          apartment: '',
                          city: '',
                          state: '',
                          pincode: '',
                          isDefault: false
                        });
                        setFormErrors({});
                      }}
                      className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 rounded-md"
                    >
                      {editingAddressId ? 'Update Address' : 'Add Address'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Place Order Button */}
          <PlaceOrderButton
            amount={grandTotal}
            onClick={handlePlaceOrder}
            disabled={isPlaceOrderDisabled}
          />
        </div>
      </div>
    </Layout>
  );
}
