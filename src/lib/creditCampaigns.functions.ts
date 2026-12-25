import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { campaignSchema, campaignBalancesSchema } from './creditCampaigns';

export const getMyCampaignCredits = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin.rpc('get_campaign_credits', { p_user_id: context.userId });
    if (error) throw new Error('Não foi possível consultar os créditos temporários.');
    return campaignBalancesSchema.parse(data);
  });

export const createCreditCampaign = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth]).inputValidator(campaignSchema)
  .handler(async ({ context, data }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('is_admin');
    if (roleError || isAdmin !== true) throw new Error('Acesso restrito ao ADMIN.');
    let ambassadorId: string | null = null;
    if (data.ambassador_code) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const result = await supabaseAdmin.rpc('campaign_ambassador_by_code', { p_code: data.ambassador_code });
      if (result.error || !result.data) throw new Error('Código de embaixador não encontrado.');
      ambassadorId = result.data;
    }
    const { error } = await context.supabase.from('credit_campaigns').insert({
      name: data.name, credits: data.credits, starts_at: data.starts_at, ends_at: data.ends_at, ambassador_id: ambassadorId,
    });
    if (error) throw new Error('Não foi possível criar a campanha.');
    return { success: true };
  });
export const toggleCreditCampaign = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid(), is_active: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('is_admin');
    if (roleError || isAdmin !== true) throw new Error('Acesso restrito ao ADMIN.');
    const { data: row, error } = await context.supabase.from('credit_campaigns').update({ is_active: data.is_active }).eq('id', data.id).select('id').single();
    if (error || !row) throw new Error('Não foi possível atualizar a campanha.');
    return { success: true };
  });
