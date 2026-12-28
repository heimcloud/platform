/** Labels of the admin area. It is English only; the books use the Swiss German terms. */
export const STATUS: Record<string, string> = {
	pending: 'Unpaid', paid: 'Paid, order parts', parts_ordered: 'Parts ordered', assembling: 'Assembling and testing', awaiting_parcel: 'Waiting for parcel',
	received: 'Parcel received', flashing: 'Flashing Neo', shipped: 'Shipped', completed: 'Completed', refunded: 'Refunded', cancelled: 'Cancelled'
};
export const NEXT: Record<string, string> = { parts_ordered: 'Parts ordered', assembling: 'Start assembling', received: 'Parcel Received', flashing: 'Start flashing', completed: 'Mark as completed' };
export const KIND: Record<string, string> = { kit: 'Box', 'mail-in': 'Mail-in', digital: 'Services' };
export const JOB: Record<string, string> = {
	'domain.register': 'Register domain', 'domain.renew': 'Renew domain', 'dns.sync': 'Set DNS records', 'edge.sync': 'Set up tunnel', 'edge.remove': 'Remove tunnel', 'vpn.provision': 'Set up AirVPN',
	'backup.provision': 'Set up backup', 'backup.delete': 'Delete backup', 'mail.provision': 'Create mailbox', 'calendar.book': 'Book workbench time', 'stripe.renewals': 'Set yearly renewal', 'admin.note': 'Note'
};
const f = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const when = (iso: string | null | undefined) => (iso ? f.format(new Date(iso)) : '–');
export const day = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '–');
