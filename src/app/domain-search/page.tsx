
'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BrandIcon } from '@/components/ui/BrandIcon';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { getProfile, getShootsForPortfolio } from '@/lib/data-supabase';
import { createAnimatedLetters } from '@/lib/utils';
import { toast } from 'sonner';
import { Search, Globe, Shield, Zap, Sparkles, ArrowRight, ExternalLink, ChevronRight, Check, Languages, Target, Lightbulb, MapPin, Loader2, Square } from 'lucide-react';

function DomainSearchContent() {
  const { user } = useAuth();
  const { addToCart, toggleCart, items } = useCart();
  const [domain, setDomain] = useState('');
  const [customAesthetic, setCustomAesthetic] = useState('');
  const [results, setResults] = useState<{domain: string, available: boolean, price: number, currency?: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  
  // AI State
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const searchParams = useSearchParams();
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-populate from query param
  useEffect(() => {
    const query = searchParams.get('q');
    if (query) {
      setDomain(query);
      handleSearch(query);
    }
  }, [searchParams]);

  const handleSearch = async (query: string = domain) => {
    if (!query.trim()) return;
    
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setResults([]);

    try {
      // 1. Check Domain & Variations
      const res = await fetch(`/api/domain/check?domain=${query}`);
      const data = await res.json();

      if (!res.ok) {
          setError(data.error || 'Server Error');
          return;
      }

      if (data.results) {
         setResults(data.results);
      } else {
         // Fallback/Error state
         setResults([]);
      }

    } catch (err) {
      console.error(err);
      setError('Could not verify availability.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (selectedDomain: string, price: number) => {
      // MOCKED PURCHASE FLOW
      if (!confirm(`Confirm purchase of ${selectedDomain} for $${price}? (MOCKED)`)) return;

      const toastId = toast.loading("Registering domain...");
      try {
          const res = await fetch('/api/domain/buy', {
              method: 'POST',
              body: JSON.stringify({ domain: selectedDomain, expectedPrice: price })
          });
          
          if (!res.ok) throw new Error("Purchase failed");
          
          toast.success("Domain Claimed! (Mock)", { id: toastId });
          // In real flow: Redirect to dashboard or success page
      } catch (e) {
          toast.error("Failed to claim domain", { id: toastId });
      }
  };

  const handleAiSuggest = async () => {
    if (!user) {
      toast.error("Please login to use AI suggestions based on your profile.");
      return;
    }

    setIsAiLoading(true);
    setAiSuggestions([]);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    try {
      // 1. Fetch Profile & Shoots Data
      // Parallel fetch for speed
      const [profileRes, shootsRes] = await Promise.all([
         getProfile({ uid: user.id }),
         getShootsForPortfolio({ uid: user.id }) // Uses user.id as portfolio uid per data-supabase
      ]);

      const profile = profileRes.data.profiles[0] || {};
      const shoots = shootsRes.data.shoots || [];

      // 2. Infer Aesthetic from Shoots
      // Collect all vibe tags, count frequency
      const vibeCounts: Record<string, number> = {};
      shoots.forEach(shoot => {
          shoot.vibes.forEach((vibe: string) => {
              const v = vibe.trim();
              if (v) vibeCounts[v] = (vibeCounts[v] || 0) + 1;
          });
      });
      
      // Get top 3 vibes
      const topVibes = Object.entries(vibeCounts)
          .sort((a, b) => b[1] - a[1]) // Descending count
          .slice(0, 3)
          .map(([vibe]) => vibe)
          .join(', ');

      const inferredAesthetic = topVibes || 'Editorial'; // Fallback if no shoots
      
      // 3. Call AI API
      const res = await fetch('/api/suggest-domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile.name,
          aesthetic: customAesthetic || inferredAesthetic, 
          description: profile.description,
          careerGoals: profile.careerGoals,
          profile: profile || {},
          shoots 
        }),
        signal: controller.signal
      });

      if (!res.ok) throw new Error("AI Request Failed");
      
      const { suggestions } = await res.json();
      setAiSuggestions(suggestions);
      toast.success(`Generated ideas based on your ${customAesthetic || inferredAesthetic} style`);

    } catch (err: any) {
      if (err.name === 'AbortError') {
          console.log("Domain suggestion aborted");
      } else {
          console.error('AI Suggest Error:', err);
          toast.error("Failed to generate suggestions.");
      }
    } finally {
      setIsAiLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopAI = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsAiLoading(false);
    }
  };

  const handleSelect = (domainName: string) => {
    alert(`Domain selected: ${domainName}`);
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white flex flex-col">
      <nav className="relative z-50 p-8 flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-700">
        <Link href="/" className="hover:opacity-70 transition-opacity">
           <BrandIcon size={32} />
        </Link>
        <div className="flex items-center space-x-6">
           <button onClick={toggleCart} className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-black transition-colors relative">
              Cart ({items.length})
           </button>
           <Link href="/" className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-black transition-colors">
             Return to Studio
           </Link>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center p-8 -mt-20">
        <div className="w-full max-w-xl text-center space-y-8 animate-in fade-in zoom-in-95 duration-1000">
          
          <div className="space-y-4">
             <h1 className="text-5xl md:text-6xl font-serif text-black tracking-tight" aria-label="Claim your digital signature.">
               {createAnimatedLetters("Claim your ", 0.12).map((item, i) => (
                 <span key={`p1-${i}`} className="hero-module__letter" style={{ animationDelay: `${item.delay}s`, animationDuration: `${item.animationDuration}ms` }}>{item.letter === ' ' ? '\u00A0' : item.letter}</span>
               ))}
               <span className="italic text-zinc-400 inline-block">
                  {createAnimatedLetters("digital", 0.12 + ("Claim your ".length * 0.015)).map((item, i) => (
                    <span key={`p2-${i}`} className="hero-module__letter" style={{ animationDelay: `${item.delay}s`, animationDuration: `${item.animationDuration}ms` }}>{item.letter}</span>
                  ))}
               </span>
               <br />
               {createAnimatedLetters("signature.", 0.12 + (("Claim your ".length + "digital".length) * 0.015)).map((item, i) => (
                 <span key={`p3-${i}`} className="hero-module__letter" style={{ animationDelay: `${item.delay}s`, animationDuration: `${item.animationDuration}ms` }}>{item.letter}</span>
               ))}
             </h1>
             <p className="text-zinc-500 font-light text-lg">
               Secure a custom domain to professionalize your portfolio.
             </p>
             <div className="pt-2">
                 <Link href="/connect-domain" className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-black transition-colors flex items-center justify-center gap-2">
                   Use your own custom domain <ArrowRight size={12} />
                 </Link>
             </div>
          </div>

          {/* Search Input */}
          <div className="relative group max-w-md mx-auto">
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(domain)}
              placeholder="yourname.com"
              className="w-full bg-transparent border-b border-zinc-200 text-center text-3xl font-serif py-4 focus:outline-none focus:border-black transition-colors placeholder:text-zinc-200"
              autoFocus
            />
            <button
               onClick={() => handleSearch(domain)}
               disabled={loading || !domain}
               className="absolute right-0 top-1/2 -translate-y-1/2 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-black disabled:opacity-0 transition-all"
            >
               Search
            </button>
            
            {/* AI Sparkle Icon */}
            <button
               onClick={() => {
                   // Scroll to AI section or Trigger it
                   if (aiSuggestions.length > 0) {
                       setAiSuggestions([]); // Reset to show prompt
                   }
                   // If user is not logged in, handleAiSuggest handles toast
                   if (!user) {
                       toast.error("Please login to use AI.");
                       return;
                   }
                   // Focus custom aesthetic input if it exists
                   const input = document.getElementById('ai-vibe-input');
                   if (input) input.focus();
                   else handleAiSuggest(); // Fallback to auto-suggest
               }}
               className="absolute left-4 top-1/2 -translate-y-1/2 p-2 text-zinc-300 hover:text-purple-400 hover:scale-110 transition-all group-hover:opacity-100"
               title="AI Domain Suggestions"
            >
               <Sparkles size={18} />
            </button>
          </div>

          {/* AI Suggestion Button - Initial State */}
          {!isAiLoading && aiSuggestions.length === 0 && (
             <div className="flex flex-col space-y-4 max-w-md w-full mx-auto mt-8 p-6 bg-gradient-to-br from-purple-50/50 to-pink-50/50 border border-purple-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                 <div className="flex items-center justify-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-500" />
                    <h3 className="text-xs font-bold uppercase tracking-widest text-purple-900">AI Domain Generator</h3>
                 </div>
                 <input
                    id="ai-vibe-input"
                    type="text"
                    value={customAesthetic}
                    onChange={(e) => setCustomAesthetic(e.target.value)}
                    placeholder="Describe your vibe (e.g. High-Fashion Runway Model)"
                    className="w-full text-center text-sm border-b border-purple-200/50 bg-transparent py-3 focus:outline-none focus:border-purple-400 placeholder:text-purple-300 transition-colors"
                 />
                 <button 
                    onClick={handleAiSuggest}
                    className="w-full py-4 mt-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-purple-500/30 transition-all transform hover:-translate-y-0.5 active:scale-95"
                 >
                    <Sparkles className="w-4 h-4" />
                    <span>Use AI for Suggestions</span>
                 </button>
             </div>
          )}

          {/* AI Loading */}
          {isAiLoading && (
             <div className="flex items-center justify-center space-x-2 text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs font-bold uppercase tracking-widest">Consulting Brand Expert...</span>
             </div>
          )}

          {/* AI Results */}
          {aiSuggestions.length > 0 && (
             <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-6 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-purple-100 to-transparent rounded-bl-full opacity-50" />
                
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4 flex items-center justify-center space-x-2">
                   <Sparkles className="w-3 h-3 text-purple-400" />
                   <span>Curated For You</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                   {aiSuggestions.map((sug) => (
                      <button
                         key={sug}
                         onClick={() => { setDomain(sug); handleSearch(sug); }}
                         className="p-3 bg-white border border-zinc-100 rounded-lg hover:border-black hover:shadow-md transition-all text-left"
                      >
                         <span className="font-serif text-lg">{sug}</span>
                      </button>
                   ))}
                </div>

                {/* Re-Ask AI Button */}
                {isAiLoading ? (
                <button 
                  onClick={handleStopAI}
                  className="px-6 py-3 bg-red-50 text-red-600 border border-red-100 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-red-100 transition-all"
                >
                  <Square size={14} fill="currentColor" /> Stop AI Generator
                </button>
              ) : (
                <button 
                  onClick={handleAiSuggest}
                  className="px-6 py-3 bg-purple-50 text-purple-700 border border-purple-100 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-purple-100 transition-all shadow-lg shadow-purple-500/10"
                >
                  <Sparkles size={14} /> Generate Custom Ideas
                </button>
              )}
             </div>
          )}

          {/* Standard Loading */}
          {loading && !isAiLoading && (
             <div className="py-12 flex justify-center">
                <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce mx-2 [animation-delay:-0.15s]" />
                <div className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" />
             </div>
          )}

          {/* Search Results */}
          {!loading && hasSearched && results.length > 0 && (
             <div className="mt-8 space-y-2 text-left animate-in slide-in-from-bottom-8 fade-in duration-700">
                <p className="text-xs uppercase font-bold text-zinc-300 tracking-widest mb-6 text-center">Availability</p>
                
                <div className="rounded-2xl p-2 border border-zinc-100 overflow-hidden">
                   {results.map((r, i) => (
                      <div 
                        key={r.domain}
                        className="group flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl hover:bg-zinc-50 transition-all duration-300"
                        style={{ animationDelay: `${i * 100}ms` }}
                      >
                         <span className={`text-xl font-serif ${r.available ? 'text-black' : 'text-zinc-300 decoration-zinc-300 line-through'}`}>
                              {r.domain}
                         </span>

                         <div className="flex items-center justify-between md:justify-end space-x-6 mt-2 md:mt-0 w-full md:w-auto">
                            {r.available ? (
                              <>
                                <span className="text-sm text-zinc-500">${r.price}/yr</span>
                                <button 
                                  onClick={() => addToCart({ domain: r.domain, price: r.price, currency: r.currency || 'USD' })}
                                  className="bg-black text-white text-xs font-bold uppercase tracking-widest px-6 py-2 rounded-full hover:bg-zinc-800 transition-transform active:scale-95"
                                >
                                  Add to Cart
                                </button>
                              </>
                            ) : (
                               <span className="text-xs font-bold uppercase tracking-widest text-zinc-300 px-6 py-2">
                                 Taken
                               </span>
                            )}
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          )}
        </div>
      </main>
      
      <footer className="p-8 text-center text-zinc-300 text-[10px] uppercase tracking-widest">
         Pose & Poise &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}

export default function DomainSearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-200" />
      </div>
    }>
      <DomainSearchContent />
    </Suspense>
  );
}
