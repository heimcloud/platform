import { FLOW, orderById, setOrderStatus } from './checkout.ts';
import { config } from './config.ts';
import { run, tx } from './db.ts';
import { enqueue, runJobs } from './jobs.ts';
import { mails, send } from './mail.ts';
import { memberById } from './members.ts';
import { now } from './time.ts';

/** What the workbench does to an order. Each step returns an error text or null. */
export async function advance(id: string, status: string, tracking = ''): Promise<string | null> {
	const o = orderById(id);
	if (!o || o.status === 'pending' || o.status === 'refunded') return 'This order cannot be moved.';
	if (!FLOW[o.kind].includes(status)) return 'This step does not belong to this kind of order.';
	if (o.status === status && status !== 'shipped') return null;
	const m = memberById(o.member_id)!;
	const link = `${config().siteUrl}/orders/${o.id}?key=${o.access_key}`;
	if (status === 'shipped') {
		const t = tracking.replace(/\s/g, '');
		if (!/^[A-Za-z0-9.]{8,40}$/.test(t)) return 'Enter the Swiss Post tracking number, for example 99.60.123456.12345678.';
		tx(() => {
			run('UPDATE orders SET tracking = ?, shipped_at = COALESCE(shipped_at, ?) WHERE id = ?', t, now(), id);
			setOrderStatus(id, 'shipped', t);
		});
		await send({ to: m.email, ...mails.shipped(o.id, t)(o.lang), link });
		return null;
	}
	setOrderStatus(id, status);
	if (status === 'received') {
		// The parcel is here, so the workbench time is booked now.
		enqueue('calendar.book', { order: id, from: now() }, { member: m.id, key: `calendar:${id}`, again: true });
		await send({ to: m.email, ...mails.received(o.id)(o.lang), link });
		await runJobs();
	}
	return null;
}
