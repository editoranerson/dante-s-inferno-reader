ALTER TABLE public.profiles
  ADD COLUMN messages_month integer NOT NULL DEFAULT 0,
  ADD COLUMN monthly_cycle_start timestamptz NOT NULL DEFAULT now();

UPDATE public.profiles
SET monthly_cycle_start = CASE
  WHEN plan <> 'free' AND plan_expires_at > now()
    THEN LEAST(now(), plan_expires_at - interval '1 month')
  ELSE date_trunc('month', now() AT TIME ZONE 'America/Fortaleza') AT TIME ZONE 'America/Fortaleza'
END;

UPDATE public.profiles p
SET messages_month = usage.total
FROM (
  SELECT user_id, count(*)::integer AS total
  FROM public.chat_messages
  WHERE role = 'user' AND source <> 'coffee_donation'
  GROUP BY user_id
) usage
WHERE usage.user_id = p.id
  AND EXISTS (
    SELECT 1 FROM public.chat_messages m
    WHERE m.user_id = p.id AND m.role = 'user' AND m.source <> 'coffee_donation'
      AND m.created_at >= p.monthly_cycle_start
  )
  AND usage.total = (
    SELECT count(*)::integer FROM public.chat_messages m
    WHERE m.user_id = p.id AND m.role = 'user' AND m.source <> 'coffee_donation'
      AND m.created_at >= p.monthly_cycle_start
  );

CREATE OR REPLACE FUNCTION public.plan_daily_limit(p_plan text, p_expires timestamptz)
RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_plan IS NULL OR p_plan = 'free' OR p_expires IS NULL OR p_expires <= now() THEN 10
    WHEN p_plan = 'dante_plus' THEN 12
    WHEN p_plan = 'dante_premium' THEN 15
    WHEN p_plan = 'dante_premium_plus' THEN 20
    ELSE 10
  END;
$$;

CREATE OR REPLACE FUNCTION public.plan_monthly_limit(p_plan text, p_expires timestamptz)
RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_plan IS NULL OR p_plan = 'free' OR p_expires IS NULL OR p_expires <= now() THEN 50
    WHEN p_plan = 'dante_plus' THEN 60
    WHEN p_plan = 'dante_premium' THEN 75
    WHEN p_plan = 'dante_premium_plus' THEN 100
    ELSE 50
  END;
$$;
REVOKE ALL ON FUNCTION public.plan_monthly_limit(text, timestamptz) FROM public;
GRANT EXECUTE ON FUNCTION public.plan_monthly_limit(text, timestamptz) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.ensure_daily_credits()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'America/Fortaleza')::date;
  v_credits integer;
  v_cycle_start timestamptz;
  v_profile public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RETURN 0; END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN RETURN 0; END IF;
  v_cycle_start := CASE
    WHEN v_profile.plan <> 'free' AND v_profile.plan_expires_at > now()
      THEN COALESCE(v_profile.monthly_cycle_start, LEAST(now(), v_profile.plan_expires_at - interval '1 month'))
    ELSE date_trunc('month', now() AT TIME ZONE 'America/Fortaleza') AT TIME ZONE 'America/Fortaleza'
  END;
  UPDATE public.profiles p
  SET credits = CASE WHEN p.last_message_date IS DISTINCT FROM v_today
        THEN public.plan_daily_limit(p.plan::text, p.plan_expires_at) ELSE p.credits END,
      messages_today = CASE WHEN p.last_message_date IS DISTINCT FROM v_today THEN 0 ELSE p.messages_today END,
      last_message_date = v_today,
      messages_month = CASE WHEN p.monthly_cycle_start IS DISTINCT FROM v_cycle_start THEN 0 ELSE p.messages_month END,
      monthly_cycle_start = v_cycle_start
  WHERE p.id = v_uid
  RETURNING p.credits INTO v_credits;
  RETURN COALESCE(v_credits, 0);
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_daily_credits() FROM public;
GRANT EXECUTE ON FUNCTION public.ensure_daily_credits() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_plan(p_user_id uuid, p_plan text, p_expires_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RETURN jsonb_build_object('ok', false, 'error', 'Apenas administradores.'); END IF;
  IF p_plan NOT IN ('free','dante_plus','dante_premium','dante_premium_plus') THEN RETURN jsonb_build_object('ok', false, 'error', 'Plano inválido.'); END IF;
  UPDATE public.profiles SET plan = p_plan, plan_expires_at = p_expires_at,
    monthly_cycle_start = CASE WHEN p_plan = 'free' THEN date_trunc('month', now() AT TIME ZONE 'America/Fortaleza') AT TIME ZONE 'America/Fortaleza' ELSE now() END,
    messages_month = 0
  WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Usuário não encontrado.'); END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.activate_subscription_plan(p_user_id uuid, p_plan text, p_expires_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF COALESCE(auth.role(),'') <> 'service_role' AND NOT public.is_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_plan NOT IN ('free','dante_plus','dante_premium','dante_premium_plus') THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid_plan'); END IF;
  UPDATE public.profiles SET plan = p_plan, plan_expires_at = p_expires_at,
    monthly_cycle_start = CASE WHEN p_plan = 'free' THEN date_trunc('month', now() AT TIME ZONE 'America/Fortaleza') AT TIME ZONE 'America/Fortaleza' ELSE now() END,
    messages_month = 0
  WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'user_not_found'); END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

DROP POLICY profiles_update_own ON public.profiles;
DROP POLICY profiles_update_self_limited ON public.profiles;
CREATE POLICY profiles_update_self_limited ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  AND points = (SELECT p.points FROM public.profiles p WHERE p.id = auth.uid())
  AND credits = (SELECT p.credits FROM public.profiles p WHERE p.id = auth.uid())
  AND plan = (SELECT p.plan FROM public.profiles p WHERE p.id = auth.uid())
  AND plan_expires_at IS NOT DISTINCT FROM (SELECT p.plan_expires_at FROM public.profiles p WHERE p.id = auth.uid())
  AND messages_today = (SELECT p.messages_today FROM public.profiles p WHERE p.id = auth.uid())
  AND last_message_date IS NOT DISTINCT FROM (SELECT p.last_message_date FROM public.profiles p WHERE p.id = auth.uid())
  AND messages_month = (SELECT p.messages_month FROM public.profiles p WHERE p.id = auth.uid())
  AND monthly_cycle_start IS NOT DISTINCT FROM (SELECT p.monthly_cycle_start FROM public.profiles p WHERE p.id = auth.uid())
);
