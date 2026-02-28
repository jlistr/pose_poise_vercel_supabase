'use client';

import React, { useState, useEffect } from "react";
import { loadStripe, StripeElementsOptions } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { BrandIcon } from "@/components/ui/BrandIcon";

// Make sure to call loadStripe outside of a component’s render to avoid
// recreating the Stripe object on every render.
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CheckoutPage() {
  const [clientSecret, setClientSecret] = useState("");
  const { items, total } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (items.length > 0 && user) {
        // Create PaymentIntent as soon as the page loads
        fetch("/api/create-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            items, 
            userId: user.id, 
            userEmail: user.email 
        }),
        })
        .then((res) => res.json())
        .then((data) => {
            setClientSecret(data.clientSecret);
            setLoading(false);
        })
        .catch(err => {
            console.error("Error creating payment intent", err);
            setLoading(false);
        });
    } else {
        setLoading(false);
    }
  }, [items, user]);

  const appearance = {
    theme: 'stripe' as const,
    variables: {
        colorPrimary: '#000000',
    },
  };
  
  const options: StripeElementsOptions = {
    clientSecret,
    appearance,
  };

  if (!user) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center space-y-4">
             <h1 className="text-2xl font-serif">Please log in to checkout.</h1>
             <Link href="/signin" className="underline">Go to Sign In</Link>
        </div>
    );
  }

  if (items.length === 0) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center space-y-4">
             <h1 className="text-2xl font-serif">Your cart is empty.</h1>
             <Link href="/domain-search" className="underline">Find a domain</Link>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
        <nav className="p-8 border-b border-zinc-100 flex justify-between items-center">
            <Link href="/" className="hover:opacity-70 transition-opacity">
               <BrandIcon size={32} />
            </Link>
            <div className="font-serif text-xl">Checkout</div>
        </nav>

        <main className="max-w-4xl mx-auto p-8 flex flex-col md:flex-row gap-12 mt-8">
            {/* Order Summary */}
            {/* Order Summary */}
            <div className="flex-1">
                <div className="bg-zinc-50 rounded-[2rem] p-10 border border-zinc-100 shadow-sm sticky top-8">
                    <div className="mb-8">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Purchase Details</span>
                        <h2 className="text-3xl font-serif mt-2">Order Summary</h2>
                    </div>

                    <div className="space-y-6">
                        {items.map(item => (
                            <div key={item.domain} className="flex justify-between items-start py-6 border-b border-zinc-200/60 dashed-border">
                                <div>
                                    <p className="font-serif text-xl">{item.domain}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                         <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                         <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Available</p>
                                    </div>
                                    <p className="text-xs text-zinc-400 mt-2 font-light">1-Year Standard Registration</p>
                                </div>
                                <span className="font-serif text-xl">${item.price}</span>
                            </div>
                        ))}
                    </div>
                    
                    <div className="mt-8 space-y-4">
                        <div className="flex justify-between items-center text-zinc-500 text-sm">
                            <span>Subtotal</span>
                            <span>${total}</span>
                        </div>
                         <div className="flex justify-between items-center text-zinc-500 text-sm">
                            <span>Taxes</span>
                            <span>$0.00</span>
                        </div>
                        <div className="h-px w-full bg-zinc-200" />
                        <div className="flex justify-between items-center pt-2">
                            <span className="font-serif text-2xl">Total</span>
                            <span className="font-serif text-3xl font-medium">${total}</span>
                        </div>
                    </div>
                    
                    <div className="mt-12 p-4 bg-white rounded-xl border border-zinc-100 flex items-start gap-3">
                        <div className="p-2 bg-black text-white rounded-full">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider mb-1">Secure Checkout</p>
                            <p className="text-[10px] text-zinc-400 leading-relaxed">Transactions are encrypted and secured by Stripe. Your formatted data is protected.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment Form */}
            <div className="flex-1">
                 {clientSecret ? (
                    <Elements options={options} stripe={stripePromise}>
                        <CheckoutForm />
                    </Elements>
                 ) : (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="animate-spin text-zinc-300" size={32} />
                    </div>
                 )}
            </div>
        </main>
    </div>
  );
}
