import { randomBytes } from 'node:crypto';
import { emptyCart, type Cart } from '#lib/cart.ts';
import { buildManifest, createPairing, enroll, heartbeat } from './agent.ts';
import { createOrder, orderById, type Order } from './checkout.ts';
import { isDev } from './config.ts';
import { code } from './crypto.ts';
import { runJobs } from './jobs.ts';
import { registrar } from './providers/index.ts';
import { machinesOf, requestMailbox } from './provision.ts';
import { handleEvent } from './webhook.ts';

const guard = () => {
	if (!isDev()) throw new Error('Only available in the sandbox.');
};

/** Runs an order through the same webhook code as a paid Stripe Checkout. */
export async function simulatePayment(order: Order) {
	guard();
	await handleEvent({
		id: `evt_sandbox_${order.id}`, type: 'checkout.session.completed', created: Math.floor(Date.now() / 1000),
		data: { object: {
			id: `cs_sandbox_${order.id}`, metadata: { order_id: order.id }, payment_status: 'paid', amount_total: order.total,
			payment_intent: null, invoice: null, subscription: null, customer: null, customer_details: {},
			collected_information: { shipping_details: { name: 'Mia Muster', address: { line1: 'Musterstrasse 1', postal_code: '8000', city: 'Zürich', country: 'CH' } } }
		} }
	});
	await runJobs();
}

/** A public key in valid ssh-ed25519 format whose private half never existed. */
export function fakeHostKey(host: string): string {
	const type = Buffer.from('ssh-ed25519');
	const len = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
	return `ssh-ed25519 ${Buffer.concat([len(type.length), type, len(32), randomBytes(32)]).toString('base64')} root@${host}`;
}
export function enrollFake(memberId: string, label: string, hostname: string) {
	guard();
	const r = enroll({ pairing_token: createPairing(memberId, label), hostname, ssh_host_public_key: fakeHostKey(hostname), neo_version: 'sandbox', plugin_prefix: '' });
	if (!r.ok) throw new Error(r.error);
	return r;
}

/** One member with a kit, every club service, a domain, a mailbox and two Neo servers. */
export async function createTestBundle() {
	guard();
	const tag = code(4).toLowerCase();
	let domain = '';
	for (let i = 0; !domain; i++) {
		const [a] = await registrar().check([`familie-${tag}${i || ''}.ch`]);
		if (a.status === 'free') domain = a.domain;
	}
	const cart: Cart = { ...emptyCart(), hardware: { base: 'zimaboard', storage: 'nvme1', mount: 'desk' }, plans: ['streamproxy-year', 'llm-month', 'vpn-year', 'backup-1000', 'mail-year'], domains: [domain] };
	const { order, member } = await createOrder(cart, { email: `test-${tag}@example.org`, name: `Test ${tag.toUpperCase()}`, lang: 'de' });
	await simulatePayment(order);
	enrollFake(member.id, 'Home NAS', `home-${tag}`);
	enrollFake(member.id, 'Parents Box', `parents-${tag}`);
	requestMailbox(member.id, 'hallo', domain);
	await runJobs();
	for (const m of machinesOf(member.id)) {
		const man = buildManifest(m);
		heartbeat(m, { applied_hash: man.config_hash, status: 'ok', neo_version: 'sandbox', applied_services: Object.entries(man.services).filter(([, s]) => s.enabled).map(([n]) => n) });
	}
	return { memberId: member.id, orderId: orderById(order.id)!.id, email: member.email };
}
