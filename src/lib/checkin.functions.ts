import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { CheckinClaimResult } from '@/lib/checkin';

export const claimDailyCheckin = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin.rpc('claim_daily_checkin', { p_user_id: context.userId });
    if (error) throw new Error(error.message);
    return data as unknown as CheckinClaimResult;
  });

export const cloneCheckinConfig = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: authError } = await context.supabase.rpc('is_admin');
    if (authError || !isAdmin) throw new Error('Apenas administradores podem criar regras personalizadas.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: configId, error } = await supabaseAdmin.rpc('admin_clone_daily_checkin_config', { p_user_id: data.userId });
    if (error) throw new Error(error.message);
    return { configId };
  });
