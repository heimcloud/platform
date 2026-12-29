import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { priceCart } from '#lib/cart.ts';
import { CheckoutError, checkoutOpen, createOrder, deferredYearly, openCheckout, stripe } from '#lib/server/checkout.ts';
import { isDev } from '#lib/server/config.ts';
import { simulatePayment } from '#lib/server/dev.ts';
import { allow, clearCart, client, readCart, text, writeCart } from '#lib/server/http.ts';
import { validEmail } from '#lib/server/members.ts';

export const load: PageServerLoad = ({ cookies, locals }) => {
	const cart = readCart(cookies);
	const { lines } = priceCart(cart);
	return {
		lines, existingDomain: cart.existingDomain, kit: !!cart.hardware, ships: !!(cart.hardware || cart.flash), mixed: deferredYearly(lines).length > 0,
		email: locals.member?.email ?? '', name: locals.member?.name ?? '', open: checkoutOpen(), stripe: !!stripe()
	};
};

export const actions: Actions = {
	remove: async ({ request, cookies }) => {
		const sku = text(await request.formData(), 'sku');
		const c = readCart(cookies);
		if (sku === 'hw-restore' && c.hardware) delete c.hardware.restore;
		else if (sku === 'flash-restore' && c.flash) delete c.flash.restore;
		else if (/^(hw|storage2?|ship)-/.test(sku)) delete c.hardware;
		if (sku === 'flash-service') delete c.flash;
		if (sku === 'existing-domain') delete c.existingDomain;
		if (sku.startsWith('topup-')) delete c.topup;
		c.plans = c.plans.filter((p) => p !== sku);
		c.domains = c.domains.filter((d) => `domain-${d}` !== sku);
		c.renewals = c.renewals.filter((d) => `renew-${d}` !== sku);
		writeCart(cookies, c);
		redirect(303, '/checkout');
	},
	pay: async (event) => {
		const { request, cookies, locals } = event;
		const f = await request.formData();
		const email = validEmail(text(f, 'email'));
		const name = text(f, 'name', 120);
		const back = (reason: string, detail = '') => fail(400, { reason, detail, email: text(f, 'email'), name });
		if (!email) return back('email');
		if (!f.get('agree')) return back('agree');
		if (!allow(`pay:${client(event)}`, 40, 600)) return back('stripe_failed');
		let to: string;
		const simulate = isDev() && f.get('simulate') === '1';
		try {
			if (!checkoutOpen() || (!simulate && !stripe())) return back('stripe_missing');
			const { order, member } = await createOrder(readCart(cookies), { email, name, lang: locals.lang });
			if (simulate) {
				await simulatePayment(order);
				to = `/orders/${order.id}?key=${order.access_key}&paid=1`;
			} else to = await openCheckout(order, member);
		} catch (e) {
			if (e instanceof CheckoutError) return back(e.reason, e.detail);
			throw e;
		}
		if (simulate) {
			clearCart(cookies);
			redirect(303, to);
		}
		// The cart stays until the order is paid, so "back" in Stripe loses nothing.
		redirect(303, to, { external: ['https://checkout.stripe.com', new URL(to).origin] });
	}
};
