'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { X, Trash2, CreditCard, Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CartDrawer() {
  const { items, isOpen, toggleCart, removeFromCart, total } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleCheckout = () => {
    if (!user) {
      toast.error("Please log in to checkout");
      return;
    }

    if (items.length === 0) return;
    
    // Close drawer
    toggleCart();
    
    // Redirect to Elements checkout
    window.location.href = '/checkout';
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100] animate-in fade-in duration-300"
        onClick={toggleCart}
      />
      
      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-[101] flex flex-col animate-in slide-in-from-right duration-500 ease-out border-l border-zinc-100">
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-white">
          <h2 className="text-xl font-serif">Your Cart ({items.length})</h2>
          <button onClick={toggleCart} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-4">
                    <p className="text-sm uppercase tracking-widest font-bold">Your cart is empty</p>
                </div>
            ) : (
                items.map((item) => (
                    <div key={item.domain} className="flex items-center justify-between p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                        <div>
                            <p className="text-lg font-serif">{item.domain}</p>
                            <p className="text-xs text-zinc-400 uppercase tracking-wider">1 Year Registration</p>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="font-bold">${item.price}</span>
                            <button 
                                onClick={() => removeFromCart(item.domain)}
                                className="text-zinc-400 hover:text-red-500 transition-colors"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>

        <div className="p-6 border-t border-zinc-100 bg-zinc-50 space-y-4">
            <div className="flex justify-between items-center text-lg font-serif">
                <span>Total</span>
                <span className="font-bold">${total}</span>
            </div>
            <button 
                onClick={handleCheckout}
                disabled={items.length === 0 || loading}
                className="w-full py-4 bg-black text-white rounded-full font-bold uppercase tracking-widest text-xs flex items-center justify-center space-x-2 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <CreditCard size={16} />}
                <span>Checkout</span>
            </button>
        </div>
      </div>
    </>
  );
}
