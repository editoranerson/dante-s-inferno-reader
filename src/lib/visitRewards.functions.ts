import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { campaignSchema, type VisitCampaign, type RewardVisit, type VisitResult } from './visitRewards';

export const loadVisitRewards = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [campaigns, visits] = await Promise.all([
      context.supabase.from('visit_reward_campaigns').select('*').eq('active', true).eq('advertiser_authorized', true).order('created_at', { ascending: false }).limit(100),
      // Only claim history needed for cooldown/limits is summarized separately; pending visits are bounded.
      context.supabase.rpc('my_visit_reward_status'),
    ]);
    if (campaigns.error || visits.error) throw new Error('Não foi possível carregar as campanhas.');
    return { campaigns: campaigns.data as VisitCampaign[], visits: visits.data as unknown as RewardVisit[] };
  });

export const startRewardVisit = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ campaignId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const result = await supabaseAdmin.rpc('begin_reward_visit', { p_campaign_id: data.campaignId, p_user_id: context.userId });
    if (result.error) throw new Error('Não foi possível iniciar esta visita.');
    return result.data as unknown as VisitResult;
  });

export const finishRewardVisit = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ visitId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const result = await supabaseAdmin.rpc('claim_reward_visit', { p_visit_id: data.visitId, p_user_id: context.userId });
    if (result.error) throw new Error('Não foi possível entregar a recompensa.');
    return result.data as unknown as VisitResult;
  });

export const loadRewardAdmin = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc('is_admin');
    if (role.error || !role.data) throw new Error('Apenas administradores.');
    const [campaigns, settings] = await Promise.all([
      context.supabase.from('visit_reward_campaigns').select('*').order('created_at', { ascending: false }).limit(100),
      context.supabase.from('monetag_settings').select('enabled').eq('id', true).single(),
    ]);
    if (campaigns.error || settings.error) throw new Error('Não foi possível carregar os anúncios.');
    return { campaigns: campaigns.data as VisitCampaign[], enabled: settings.data.enabled };
  });

export const saveVisitCampaign = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(campaignSchema)
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('is_admin');
    if (role.error || !role.data) throw new Error('Apenas administradores.');
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from('visit_reward_campaigns').update(values).eq('id', id).select('id').single()
      : await context.supabase.from('visit_reward_campaigns').insert(values).select('id').single();
    if (result.error) throw new Error('Não foi possível salvar a campanha.');
    return { id: result.data.id };
  });

export const saveVignetteSetting = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('is_admin');
    if (role.error || !role.data) throw new Error('Apenas administradores.');
    const result = await context.supabase.from('monetag_settings').update(data).eq('id', true).select('enabled').single();
    if (result.error) throw new Error('Não foi possível salvar a ativação.');
    return { enabled: result.data.enabled };
  });