
import { NextResponse } from 'next/server';
import { Vercel } from '@vercel/sdk';

// ... existing imports

export async function POST(req: Request) {
  const { domains } = await req.json();

  if (!domains || !Array.isArray(domains) || domains.length === 0) {
    return NextResponse.json({ error: 'Domains array is required' }, { status: 400 });
  }

  // Check Token
  const teamId = process.env.VERCEL_TEAM_ID;
  const vercel = new Vercel({
    bearerToken: process.env.VERCEL_API_TOKEN || '',
  });

  if (!process.env.VERCEL_API_TOKEN) {
      // Mock data
      return NextResponse.json({
          results: domains.map(d => ({
              domain: d,
              available: Math.random() > 0.3,
              price: 12,
              currency: 'USD'
          }))
      });
  }

  try {
      // Limit to 30 to be safe
      const domainsToCheck = domains.slice(0, 30);

      const availabilityResult = await vercel.domainsRegistrar.getBulkAvailability({
          teamId: teamId,
          requestBody: { domains: domainsToCheck },
      });

      const availabilityMap = new Map();
      if (availabilityResult && availabilityResult.results) {
          for (const r of availabilityResult.results) {
              availabilityMap.set(r.domain, r.available);
          }
      }

      // Get Prices (Parallel)
      // Note: In a real bulk scenario we might want to optimize this or only get prices for available ones
      // For now, we'll fetch prices for available ones only
      const results = await Promise.all(domainsToCheck.map(async (d) => {
          const isAvailable = availabilityMap.get(d) ?? false;
          let price = 0;
          let currency = 'USD';

          if (isAvailable) {
             try {
                 const priceData = await vercel.domainsRegistrar.getDomainPrice({
                     domain: d,
                     teamId: teamId,
                 });
                 price = Number(priceData.purchasePrice) || 0;
             } catch (e) {
                 price = d.endsWith('.studio') || d.endsWith('.agency') ? 24 : 12; // Fallback
             }
          }

          return {
              domain: d,
              available: isAvailable,
              price,
              currency
          };
      }));

      return NextResponse.json({ results });

  } catch (err) {
      console.error("Bulk check error", err);
      return NextResponse.json({ error: "Failed to check domains" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const domain = searchParams.get('domain');

  if (!domain) {
    return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
  }

  // Check Token
  const hasToken = !!process.env.VERCEL_API_TOKEN;
  const teamId = process.env.VERCEL_TEAM_ID;
  
  console.log(`[Domain Check] Token Present: ${hasToken}, Team ID: ${teamId || 'Not Set'}, Querying: ${domain}`);
  
  if (!process.env.VERCEL_API_TOKEN) {
      console.warn("VERCEL_API_TOKEN not found, returning mock data");
      // Fallback mock data if no token
      return NextResponse.json({
          results: [{
              domain: domain,
              available: Math.random() > 0.5,
              price: 12,
              currency: 'USD'
          }]
      });
  }

  const vercel = new Vercel({
    bearerToken: process.env.VERCEL_API_TOKEN,
  });

  try {
    // 1. Generate variations
    const baseName = domain.split('.')[0].toLowerCase().replace(/[^a-z0-9-]/g, '');
    const tlds = ['com', 'studio', 'agency', 'model', 'fashion', 'art', 'design', 'bio', 'me', 'co'];
    
    // Ensure the user's EXACT query is included/checked first if it has a TLD
    const userHasTld = domain.includes('.');
    const domainsToCheck = userHasTld ? [domain] : [];
    
    // Add variations (deduplicating)
    tlds.forEach(tld => {
        const variant = `${baseName}.${tld}`;
        if (variant !== domain) domainsToCheck.push(variant);
    });
    
    // Cap at 10 to avoid hitting rate limits or slow responses
    const finalDomains = domainsToCheck.slice(0, 10);

    // 2. Check Availability using SDK
    const availabilityResult = await vercel.domainsRegistrar.getBulkAvailability({
      teamId: teamId,
      requestBody: {
        domains: finalDomains,
      },
    });

    const availabilityMap = new Map();
    if (availabilityResult && availabilityResult.results) {
        for (const r of availabilityResult.results) {
            availabilityMap.set(r.domain, r.available);
        }
    }

    // 3. Get Prices for Available Domains
    // We can run these in parallel
    const results = await Promise.all(finalDomains.map(async (d) => {
        const isAvailable = availabilityMap.get(d) ?? false;
        let price = 0;
        let currency = 'USD';

        if (isAvailable) {
            try {
                const priceData = await vercel.domainsRegistrar.getDomainPrice({
                    domain: d,
                    teamId: teamId,
                });
                
                // priceData can return numbers or strings for prices, convert to number
                price = Number(priceData.purchasePrice) || 0;
                
                // SDK doesn't explicitly return currency in GetDomainPriceResponseBody but it's usually USD for Vercel
                currency = 'USD'; 
            } catch (err) {
                console.error(`[Domain Price Error] Failed to get price for ${d}`, err);
                // Fallback pricing if API fails but domain is available
                // Pricing estimates
                price = d.endsWith('.studio') ? 24 : 12; 
            }
        }

        return {
            domain: d,
            available: isAvailable,
            price: price,
            currency: currency
        };
    }));

    // Sort: Available first
    const sortedResults = results.sort((a, b) => Number(b.available) - Number(a.available));

    return NextResponse.json({ results: sortedResults });

  } catch (error: any) {
    console.error('Domain Check Fatal Error:', error);
    // Determine if it's an auth error from the SDK or network
    if (error?.statusCode === 401 || error?.statusCode === 403) {
        return NextResponse.json({ error: "Invalid Vercel API Token or missing Team ID." }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || 'Failed to check domains' }, { status: 500 });
  }
}
