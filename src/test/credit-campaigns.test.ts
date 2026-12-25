import { describe,it,expect } from 'vitest';
import { activeCampaignBalance,campaignDateToISO,campaignSchema } from '../lib/creditCampaigns';
describe('temporary credit campaigns', () => {
 const now=Date.parse('2026-12-25T03:00:00Z');
 it('excludes expired and exhausted balances and prioritizes the nearest expiry', () => {
   const row = (remaining:number,expires_at:string) => ({ id:'balance',name:'Campaign',remaining,expires_at });
   expect(activeCampaignBalance([row(9,'2026-12-25T03:00:00Z'),row(3,'2026-12-26T03:00:00Z'),row(2,'2026-12-25T04:00:00Z'),row(0,'2026-12-25T03:30:00Z')],now)).toEqual({ total:5,nextExpiry:'2026-12-25T04:00:00Z' });
 });
 it('uses fixed Brasília dates independently of the device timezone', () => {
   expect(campaignDateToISO('2026-12-25T00:00')).toBe('2026-12-25T03:00:00.000Z');
 });
 it('requires positive credits and an end later than the start', () => {
   const c={name:'Natal',credits:10,starts_at:'2026-12-25T03:00:00Z',ends_at:'2026-12-26T03:00:00Z',ambassador_code:null};
   expect(campaignSchema.safeParse(c).success).toBe(true);
   expect(campaignSchema.safeParse({...c,credits:0}).success).toBe(false);
   expect(campaignSchema.safeParse({...c,ends_at:c.starts_at}).success).toBe(false);
 });
});
