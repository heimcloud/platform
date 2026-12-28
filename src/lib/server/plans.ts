import { PLANS, SERVICE_ORDER, type PlanId } from '#lib/catalog.ts';

/** Reads the plan picked per service (field "plan_vpn" and so on). parseCart checks the ids. */
export const plansFrom = (f: FormData) => SERVICE_ORDER.map((s) => String(f.get(`plan_${s}`) ?? '')).filter((p): p is PlanId => p in PLANS);
