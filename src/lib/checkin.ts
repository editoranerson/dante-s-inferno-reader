import { supabase } from '@/lib/supabase';

export type ChestRewardType = 'dantes' | 'credits' | 'card' | 'pack' | 'wallpaper' | 'plan';
export type CheckinPlan = 'dante_plus' | 'dante_premium' | 'dante_premium_plus';

export interface CheckinConfig {
  id: string;
  user_id: string | null;
  chest_item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CheckinDay {
  id: string;
  config_id: string;
  day_number: number;
  dantes_amount: number;
  credits_amount: number;
}

export interface ChestItem {
  id: string;
  config_id: string;
  reward_type: ChestRewardType;
  reference_id: string | null;
  plan: CheckinPlan | null;
  min_amount: number;
  max_amount: number;
  weight: number;
}

export interface CheckinState {
  user_id: string;
  last_day: number;
  last_claim_date: string | null;
}

export interface CheckinReward {
  type: ChestRewardType;
  label: string;
  amount: number;
  reference_id?: string;
  plan?: CheckinPlan;
  new?: boolean;
  cards?: { id: string; name: string }[];
}

export interface CheckinClaimResult {
  ok: boolean;
  error?: string;
  day: number;
  claim_date?: string;
  next_day?: number;
  rewards?: CheckinReward[];
}

export interface CheckinCatalog {
  cards: { id: string; name: string; number: number }[];
  packs: { id: string; name: string; card_count: number }[];
  wallpapers: { id: string; name: string }[];
}

export interface CheckinData {
  config: CheckinConfig | null;
  days: CheckinDay[];
  chestItems: ChestItem[];
  state: CheckinState | null;
  catalog: CheckinCatalog;
}

export interface ChestItemDraft {
  id?: string;
  reward_type: string;
  reference_id: string | null;
  plan: string | null;
  min_amount: number;
  max_amount: number;
  weight: number;
}

export const PLAN_LABELS: Record<CheckinPlan, string> = {
  dante_plus: 'Dante Plus',
  dante_premium: 'Dante Premium',
  dante_premium_plus: 'Dante Premium+',
};

export function checkinToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function getCheckinPosition(state: CheckinState | null, today: string) {
  if (!state?.last_claim_date || state.last_day < 1) {
    return { day: 1, alreadyClaimed: false, completed: 0, lastDay: 0 };
  }
  const next = state.last_day === 7 ? 1 : state.last_day + 1;
  if (state.last_claim_date === today) {
    return { day: next, alreadyClaimed: true, completed: state.last_day, lastDay: state.last_day };
  }
  if (state.last_claim_date === shiftDate(today, -1)) {
    return { day: next, alreadyClaimed: false, completed: state.last_day === 7 ? 0 : state.last_day, lastDay: state.last_day };
  }
  return { day: 1, alreadyClaimed: false, completed: 0, lastDay: state.last_day };
}

export function validateDailyDays(days: Pick<CheckinDay, 'dantes_amount' | 'credits_amount'>[]) {
  if (days.length !== 6) return 'Configure os seis dias comuns.';
  for (const [index, day] of days.entries()) {
    if (!Number.isInteger(day.dantes_amount) || !Number.isInteger(day.credits_amount) || day.dantes_amount < 0 || day.credits_amount < 0) {
      return `Use números inteiros positivos ou zero no dia ${index + 1}.`;
    }
    if (day.dantes_amount === 0 && day.credits_amount === 0) return `O dia ${index + 1} precisa ter pelo menos um prêmio.`;
  }
  return null;
}

export function validateChestItem(item: ChestItemDraft) {
  if (!['dantes', 'credits', 'card', 'pack', 'wallpaper', 'plan'].includes(item.reward_type)) {
    return 'Este tipo de prêmio não é permitido no baú.';
  }
  if (!Number.isInteger(item.min_amount) || !Number.isInteger(item.max_amount) || item.min_amount < 1 || item.max_amount < item.min_amount) {
    return 'Informe uma quantidade mínima e máxima válida.';
  }
  if (!Number.isInteger(item.weight) || item.weight < 1 || item.weight > 1000) return 'O peso deve ser um inteiro entre 1 e 1000.';
  if (['card', 'pack', 'wallpaper'].includes(item.reward_type)) {
    if (!item.reference_id) return 'Selecione o item que será sorteado.';
    if (item.min_amount !== 1 || item.max_amount !== 1) return 'Cartas, packs e fundos são sorteados uma unidade por vez.';
  }
  if (item.reward_type === 'plan' && !Object.hasOwn(PLAN_LABELS, item.plan ?? '')) return 'Selecione o plano do prêmio.';
  return null;
}

export async function loadCheckinCatalog(): Promise<CheckinCatalog> {
  const [cards, packs, wallpapers] = await Promise.all([
    supabase.from('cards').select('id,name,number').order('number'),
    supabase.from('card_packs').select('id,name,card_count').order('name'),
    supabase.from('chat_wallpapers').select('id,name').order('name'),
  ]);
  const error = cards.error ?? packs.error ?? wallpapers.error;
  if (error) throw new Error(error.message);
  return {
    cards: cards.data ?? [],
    packs: packs.data ?? [],
    wallpapers: wallpapers.data ?? [],
  };
}

export async function loadCheckin(userId?: string): Promise<CheckinData> {
  let configQuery = supabase.from('daily_checkin_configs').select('*').order('created_at');
  configQuery = userId ? configQuery.or(`user_id.is.null,user_id.eq.${userId}`) : configQuery.is('user_id', null);
  const stateQuery = userId
    ? supabase.from('daily_checkin_state').select('user_id,last_day,last_claim_date').eq('user_id', userId).maybeSingle()
    : Promise.resolve({ data: null, error: null });
  const [configResult, stateResult] = await Promise.all([configQuery, stateQuery]);
  if (configResult.error) throw new Error(configResult.error.message);
  if (stateResult.error) throw new Error(stateResult.error.message);
  const configs = (configResult.data ?? []) as CheckinConfig[];
  const config = configs.find((item) => item.user_id === userId) ?? configs.find((item) => item.user_id === null) ?? null;
  if (!config) return { config: null, days: [], chestItems: [], state: null, catalog: { cards: [], packs: [], wallpapers: [] } };

  const [days, chestItems, catalog] = await Promise.all([
    supabase.from('daily_checkin_days').select('id,config_id,day_number,dantes_amount,credits_amount').eq('config_id', config.id).order('day_number'),
    supabase.from('daily_checkin_chest_items').select('id,config_id,reward_type,reference_id,plan,min_amount,max_amount,weight').eq('config_id', config.id).order('created_at'),
    loadCheckinCatalog(),
  ]);
  if (days.error) throw new Error(days.error.message);
  if (chestItems.error) throw new Error(chestItems.error.message);
  return {
    config,
    days: (days.data ?? []) as CheckinDay[],
    chestItems: (chestItems.data ?? []) as ChestItem[],
    state: (stateResult.data ?? null) as CheckinState | null,
    catalog,
  };
}

export function chestItemName(item: Pick<ChestItem, 'reward_type' | 'reference_id' | 'plan'>, catalog: CheckinCatalog) {
  if (item.reward_type === 'dantes') return 'Dantes';
  if (item.reward_type === 'credits') return 'Créditos de IA';
  if (item.reward_type === 'plan') return PLAN_LABELS[item.plan as CheckinPlan] ?? 'Plano';
  if (item.reward_type === 'card') return catalog.cards.find((entry) => entry.id === item.reference_id)?.name ?? 'Carta removida';
  if (item.reward_type === 'pack') return catalog.packs.find((entry) => entry.id === item.reference_id)?.name ?? 'Pack removido';
  return catalog.wallpapers.find((entry) => entry.id === item.reference_id)?.name ?? 'Fundo removido';
}
