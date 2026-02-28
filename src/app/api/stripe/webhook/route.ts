import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { Vercel } from '@vercel/sdk';
import { createClient } from '@supabase/supabase-js';


// Initialize Clients
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover', // Update to match your Stripe version
});

const vercel = new Vercel({
  bearerToken: process.env.VERCEL_API_TOKEN,
});

// Admin Supabase Client (Bypass RLS)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Stripe Webhook

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get('stripe-signature') as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    // 1. Extract Metadata
    const userId = session.metadata?.userId;
    const userEmail = session.metadata?.userEmail;
    const domainsStr = session.metadata?.domains; // "example.com"
    
    // logDebug removed

    if (userId && domainsStr) {
      // Record Payment
      const { error: payError } = await supabaseAdmin.from('payments').insert({
          user_id: userId,
          stripe_payment_id: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id,
          stripe_session_id: session.id,
          amount: session.amount_total,
          currency: session.currency,
          status: session.payment_status,
          type: 'domain_purchase',
          metadata: session
      });
      if (payError) console.error("Failed to record payment:", payError);

      const domains = domainsStr.split(',').map((d) => d.trim()).filter(Boolean);
      const teamId = process.env.VERCEL_TEAM_ID;
      const projectId = process.env.VERCEL_PROJECT_ID || 'pose-poise-g3'; // Fallback or Env

      for (const domain of domains) {
        console.log(`Processing domain: ${domain} for user: ${userId}`);
        
        try {
          // 2. Provision Domain via Vercel
          // A. Purchase (Live)
          // A. Purchase (Live)
          console.log(`[Webhook] Attempting to buy domain: ${domain}`);
          
          let buyResult;
          // MOCK FOR DEV/TESTING
          const isTestMode = process.env.NODE_ENV !== 'production' || domain.includes('test') || domain.includes('example');
          
          if (isTestMode) {
              console.log(`[Webhook] TEST MODE: Simulating Vercel purchase for consisting of ${domain}`);
              buyResult = { created: true, mock: true };
          } else {
              buyResult = await vercel.domainsRegistrar.buySingleDomain({
                 teamId,
                 domain: domain,
                 requestBody: {
                     autoRenew: true,
                     years: 1,
                     expectedPrice: 25,
                     contactInformation: {
                         firstName: 'Pose',
                         lastName: 'User',
                         email: userEmail || 'support@poseandpoise.com',
                         phone: '+15555555555',
                         address1: '123 Fashion Ave',
                         city: 'New York',
                         state: 'NY',
                         zip: '10001',
                         country: 'US'
                     }
                 }
              });
          }
          console.log(`[Webhook] Bought domain ${domain}:`, buyResult);
         
          // B. Add to Project (Link it)
          // Ensure we have a project ID to link to.
          if (projectId) {
              if (isTestMode) {
                  console.log(`[Webhook] TEST MODE: Simulating adding ${domain} to project`);
              } else {
                  const addResult = await vercel.projects.addProjectDomain({
                      idOrName: projectId,
                      teamId,
                      requestBody: {
                          name: domain,
                          // gitBranch: 'main', // Optional: Redirect to specific branch?
                      }
                  });
                  console.log(`Linked domain ${domain} to project:`, addResult);
              }
          } else {
              console.warn("Skipping project linking: VERCEL_PROJECT_ID not set");
          }

          // 2.5 Record Domain in Domains Table
          const { error: domainError } = await supabaseAdmin.from('domains').insert({
              user_id: userId,
              domain: domain,
              provider: 'vercel',
              status: 'active',
              is_primary: true, // TODO: Check if first domain?
              auto_renew: true
          });
          if (domainError) console.error("Failed to record domain:", domainError);

          // 3. Update Supabase Portfolio
          // Set this as the active custom domain
          const { error: dbError } = await supabaseAdmin
            .from('portfolios')
            .update({
              custom_domain: domain,
              is_domain_active: true,
              updated_at: new Date().toISOString(),
            })
            .eq('uid', userId);

          if (dbError) {
             console.error("Failed to update portfolio in DB", dbError);
          } else {
             console.log(`Updated portfolio for user ${userId} with domain ${domain}`);
          }

        } catch (error: any) {
          console.error(`Failed to provision domain ${domain}:`, error);
          // TODO: Send failed email to admin?
        }
      }
    }
  } // End of checkout.session.completed block

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    // 1. Extract Metadata
    const userId = paymentIntent.metadata?.userId;
    const domainsStr = paymentIntent.metadata?.domains;

    if (userId && domainsStr) {
      const domains = domainsStr.split(',').map((d) => d.trim()).filter(Boolean);
      const teamId = process.env.VERCEL_TEAM_ID;
      const projectId = process.env.VERCEL_PROJECT_ID || 'pose-poise-g3';

      for (const domain of domains) {
        console.log(`[Webhook: PaymentIntent] Processing domain: ${domain} for user: ${userId}`);
        
        try {
          // A. Purchase
          console.log(`[Webhook] Attempting to buy domain: ${domain}`);
          let buyResult;
          
          // MOCK FOR DEV/TESTING
          // If in dev or using a test domain, skip the real Vercel charge
          const isTestMode = process.env.NODE_ENV !== 'production' || domain.includes('test') || domain.includes('example');
          
          if (isTestMode) {
              console.log(`[Webhook] TEST MODE: Simulating Vercel purchase for consisting of ${domain}`);
              buyResult = { created: true, mock: true };
          } else {
              // REAL PRODUCTION BUY
              buyResult = await vercel.domainsRegistrar.buySingleDomain({
                 teamId,
                 domain: domain,
                 requestBody: {
                     autoRenew: true,
                     years: 1,
                     expectedPrice: 25,
                     contactInformation: {
                        firstName: 'Pose',
                        lastName: 'User',
                        email: 'support@poseandpoise.com', // In real app, fetch from user profile
                        phone: '+15555555555',
                        address1: '123 Fashion Ave',
                        city: 'New York',
                        state: 'NY',
                        zip: '10001',
                        country: 'US'
                     }
                 }
              });
          }
          console.log(`[Webhook] Bought domain ${domain}:`, buyResult);
         
          // B. Add to Project
          if (projectId) {
              if (isTestMode) {
                  console.log(`[Webhook] TEST MODE: Simulating adding ${domain} to project`);
              } else {
                  const addResult = await vercel.projects.addProjectDomain({
                      idOrName: projectId,
                      teamId,
                      requestBody: {
                          name: domain,
                      }
                  });
                  console.log(`Linked domain ${domain} to project:`, addResult);
              }
          }

                  // 3. Update Supabase Portfolio
                  // Fetch current settings first to append
                  const { data: currentPortfolio } = await supabaseAdmin
                      .from('portfolios')
                      .select('settings')
                      .eq('uid', userId)
                      .single();
                  
                  const currentSettings = currentPortfolio?.settings || {};
                  const purchasedDomains = currentSettings.purchasedDomains || [];
                  
                  // Check if already exists to prevent duplicates
                  if (!purchasedDomains.some((d: any) => d.domain === domain)) {
                      purchasedDomains.push({
                          domain,
                          date: new Date().toISOString(),
                          provider: 'vercel'
                      });
                  }
                  
                  const { error: dbError } = await supabaseAdmin
                      .from('portfolios')
                      .update({
                          custom_domain: domain,
                          is_domain_active: true,
                          settings: { ...currentSettings, purchasedDomains },
                          updated_at: new Date().toISOString(),
                      })
                      .eq('uid', userId);

          if (dbError) {
             console.error("Failed to update portfolio in DB", dbError);
          } else {
             console.log(`Updated portfolio for user ${userId} with domain ${domain}`);
          }

        } catch (error: any) {
          console.error(`Failed to provision domain ${domain}:`, error);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
