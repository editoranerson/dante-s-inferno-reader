DO $migration$ DECLARE def text; BEGIN
 SELECT pg_get_functiondef('public.begin_reward_visit(uuid)'::regprocedure) INTO def;
 def:=replace(def,'begin_reward_visit(p_campaign_id uuid)','begin_reward_visit(p_campaign_id uuid, p_user_id uuid)');
 def:=replace(def,'uid uuid:=auth.uid()','uid uuid:=p_user_id');
 def:=replace(def,'IF uid IS NULL THEN', 'IF auth.role() IS DISTINCT FROM ''service_role'' THEN RAISE EXCEPTION ''Operação exclusiva do servidor.''; END IF; IF uid IS NULL THEN');
 EXECUTE def;
 SELECT pg_get_functiondef('public.claim_reward_visit(uuid)'::regprocedure) INTO def;
 def:=replace(def,'claim_reward_visit(p_visit_id uuid)','claim_reward_visit(p_visit_id uuid, p_user_id uuid)');
 def:=replace(def,'uid uuid:=auth.uid()','uid uuid:=p_user_id');
 def:=replace(def,'IF uid IS NULL THEN', 'IF auth.role() IS DISTINCT FROM ''service_role'' THEN RAISE EXCEPTION ''Operação exclusiva do servidor.''; END IF; IF uid IS NULL THEN');
 EXECUTE def;
END $migration$;
REVOKE ALL ON FUNCTION public.begin_reward_visit(uuid) FROM authenticated;
REVOKE ALL ON FUNCTION public.claim_reward_visit(uuid) FROM authenticated;
REVOKE ALL ON FUNCTION public.begin_reward_visit(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.claim_reward_visit(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.begin_reward_visit(uuid,uuid),public.claim_reward_visit(uuid,uuid) TO service_role;
ALTER POLICY visit_read ON public.visit_reward_visits USING (user_id=(select auth.uid()) OR (select public.is_admin()));