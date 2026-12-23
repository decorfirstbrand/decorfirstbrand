'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Extend Window interface for Facebook Pixel
declare global {
  interface Window {
    fbq?: (method: string, event: string, parameters?: any) => void;
  }
}

const firePixelEvent = (eventName: string, parameters: any) => {
  if (typeof window !== "undefined" && window.fbq) {
    window.fbq("track", eventName, parameters);
  }
};

interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  size?: string;
  nickname?: string;
  codEligible?: boolean;
}

interface WebsiteData {
  visitorId: string;
  firstVisit: string;
  lastVisit: string;
  visitCount: number;
  preferences: {
    currency: string;
    language: string;
  };
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, change: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  isLoading: boolean;
  websiteData: WebsiteData;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [websiteData, setWebsiteData] = useState<WebsiteData>({
    visitorId: '',
    firstVisit: '',
    lastVisit: '',
    visitCount: 0,
    preferences: {
      currency: 'INR',
      language: 'en'
    }
  });

  // Initialize from localStorage on mount
  useEffect(() => {
    // Load cart items from localStorage
    const savedCartItems = localStorage.getItem('cartItems');
    if (savedCartItems) {
      try {
        const parsedItems = JSON.parse(savedCartItems);
        setCartItems(parsedItems);
        setCartCount(parsedItems.reduce((sum: number, item: CartItem) => sum + item.quantity, 0));
        setCartTotal(parsedItems.reduce((sum: number, item: CartItem) => sum + item.price * item.quantity, 0));
      } catch (error) {
        console.error('Error parsing cart items from localStorage:', error);
      }
    }

    // Load website data from localStorage
    const savedWebsiteData = localStorage.getItem('websiteData');
    if (savedWebsiteData) {
      try {
        const parsedData = JSON.parse(savedWebsiteData);
        setWebsiteData(parsedData);
      } catch (error) {
        console.error('Error parsing website data from localStorage:', error);
      }
    } else {
      // Create new visitor data if none exists
      const newVisitorId = 'visitor_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      const now = new Date().toISOString();
      const newData: WebsiteData = {
        visitorId: newVisitorId,
        firstVisit: now,
        lastVisit: now,
        visitCount: 1,
        preferences: {
          currency: 'INR',
          language: 'en'
        }
      };
      setWebsiteData(newData);
      localStorage.setItem('websiteData', JSON.stringify(newData));
    }

    // Update visit count and last visit
    setWebsiteData(prev => {
      const updated = {
        ...prev,
        lastVisit: new Date().toISOString(),
        visitCount: prev.visitCount + 1
      };
      localStorage.setItem('websiteData', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Fetch cart from API on mount (for authenticated users) and merge with localStorage
  useEffect(() => {
    const fetchCart = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/cart');
        if (response.ok) {
          const apiItems = await response.json();
          
          // Merge API items with localStorage items
          // For authenticated users, API items take precedence
          // But we preserve localStorage items that aren't in API (for cases where user added items before logging in)
          setCartItems(prevItems => {
            // If user is authenticated and has API items, merge them
            if (apiItems.length > 0) {
              // Create a map of API items by ID for quick lookup
              const apiItemMap = new Map(apiItems.map((item: CartItem) => [item.id, item]));
              
              // Merge: keep API items, add localStorage items that aren't in API
              const mergedItems = [...apiItems];
              prevItems.forEach(item => {
                if (!apiItemMap.has(item.id)) {
                  mergedItems.push(item);
                }
              });
              
              return mergedItems;
            }
            
            // If no API items, keep localStorage items
            return prevItems;
          });
        }
      } catch (error) {
        console.error('Error fetching cart:', error);
        // If API fetch fails, keep localStorage items
      } finally {
        setIsLoading(false);
      }
    };

    fetchCart();
  }, []);

  // Update cart totals and localStorage whenever items change
  useEffect(() => {
    setCartCount(cartItems.reduce((sum, item) => sum + item.quantity, 0));
    setCartTotal(cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0));

    // Save to localStorage
    localStorage.setItem('cartItems', JSON.stringify(cartItems));

    // Sync with database (for authenticated users)
    const updateDatabase = async () => {
      try {
        if (cartItems.length === 0) {
          await fetch('/api/cart', { method: 'DELETE' });
        } else {
          await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: cartItems })
          });
        }
      } catch (error) {
        console.error('Error updating cart in database:', error);
      }
    };

    updateDatabase();
  }, [cartItems]);

  const addToCart = async (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {

    firePixelEvent("AddToCart", {
      content_name: item.name,
      content_ids: [item.productId],
      content_type: "product",
      value: item.price * (item.quantity || 1),
      currency: "INR",
    });
    try {
      // Fire analytics event for add_to_cart (non-blocking)
      const { trackEvent } = await import('@/lib/analytics');
      trackEvent('add_to_cart', {
        productId: item.productId,
        quantity: item.quantity || 1,
        size: item.size,
        price: item.price,
      });
    } catch {}
    try {
      // GA4 add_to_cart
      const g = await import('@/lib/gtag');
      g.addToCart({
        items: [
          g.buildItem({
            productId: item.productId,
            name: item.name,
            size: item.size,
            price: item.price,
            quantity: item.quantity || 1,
          }),
        ],
      });
    } catch {}
    try {
      const response = await fetch('/api/cart');
      // Removed the redirect to login page for 401 status
      // This allows guests to add items to cart

      setCartItems(prevItems => {
        const existingItem = prevItems.find(i => i.id === item.id);
        if (existingItem) {
          return prevItems.map(i =>
            i.id === item.id
              ? { ...i, quantity: i.quantity + (item.quantity || 1) }
              : i
          );
        }
        const [baseProductId] = item.id.split('-');
        return [...prevItems, { ...item, productId: baseProductId, quantity: item.quantity || 1 }];
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  };

  const removeFromCart = async (id: string) => {
    setCartItems(prevItems => {
      const updatedItems = prevItems.filter(item => item.id !== id);
      return updatedItems;
    });
  };

  const updateQuantity = async (id: string, change: number) => {
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + change) }
          : item
      ).filter(item => item.quantity > 0)
    );
  };

  const clearCart = async () => {
    try {
      await fetch('/api/cart', { method: 'DELETE' });
      setCartItems([]);
      setCartCount(0);
      setCartTotal(0);
      localStorage.removeItem('cartItems');
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartTotal,
        isLoading,
        websiteData
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}