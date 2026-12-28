import Stripe from 'stripe';
import type { RequestHandler } from './$types';
import { config } from '#lib/server/config.ts';
import { logger } from '#lib/server/log.ts';
import { handleEvent } from '#lib/server/webhook.ts';

const log = logger('stripe');
// Checking a signature needs no account, only the signing secret.
const verifier = new Stripe('sk_test_signature_check_only');

export const POST: RequestHandler = async ({ request }) => {
	const { stripe } = config();
	if (!stripe.webhookSecret) return Response.json({ error: 'No webhook signing secret is configured.' }, { status: 503 });
	let event: Stripe.Event;
	try {
		event = verifier.webhooks.constructEvent(await request.text(), request.headers.get('stripe-signature') ?? '', stripe.webhookSecret);
	} catch {
		log.warn('webhook with a wrong signature refused');
		return Response.json({ error: 'The signature is not valid.' }, { status: 400 });
	}
	if (event.livemode !== /_live_/.test(stripe.secretKey)) {
		log.warn('webhook of the other Stripe mode ignored', { type: event.type, livemode: event.livemode });
		return Response.json({ received: true, ignored: 'mode' });
	}
	try {
		return Response.json({ received: true, result: await handleEvent(event) });
	} catch {
		// Logged and stored by handleEvent. Stripe sends the event again.
		return Response.json({ error: 'Processing failed.' }, { status: 500 });
	}
};
