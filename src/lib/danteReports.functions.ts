import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const reason = z.enum(["insult", "threat_violence", "jailbreak", "other"]);

export const submitDanteReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ messageId: z.string().uuid(), reason }))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("submit_dante_report", { p_message_id: data.messageId, p_reason: data.reason });
    if (error) throw new Error(error.message);
    return id;
  });

export const manageDanteReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    reportId: z.string().uuid(),
    action: z.enum(["review", "ignore", "reopen", "warn", "suspend", "unblock", "immunity_on", "immunity_off", "delete_message"]),
    note: z.string().max(2000),
    duration: z.enum(["1h", "24h", "7d", "permanent"]),
  }))
  .handler(async ({ data, context }) => {
    // The RPC verifies the protected role again and commits mutation + audit atomically.
    const { data: admin, error: authError } = await context.supabase.rpc("is_admin");
    if (authError || !admin) throw new Error("Apenas administradores podem gerir denúncias.");
    const { error } = await context.supabase.rpc("admin_manage_dante_report", {
      p_report_id: data.reportId, p_action: data.action, p_note: data.note, p_duration: data.duration,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const acknowledgeDanteWarning = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ warningId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("acknowledge_dante_warning", { p_warning_id: data.warningId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });