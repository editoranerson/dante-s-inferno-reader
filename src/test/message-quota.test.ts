import { describe, expect, it } from "vitest";
import { getMessageQuotaState, getMonthlyRenewalAt } from "@/lib/messageQuota";
import { PLANS } from "@/lib/plans";
import type { PlanType, Profile } from "@/lib/supabase";

function profile(plan: PlanType, overrides: Partial<Profile> = {}): Profile {
  return {
    id: "user",
    full_name: "Teste",
    phone: "",
    birthdate: null,
    role: "user",
    points: 0,
    credits: 10,
    created_at: "2026-01-01T00:00:00Z",
    plan,
    plan_expires_at: plan === "free" ? null : "2027-01-15T00:00:00Z",
    messages_today: 0,
    last_message_date: "2026-12-04",
    messages_month: 0,
    monthly_cycle_start: "2026-12-01T03:00:00Z",
    caffeine_level: null,
    caffeine_bottle: null,
    dante_blocked_until: null,
    dante_block_reason: null,
    dante_immunity: null,
    dante_affection_pct: null,
    dante_affection_title: null,
    dante_affection_summary: null,
    dante_affection_updated_at: null,
    ...overrides,
  };
}

describe("cotas aprovadas do Dante", () => {
  it.each([
    ["free", 10, 50],
    ["dante_plus", 12, 60],
    ["dante_premium", 15, 75],
    ["dante_premium_plus", 20, 100],
  ] as const)("plano %s tem %s mensagens/dia e %s/mês", (plan, daily, monthly) => {
    const info = PLANS.find((item) => item.id === plan);
    expect(info?.dailyLimit).toBe(daily);
    expect(info?.monthlyLimit).toBe(monthly);
  });

  it("bloqueia o chat ao atingir exatamente 50 mensagens no Free", () => {
    const state = getMessageQuotaState(profile("free", { messages_month: 50 }), false);
    expect(state.exhaustion).toBe("monthly");
    expect(state.monthlyRemaining).toBe(0);
  });

  it("bloqueia o chat ao zerar os 10 créditos diários do Free", () => {
    const state = getMessageQuotaState(profile("free", { credits: 0, messages_today: 10 }), false);
    expect(state.exhaustion).toBe("daily");
  });

  it("mantém o ADMIN ilimitado mesmo com as duas cotas esgotadas", () => {
    const state = getMessageQuotaState(profile("free", { credits: 0, messages_month: 50 }), true);
    expect(state.exhaustion).toBeNull();
  });

  it("renova o Free no dia 1º do mês seguinte", () => {
    expect(getMonthlyRenewalAt(profile("free"), new Date("2026-12-15T12:00:00Z"))).toBe("2027-01-01T00:00:00-03:00");
  });

  it("usa a renovação da assinatura como fim do ciclo do Plus", () => {
    expect(getMonthlyRenewalAt(profile("dante_plus"), new Date("2026-12-15T12:00:00Z"))).toBe("2027-01-15T00:00:00Z");
  });
});
