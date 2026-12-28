import type { Lang } from '#lib/catalog.ts';
import type { Member } from '#lib/server/members.ts';

declare global {
	namespace App {
		interface Locals {
			lang: Lang;
			member: Member | null;
		}
	}
}
export {};
