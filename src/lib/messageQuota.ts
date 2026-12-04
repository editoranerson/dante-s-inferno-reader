import { getEffectivePlan, getPlanInfo } from "@/lib/plans";
import type { Profile } from "@/lib/supabase";

export type QuotaExhaustion = "daily" | "monthly" | null;

type QuotaProfile = Pick<
  Profile,
  | "plan"
  | "plan_expires_at"
  | "credits"
  | "messages_today"
  | "messages_month"
  | "monthly_cycle_start"
>;

export function getFortalezaMonthStart(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("Não foi possível determinar o mês atual.");
  return `${year}-${month}-01T00:00:00-03:00`;
}

export function getMonthlyRenewalAt(profile: Pick<Profile, "plan" | "plan_expires_at">, now = new Date()): string {
  if (getEffectivePlan(profile) !== "free" && profile.plan_expires_at) return profile.plan_expires_at;
  const start = new Date(getFortalezaMonthStart(now));
  const year = Number(start.toISOString().slice(0, 4));
  const month = Number(start.toISOString().slice(5, 7));
  const next = new Date(Date.UTC(year, month, 1));
  return `${next.toISOString().slice(0, 10)}T00:00:00-03:00`;
}

export function getMessageQuotaState(profile: QuotaProfile | null, isAdmin: boolean) {
  const effectivePlan = profile ? getEffectivePlan(profile) : "free";
  const plan = getPlanInfo(effectivePlan);
  const dailyUsed = Math.max(0, profile?.messages_today ?? 0);
  const monthlyUsed = Math.max(0, profile?.messages_month ?? 0);
  const dailyRemaining = Math.max(0, profile?.credits ?? plan.dailyLimit);
  const exhaustion: QuotaExhaustion = isAdmin
    ? null
    : monthlyUsed >= plan.monthlyLimit
      ? "monthly"
      : dailyRemaining <= 0
        ? "daily"
        : null;

  return {
    effectivePlan,
    dailyLimit: plan.dailyLimit,
    monthlyLimit: plan.monthlyLimit,
    dailyUsed,
    monthlyUsed,
    dailyRemaining,
    monthlyRemaining: Math.max(0, plan.monthlyLimit - monthlyUsed),
    renewalAt: profile ? getMonthlyRenewalAt(profile) : null,
    exhaustion,
  };
}
