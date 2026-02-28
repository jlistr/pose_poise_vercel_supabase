'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPortfolio, getShootsForPortfolio, getProfile, getProfileByInstagram, getProfileByUsername } from '@/lib/data-supabase';
import { PortfolioRenderer, PortfolioSettings } from '@/components/portfolio/PortfolioRenderer';
import { Shoot, Profile } from '@/types';
import { BrandIcon } from '@/components/ui/BrandIcon';

export function PublicPreviewClient({ 
    initialParams 
}: { 
    initialParams?: { [key: string]: string | string[] | undefined } 
}) {
  const [shoots, setShoots] = useState<Shoot[]>([]);
  const [settings, setSettings] = useState<PortfolioSettings | null>(null);
  const [profile, setProfile] = useState<Profile | undefined>(undefined);
  const [portfolioName, setPortfolioName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Also hook into browser params just in case of manual override not via rewrite
  const browserParams = useSearchParams();

  useEffect(() => {
    const fetchData = async () => {
      // 1. Params from Server Rewrite (highest priority for "invisible" params like domain rewrite)
      let userId = initialParams?.userid as string;
      let portfolioId = initialParams?.portfolioid as string;
      let username = initialParams?.username as string;
      let domain = initialParams?.domain as string;
      
      // 2. Browser Params (overrides if present)
      if (browserParams) {
          if (browserParams.get('userid')) userId = browserParams.get('userid')!;
          if (browserParams.get('portfolioid')) portfolioId = browserParams.get('portfolioid')!;
          if (browserParams.get('username')) username = browserParams.get('username')!;
          // domain usually not in browser params for custom domain, but good to check
          if (browserParams.get('domain')) domain = browserParams.get('domain')!;
      }

      // 3. Fallback: Hostname Check (for localhost subdomains)
      if (!username && !userId && !portfolioId && !domain) {
          const hostname = window.location.hostname;
          const isLocalhost = hostname.includes('localhost');
          
          if (isLocalhost) {
            const parts = hostname.split('.');
            if (parts.length > 1 && parts[0] !== 'localhost') {
                username = parts[0];
            }
          }
           // Production subdomain check handled by middleware rewrite usually, so no need for else block here
           // unless middleware failed.
      }

      console.log(`[Public Preview] Resolved Params:`, { userId, portfolioId, username, domain });

      if (!userId && !portfolioId && !username && !domain) {
        setError('Missing parameters');
        setLoading(false);
        return;
      }

      try {
        let dcUid = userId;
        let dcPortId = portfolioId;
        
        // Resolve Username to UID if needed
        if (!dcUid && !dcPortId && username) {
            // Priority: Lookup by direct username match first (covers subdomain cases like 'mgollinger')
            // Then fallback to Instagram handle if needed (legacy behavior)
            let userRes = await getProfileByUsername({ username });
            
            if (userRes.data.profiles.length === 0) {
                 // Fallback
                 console.log(`[Public Preview] Username '${username}' not found in username col, trying Instagram handle...`);
                 userRes = await getProfileByInstagram({ handle: username });
            }

            if (userRes.data.profiles.length > 0) {
                dcUid = userRes.data.profiles[0].uid;
            } else {
                 throw new Error("User not found: " + username);
            }
        }
        
        if (domain) {
             const portRes = await getPortfolio({ customDomain: domain });
             if (portRes.data.portfolios.length > 0) {
                 dcUid = portRes.data.portfolios[0].uid;
                 console.log(`Resolved domain ${domain} to UID ${dcUid}`);
             } else {
                 throw new Error(`Domain ${domain} not connected to any portfolio.`);
             }
        }

        if (!dcUid && !dcPortId) throw new Error("No ID provided for lookup");
        
        const portQuery = dcPortId ? { id: dcPortId } : { uid: dcUid! };
        const portfolioRes = await getPortfolio(portQuery);
        
        // Graceful handling: If portfolio record is missing (legacy user), just use defaults
        // instead of throwing "Portfolio not found".
        let resolvedUid = dcUid;
        
        if (portfolioRes.data.portfolios.length > 0) {
            const p = portfolioRes.data.portfolios[0];
            resolvedUid = p.uid; // Should match dcUid if querying by UID
            
            if (p.settings) {
                try {
                    setSettings(JSON.parse(p.settings));
                } catch (e) { console.error("Settings parse error", e); }
            }
        } else {
             console.warn("Portfolio record not found, falling back to default settings.");
             // If we have a dcUid, we assume that's the user. 
             // If we queried by PortfolioID and failed, then it's truly not found.
             if (dcPortId && !dcUid) {
                 throw new Error("Portfolio ID invalid.");
             }
        }
        
        // Ensuring resolvedUid is set (it should be equal to dcUid at this point)
        if (!resolvedUid) resolvedUid = dcUid!;

        const [shootsRes, profileRes] = await Promise.all([
             getShootsForPortfolio({ uid: resolvedUid }),
             getProfile({ uid: resolvedUid })
        ]);

        if (shootsRes.data.shoots.length > 0) {
             setShoots(shootsRes.data.shoots as any);
        }

        if (profileRes.data.profiles.length > 0) {
            const prof = profileRes.data.profiles[0];
            setProfile(prof as any);
            setPortfolioName(prof.name);
        } else {
             setPortfolioName("Professional Portfolio");
        }

      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Failed to load portfolio');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [initialParams, browserParams]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-serif text-2xl animate-pulse">
         <div className="text-center">
            <BrandIcon size={48} className="mx-auto mb-6 opacity-20" />
            <p className="tracking-widest text-xs uppercase font-bold text-zinc-400">Loading Preview...</p>
         </div>
      </div>
    );
  }

  if (error || (!shoots.length && !settings)) {
    return (
      <div className="min-h-screen flex items-center justify-center font-serif text-2xl text-zinc-400">
         {error || 'Not Found'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white pb-24">
       <div className="text-center pt-12 mb-8">
          <BrandIcon size={32} className="mx-auto mb-4" />
          {portfolioName && (
             <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">{portfolioName}</p>
          )}

          {profile?.instagram && (
             <a 
               href={`https://instagram.com/${profile.instagram.replace('@', '')}`}
               target="_blank"
               rel="noopener noreferrer"
               className="mt-6 inline-flex items-center space-x-2 px-8 py-3 bg-black text-white rounded-full text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-zinc-800 transition-all active:scale-95 shadow-lg shadow-black/5"
             >
               <span>Inquire for Collaborations</span>
             </a>
          )}
       </div>
       <div className="px-8">
          <PortfolioRenderer
             shoots={shoots}
             settings={settings || { layout: 'grid', showHero: true, groupByCollection: false }}
             isPublicView={true}
             profile={profile}
          />
       </div>
    </div>
  );
}
