'use client';

import React, { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import Link from 'next/link';
import { useAuth } from "@/context/AuthContext";

// NOTE: Using the user's provided code structure but adapted for Next.js App Router and Typescript
const Complete = () => {
  const [status, setStatus] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentIntentStatus, setPaymentIntentStatus] = useState('');
  const [iconColor, setIconColor] = useState('');
  const [icon, setIcon] = useState<React.ReactNode>('');
  const [text, setText] = useState('');
  const [registeredDomain, setRegisteredDomain] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const { clearCart } = useCart();
  const { user } = useAuth(); // We need user to update their portfolio

  useEffect(() => {
    const SuccessIcon = (
      <svg width="16" height="14" viewBox="0 0 16 14" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path fillRule="evenodd" clipRule="evenodd" d="M15.4695 0.232963C15.8241 0.561287 15.8454 1.1149 15.5171 1.46949L6.14206 11.5945C5.97228 11.7778 5.73221 11.8799 5.48237 11.8748C5.23253 11.8698 4.99677 11.7582 4.83452 11.5681L0.459523 6.44311C0.145767 6.07557 0.18937 5.52327 0.556912 5.20951C0.924454 4.89575 1.47676 4.93936 1.79051 5.3069L5.52658 9.68343L14.233 0.280522C14.5613 -0.0740672 15.1149 -0.0953599 15.4695 0.232963Z" fill="white"/>
      </svg>
    );
    const ErrorIcon = (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path fillRule="evenodd" clipRule="evenodd" d="M1.25628 1.25628C1.59799 0.914573 2.15201 0.914573 2.49372 1.25628L8 6.76256L13.5063 1.25628C13.848 0.914573 14.402 0.914573 14.7437 1.25628C15.0854 1.59799 15.0854 2.15201 14.7437 2.49372L9.23744 8L14.7437 13.5063C15.0854 13.848 15.0854 14.402 14.7437 14.7437C14.402 15.0854 13.848 15.0854 13.5063 14.7437L8 9.23744L2.49372 14.7437C2.15201 15.0854 1.59799 15.0854 1.25628 14.7437C0.914573 14.402 0.914573 13.848 1.25628 13.5063L6.76256 8L1.25628 2.49372C0.914573 2.15201 0.914573 1.59799 1.25628 1.25628Z" fill="white"/>
      </svg>
    );

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    const paymentIntentId = urlParams.get('payment_intent'); 
    
    if (!paymentIntentId) return;

    fetch(`/api/session-status?payment_intent=${paymentIntentId}`)
      .then((res) => res.json())
      .then(async (data) => {
        setStatus(data.status);
        setPaymentIntentId(data.payment_intent_id);
        setPaymentStatus(data.payment_status);
        setPaymentIntentStatus(data.payment_intent_status);

        if (data.status === 'succeeded') {
          setIconColor('#30B130');
          setIcon(SuccessIcon);
          setText('Payment succeeded');
          clearCart(); // Clear cart on success

          // Handle Domain Registration Simulation
          if (data.metadata?.domains && user) {
            const purchasedDomains = data.metadata.domains.split(', ');
            const primaryDomain = purchasedDomains[0];
            setRegisteredDomain(primaryDomain);
            setIsRegistering(true);

            // Fetch current portfolio to invoke logic "add domain to project"
            try {
                // Dynamically import to avoid server/client issues if not needed immediately
                // but actually we are in useEffect, so standard import is better.
                // Assuming imports are available at top.
            
                import('@/lib/data-supabase').then(async (db) => {
                    const { data: pfData } = await db.getPortfolio({ uid: user.id });
                    const portfolio = pfData.portfolios[0];

                    if (portfolio) {
                        const settings = JSON.parse(portfolio.settings as unknown as string || '{}');
                        const updatedSettings = { ...settings, customDomain: primaryDomain };
                        
                        await db.upsertPortfolio({
                            uid: user.id,
                            isPublic: portfolio.is_public,
                            settings: JSON.stringify(updatedSettings)
                        });
                        console.log(`[Simulation] Domain ${primaryDomain} linked to user ${user.id}`);
                        setIsRegistering(false);
                    }
                });

            } catch (err) {
                console.error("Failed to link domain", err);
                setIsRegistering(false);
            }
          }

        } else {
          setIconColor('#DF1B41');
          setIcon(ErrorIcon);
          setText('Something went wrong, please try again.');
        }
      });
  }, [clearCart, user]);


    return (
      <div id="payment-status" className="max-w-md mx-auto p-8 mt-20 text-center font-sans animate-in fade-in duration-700">
        <div id="status-icon" style={{backgroundColor: iconColor}} className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 shadowed-xl">
        {icon}
      </div>
      <h2 id="status-text" className="text-2xl font-serif mb-2">{text}</h2>
      {status === 'succeeded' && (
          <div className="text-zinc-500 mb-8 space-y-2">
            <p>Thank you for your purchase.</p>
            {registeredDomain && (
                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 mt-4">
                    <p className="text-xs uppercase tracking-widest font-bold text-zinc-400 mb-1">Project Updated</p>
                    <p className="font-serif text-lg text-black">{registeredDomain}</p>
                    <p className="text-xs text-zinc-400 mt-2">Assets are now directed to this domain.</p>
                </div>
            )}
            {isRegistering && <p className="text-xs animate-pulse text-zinc-400">Finalizing domain setup...</p>}
          </div>
      )}
      
      <div id="details-table" className="bg-zinc-50 p-6 rounded-xl border border-zinc-100 text-left mb-8 hidden">
        <table className="w-full">
          <tbody className="space-y-2 block">
            <tr className="flex justify-between">
              <td className="text-xs text-zinc-400 uppercase tracking-widest font-bold">Payment Intent ID</td>
              <td id="intent-id" className="font-mono text-xs">{paymentIntentId}</td>
            </tr>
            <tr className="flex justify-between">
              <td className="text-xs text-zinc-400 uppercase tracking-widest font-bold">Status</td>
              <td id="intent-status" className="text-sm font-medium">{status}</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div className="flex flex-col space-y-4">
          <Link id="return-button" href="/" className="bg-black text-white px-6 py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-zinc-800 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1 block w-full">
             Return to Dashboard
          </Link>
          <button disabled className="text-zinc-400 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-default opacity-50">
            Receipt Sent to Email
          </button>
      </div>
  </div>
    )
}

export default Complete;
