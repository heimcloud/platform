import type { PageServerLoad } from './$types';
import { all } from '#lib/server/db.ts';

export const load: PageServerLoad = ({ url }) => {
	const everything = url.searchParams.has('all');
	return {
		everything,
		orders: all<{ id: string; status: string; kind: string; total: number; at: string; email: string; name: string; tracking: string | null }>(
			`SELECT o.id, o.status, o.kind, o.total, COALESCE(o.paid_at, o.created_at) AS at, o.tracking, m.email, m.name FROM orders o JOIN members m ON m.id = o.member_id
			 WHERE ${everything ? '1=1' : "o.status NOT IN ('pending','completed','refunded','cancelled')"} ORDER BY at DESC LIMIT 500`)
	};
};
