CREATE FUNCTION public.my_visit_reward_status() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH campaigns AS (SELECT id FROM public.visit_reward_campaigns WHERE active AND advertiser_authorized ORDER BY created_at DESC LIMIT 100),
counts AS (SELECT v.campaign_id,count(*) AS claim_count,max(v.claimed_at) AS last_claim FROM public.visit_reward_visits v JOIN campaigns c ON c.id=v.campaign_id WHERE v.user_id=(select auth.uid()) AND v.claimed_at IS NOT NULL GROUP BY v.campaign_id),
latest AS (SELECT DISTINCT ON(v.campaign_id) to_jsonb(v)||jsonb_build_object('claim_count',s.claim_count) AS row FROM public.visit_reward_visits v JOIN counts s ON s.campaign_id=v.campaign_id AND s.last_claim=v.claimed_at WHERE v.user_id=(select auth.uid()) ORDER BY v.campaign_id,v.started_at DESC),
pending AS (SELECT DISTINCT ON(v.campaign_id) to_jsonb(v) AS row FROM public.visit_reward_visits v JOIN campaigns c ON c.id=v.campaign_id WHERE v.user_id=(select auth.uid()) AND v.claimed_at IS NULL AND v.expires_at>now() ORDER BY v.campaign_id,v.started_at DESC)
SELECT coalesce(jsonb_agg(row),'[]'::jsonb) FROM (SELECT row FROM latest UNION ALL SELECT row FROM pending) all_rows;
$$;
REVOKE ALL ON FUNCTION public.my_visit_reward_status() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.my_visit_reward_status() TO authenticated;