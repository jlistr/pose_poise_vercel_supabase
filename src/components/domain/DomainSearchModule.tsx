
'use client';

import React, { useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { getProfile, getShootsForPortfolio } from '@/lib/data-supabase';
import { toast } from 'sonner';
import { Search, Sparkles, Loader2, Square } from 'lucide-react';
import { BrandIcon } from '@/components/ui/BrandIcon';

  // ... imports

  // Suggestion Layers
  type SuggestionLayer = {
      title: string;
      cta: string;
      domains: string[];
      results?: any[];
  };

  export const DomainSearchModule = () => {
    const { user } = useAuth();
    const { addToCart } = useCart();
    const [domain, setDomain] = useState('');
    const [results, setResults] = useState<{domain: string, available: boolean, price: number, currency?: string}[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    
    // Stratified Suggestions State
    const [layers, setLayers] = useState<SuggestionLayer[]>([]);
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [profileLoaded, setProfileLoaded] = useState(false); // prevent double trigger

    // Check availability helper
    const checkAvailability = async (domains: string[]) => {
        try {
            const res = await fetch('/api/domain/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domains })
            });
            const data = await res.json();
            return data.results || [];
        } catch (e) {
            console.error("Check failed", e);
            return [];
        }
    };

    // Auto-Run Layer 1 on Mount
    React.useEffect(() => {
        if (!user || profileLoaded) return;
        
        const initLayer1 = async () => {
             setProfileLoaded(true);
             setIsSuggesting(true);
             try {
                 const { data } = await getProfile({ uid: user.id });
                 const profile = data.profiles[0];
                 if (!profile || !profile.name) {
                     setIsSuggesting(false);
                     return;
                 }

                 // Generate Layer 1: Professional
                 const cleanName = profile.name.replace(/\s+/g, '');
                 const candidates = [
                     `${cleanName}.com`,
                     `${cleanName}.me`,
                     `${cleanName}.pro`
                 ];

                 const results = await checkAvailability(candidates);
                 
                 setLayers(prev => [
                     {
                         title: "The Professional",
                         cta: `Professionalize your brand with ${profile.name.split(' ')[0]}.com`,
                         domains: candidates,
                         results: results
                     }
                 ]);

                 // If Primary (.com) is taken, trigger subsequent layers?
                 // Or just let user click? User prompt implies "Ask Ai For Ideas to follow", so maybe manual trigger for deeper layers.
                 // But "Logic: If the legal name is taken... fallback to existing social" suggests auto.
                 // Let's auto-generate all layers but maybe prioritize display? 
                 // Actually, let's generate ALL layers now for a complete "Suggestions" view.

                 // Layer 2: Social
                 const socialCandidates: string[] = [];
                 if (profile.instagram) {
                     const handle = profile.instagram.replace('@', '').trim();
                     if (handle) {
                        socialCandidates.push(`${handle}.link`, `${handle}.art`, `${handle}.studio`, `${handle}.design`, `${handle}.fashion`);
                     }
                 }
                 
                 // Layer 3: Industry
                 const industryCandidates = [
                     `${cleanName}.model`,
                     `${cleanName}.fashion`,
                     `${cleanName}.studio`,
                     `${cleanName}.agency`,
                     `${profile.name.split(' ')[0]}Bookings.com`, // "JanaElise.booking" - .booking is not standard available usually, use .com variant or just check
                 ];
                 // Note: .booking GTLD exists but might be premium/restricted. Let's try it + fallback.
                 if (!industryCandidates.includes(`${cleanName}.booking`)) industryCandidates.push(`${cleanName}.booking`);


                 // Run checks for other layers effectively in parallel or sequence
                 const socialResults = socialCandidates.length > 0 ? await checkAvailability(socialCandidates) : [];
                 const industryResults = await checkAvailability(industryCandidates);

                 setLayers(prev => [
                     prev[0], // Keep Layer 1
                     {
                         title: "The Social",
                         cta: `Match your portfolio to your Instagram: ${(profile.instagram || 'Handle').replace('@','')}.link`,
                         domains: socialCandidates,
                         results: socialResults
                     },
                     {
                         title: "The Industry",
                         cta: `Looking for more bookings? Try ${profile.name.split(' ')[0]}.booking`,
                         domains: industryCandidates,
                         results: industryResults
                     }
                 ]);

             } catch (err) {
                 console.error("Auto-suggest failed", err);
             } finally {
                 setIsSuggesting(false);
             }
        };

        const timer = setTimeout(initLayer1, 500); // Small delay to allow fade-in
        return () => clearTimeout(timer);
    }, [user, profileLoaded]); // Run once when user is ready

    const handleSearch = async (query: string = domain) => {
        if (!query.trim()) return;
        setLoading(true);
        setHasSearched(true);
        setResults([]);
        try {
            // Use GET for single search with variations
            const res = await fetch(`/api/domain/check?domain=${query}`);
            const data = await res.json();
            setResults(data.results || []);
        } catch (err) {
            toast.error("Search failed");
        } finally {
            setLoading(false);
        }
    };

    return (
      <div className="space-y-8 pb-12">
        <div className="space-y-4 text-center animate-in slide-in-from-top-4">
           <BrandIcon size={32} className="mx-auto mb-4" />
           <h3 className="text-3xl font-serif">Find your perfect domain</h3>
           <p className="text-zinc-500 font-light text-sm max-w-md mx-auto">
             Secure a custom domain to professionalize your portfolio.
           </p>
        </div>
  
        {/* Main Search Input */}
        <div className="relative group max-w-md mx-auto z-10">
          <input
            type="text"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(domain)}
            placeholder="yourname.com"
            className="w-full bg-transparent border-b border-zinc-200 text-center text-xl font-serif py-3 focus:outline-none focus:border-black transition-colors placeholder:text-zinc-200"
          />
          <button
             onClick={() => handleSearch(domain)}
             disabled={loading || !domain}
             className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-black disabled:opacity-0 transition-all"
          >
             {loading ? <Loader2 className="animate-spin w-4 h-4" /> : 'Search'}
          </button>
        </div>
  
        {/* Manual Search Results */}
        {!loading && hasSearched && results.length > 0 && (
           <div className="max-w-xl mx-auto space-y-2 animate-in slide-in-from-bottom-4 fade-in duration-500 mb-12">
              <p className="text-[10px] uppercase font-bold text-zinc-300 tracking-widest text-center mb-4">Search Results</p>
              <div className="rounded-xl border border-zinc-100 overflow-hidden divide-y divide-zinc-100">
                 {results.map((r) => (
                    <DomainRow key={r.domain} data={r} onAdd={addToCart} />
                 ))}
              </div>
           </div>
        )}

        {/* Stratified Suggestions Layers */}
        {layers.length > 0 && (
            <div className="space-y-8 mt-12 max-w-2xl mx-auto border-t border-zinc-50 pt-12">
                {layers.map((layer, i) => (
                    <div key={i} className="space-y-4 animate-in fade-in slide-in-from-bottom-8" style={{ animationDelay: `${i * 150}ms` }}>
                        <div className="text-center space-y-1"> 
                            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 bg-indigo-50 px-3 py-1 rounded-full">{layer.title}</span>
                            <p className="text-lg font-serif italic text-zinc-600">
                                "{layer.cta}"
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-2">
                             {layer.results && layer.results.length > 0 ? (
                                layer.results.map((r) => (
                                    <DomainRow key={r.domain} data={r} onAdd={addToCart} variant="minimal" />
                                ))
                             ) : (
                                <div className="text-center py-4 text-zinc-300 text-xs">Generating...</div>
                             )}
                        </div>
                    </div>
                ))}
            </div>
        )}

        {isSuggesting && layers.length === 0 && (
             <div className="flex flex-col items-center justify-center space-y-2 text-zinc-400 py-12">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Consulting Brand Expert...</span>
             </div>
        )}
      </div>
    );
  };

  const DomainRow = ({ data: r, onAdd, variant = 'default' }: { data: any, onAdd: any, variant?: 'default' | 'minimal' }) => (
      <div className={`flex items-center justify-between transition-colors ${variant === 'minimal' ? 'p-3 bg-zinc-50/50 hover:bg-white border border-transparent hover:border-zinc-100 rounded-lg' : 'p-4 hover:bg-zinc-50 bg-white'}`}>
        <span className={`font-serif ${r.available ? 'text-black' : 'text-zinc-300 decoration-zinc-300 line-through'} ${variant === 'minimal' ? 'text-base' : 'text-lg'}`}>
            {r.domain}
        </span>
        <div className="flex items-center gap-4">
            {r.available ? (
                <>
                <span className="text-xs text-zinc-500">${r.price}/yr</span>
                <button 
                    onClick={() => {
                        onAdd({ domain: r.domain, price: r.price, currency: r.currency || 'USD' });
                        toast.success(`Added ${r.domain} to hub`);
                    }}
                    className="text-[10px] font-bold uppercase text-black hover:bg-black hover:text-white px-3 py-1 rounded-full border border-black transition-all"
                >
                    Add
                </button>
                </>
            ) : (
                <span className="text-[10px] font-bold uppercase text-zinc-300">Taken</span>
            )}
        </div>
    </div>
  );
