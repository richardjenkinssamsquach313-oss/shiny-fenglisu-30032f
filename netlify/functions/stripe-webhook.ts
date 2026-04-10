import { Handler } from '@netlify/functions';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-01-27.acacia',
});

export const handler: Handler = async (req) => {
  const sig = req.headers['stripe-signature'] as string;

  if (!sig) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing signature' }),
    };
  }

  try {
    const event = stripe.webhooks.constructEvent(
      req.body as string,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    let userId: string;
    let credits: number;
    let plan: string;

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        userId = session.metadata?.userId || '';
        credits = parseInt(session.metadata?.credits || '0');
        plan = session.metadata?.plan || 'free';

        // Here you would update the user's credits in your database
        // Example: await updateUserIdleCredits(userId, credits, plan);
        
        console.log(`Payment successful for user ${userId}. Added ${credits} credits. Plan: ${plan}`);
        break;

      case 'invoice.paid':
        const invoice = event.data.object as Stripe.Invoice;
        userId = invoice.subscription_details?.metadata?.userId || '';
        
        // Handle subscription payment
        // Example: await addMonthlyCredits(userId);
        
        console.log(`Invoice paid for user ${userId}`);
        break;

      case 'customer.subscription.deleted':
        const subscription = event.data.object as Stripe.Subscription;
        userId = subscription.metadata?.userId || '';
        
        // Handle subscription cancellation
        // Example: await downgradeToFreePlan(userId);
        
        console.log(`Subscription cancelled for user ${userId}`);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ received: true }),
    };

  } catch (error) {
    console.error('Webhook error:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Webhook signature verification failed' 
      }),
    };
  }
};