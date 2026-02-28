
import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover',
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const payment_intent_id = searchParams.get('payment_intent');

  if (!payment_intent_id) {
     return NextResponse.json({ error: 'Missing payment_intent_id' }, { status: 400 });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

    return NextResponse.json({
      status: paymentIntent.status,
      payment_intent_id: paymentIntent.id,
      payment_status: paymentIntent.status, // Simplification
      payment_intent_status: paymentIntent.status,
      metadata: paymentIntent.metadata,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
