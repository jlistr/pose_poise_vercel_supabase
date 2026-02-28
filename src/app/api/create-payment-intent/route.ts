
import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover',
});

const calculateOrderAmount = (items: any[]) => {
  // Calculate total amount in cents
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return Math.round(total * 100);
};

export async function POST(req: Request) {
  try {
    const { items, userEmail, userId } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items in cart' }, { status: 400 });
    }

    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: calculateOrderAmount(items),
      currency: 'usd',
      // In the latest version of the API, specifying the `automatic_payment_methods` parameter is optional because Stripe enables its functionality by default.
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        userId,
        userEmail,
        domains: items.map((i: any) => i.domain).join(', '),
      },
      // receipt_email: userEmail, // Commented out to prevent Stripe Link from aggressively flagging mock emails during test
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error: any) {
    console.error('Error creating PaymentIntent:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
