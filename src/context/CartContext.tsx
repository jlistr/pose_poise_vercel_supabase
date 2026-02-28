'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';

export interface CartItem {
  domain: string;
  price: number;
  currency: string;
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  addToCart: (item: CartItem) => void;
  removeFromCart: (domain: string) => void;
  toggleCart: () => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('pose_poise_cart');
    if (savedCart) {
      try {
        setItems(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart', e);
      }
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('pose_poise_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (item: CartItem) => {
    if (items.some((i) => i.domain === item.domain)) {
      toast.info(`${item.domain} is already in your cart`);
      setIsOpen(true);
      return;
    }
    setItems((prev) => [...prev, item]);
    toast.success(`Added ${item.domain} to cart`);
    setIsOpen(true);
  };

  const removeFromCart = (domain: string) => {
    setItems((prev) => prev.filter((i) => i.domain !== domain));
  };

  const toggleCart = () => setIsOpen((prev) => !prev);
  
  const clearCart = () => setItems([]);

  const total = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        addToCart,
        removeFromCart,
        toggleCart,
        clearCart,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
