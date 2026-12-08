import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/lib/supabase";

// The imported app owns its Supabase session; use that same client for the bearer.
export const attachReportAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  // Sem sessão, segue sem bearer: as funções protegidas continuam barradas no servidor
  // (requireSupabaseAuth) e as públicas — como a prévia social dos capítulos — funcionam.
  if (!data.session) return next();
  return next({ headers: { Authorization: `Bearer ${data.session.access_token}` } });
});