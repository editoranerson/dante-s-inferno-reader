import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/lib/supabase";

// The imported app owns its Supabase session; use that same client for the bearer.
export const attachReportAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Faça login novamente para continuar.");
  return next({ headers: { Authorization: `Bearer ${data.session.access_token}` } });
});