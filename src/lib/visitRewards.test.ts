import { describe, expect, it } from 'vitest';
import { campaignSchema, campaignAvailability, visitSecondsRemaining, vignetteAllowed, type VisitCampaign, type RewardVisit } from './visitRewards';
const c: VisitCampaign = { id: '00000000-0000-4000-8000-000000000001', title: 'Parceiro', description: '', destination_url: 'https://example.com', reward_dantes: 5, min_seconds: 15, recurrence_hours: 24, max_per_user: 2, max_total: null, advertiser_authorized: true, active: true };
const v: RewardVisit = { id: 'v', campaign_id: c.id, destination_url: c.destination_url, reward_dantes: 5, started_at: '2027-01-01T00:00:00Z', eligible_at: '2027-01-01T00:00:15Z', expires_at: '2027-01-02T00:00:00Z', claimed_at: '2027-01-01T00:00:15Z' };
describe('campanhas de visita', () => {
 it('permite valor, prazo e recorrência configurados pelo ADMIN', () => expect(campaignSchema.safeParse(c).success).toBe(true));
 it('não ativa sem autorização', () => expect(campaignSchema.safeParse({ ...c, advertiser_authorized: false }).success).toBe(false));
 it('rejeita link inválido sem lançar erro inesperado', () => expect(campaignSchema.safeParse({ ...c, destination_url: 'inválido' }).success).toBe(false));
 it('rejeita link com credenciais', () => expect(campaignSchema.safeParse({ ...c, destination_url: 'https://user:pass@example.com' }).success).toBe(false));
 it('conta os segundos até o prazo definido', () => expect(visitSecondsRemaining(v, Date.parse('2027-01-01T00:00:10Z'))).toBe(5));
 it('libera exatamente ao completar X horas', () => expect(campaignAvailability(c, [v], Date.parse('2027-01-02T00:00:15Z')).allowed).toBe(true));
 it('bloqueia antes da recorrência', () => expect(campaignAvailability(c, [v], Date.parse('2027-01-01T23:59:00Z')).allowed).toBe(false));
 it('respeita contagem resumida do limite pessoal', () => expect(campaignAvailability(c, [{ ...v, claim_count: 2 }], Date.parse('2027-01-03T00:00:15Z')).allowed).toBe(false));
});
describe('Vignette separado das recompensas', () => {
 it('ativa em conteúdo para visitante com consentimento', () => expect(vignetteAllowed('home', 'free', false, 'accepted')).toBe(true));
 it.each(['loja','planos','login','signup','admin','profile','tarefas','anuncios'])('não ativa em %s', (route) => expect(vignetteAllowed(route, 'free', false, 'accepted')).toBe(false));
 it('não ativa sem consentimento', () => expect(vignetteAllowed('album', 'free', false, null)).toBe(false));
 it('não ativa para assinantes', () => expect(vignetteAllowed('home', 'dante_plus', false, 'accepted')).toBe(false));
 it('não ativa para ADMIN', () => expect(vignetteAllowed('home', 'free', true, 'accepted')).toBe(false));
});
