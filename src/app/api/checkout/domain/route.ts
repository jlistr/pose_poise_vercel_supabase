
import { NextResponse } from 'next/server';
import Stripe from 'stripe';

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover', // Use latest supported API version
});

export async function POST(req: Request) {
  try {
    const { items, userId, userEmail } = await req.json();

    if (!items || !Array.isArray(items) || items.length === 0 || !userId) {
      return NextResponse.json({ error: 'Missing required items or user ID' }, { status: 400 });
    }

    // Convert cart items to Stripe line items
    const line_items = items.map((item: any) => ({
      price_data: {
        currency: 'usd', // Assuming USD for now, could be dynamic based on item.currency
        product_data: {
          name: `Domain Registration: ${item.domain}`,
          description: '1 Year Registration',
        },
        unit_amount: Math.round(item.price * 100), // Convert to cents
      },
      quantity: 1,
    }));

    // Create Metadata string
    const domainList = items.map((i: any) => i.domain).join(', ');

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: line_items,
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard?domain_success=true&domains=${encodeURIComponent(domainList)}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/domain-search?canceled=true`,
      metadata: {
        type: 'domain_registration_bulk',
        domains: domainList, // Comma separated list
        userId,
        userEmail
      },
      customer_email: userEmail, // Pre-fill email
      phone_number_collection: {
        enabled: true,
      },
      billing_address_collection: 'required',
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error('Stripe Checkout Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
