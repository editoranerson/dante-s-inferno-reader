-- All test data is rolled back inside the exception block; existing accounts remain unchanged.
DO $$
DECLARE u uuid; a uuid; eligible uuid; ineligible uuid; c uuid; early uuid; late uuid; r uuid; n integer;
BEGIN
 SELECT id INTO u FROM public.profiles ORDER BY created_at LIMIT 1;
 IF u IS NULL THEN RAISE EXCEPTION 'A profile is required for campaign regression tests'; END IF;
 BEGIN
  -- Hide other campaigns only in this transaction to isolate reservations.
  UPDATE public.credit_campaigns SET is_active=false WHERE is_active=true;
  INSERT INTO public.credit_campaigns(name,credits,starts_at,ends_at) VALUES ('regression-early',2,now()-interval '1 hour',now()+interval '1 hour') RETURNING id INTO early;
  INSERT INTO public.credit_campaigns(name,credits,starts_at,ends_at) VALUES ('regression-late',3,now()-interval '1 hour',now()+interval '2 hours') RETURNING id INTO late;
  INSERT INTO public.credit_campaigns(name,credits,starts_at,ends_at) VALUES ('regression-expired',10,now()-interval '2 hours',now()-interval '1 hour');
  INSERT INTO public.credit_campaigns(name,credits,starts_at,ends_at) VALUES ('regression-future',10,now()+interval '1 hour',now()+interval '3 hours');
  PERFORM public.get_campaign_credits(u);
  PERFORM public.get_campaign_credits(u);
  SELECT count(*) INTO n FROM public.user_campaign_credits WHERE user_id=u AND campaign_id IN(early,late);
  IF n<>2 THEN RAISE EXCEPTION 'Duplicate or missing grants'; END IF;
  IF EXISTS(SELECT 1 FROM public.user_campaign_credits b JOIN public.credit_campaigns c ON c.id=b.campaign_id WHERE b.user_id=u AND c.name IN('regression-expired','regression-future')) THEN RAISE EXCEPTION 'Granted expired or future credits'; END IF;
  r:=public.reserve_campaign_credit(u);
  IF (SELECT b.campaign_id FROM public.campaign_credit_reservations x JOIN public.user_campaign_credits b ON b.id=x.balance_id WHERE x.id=r)<>early THEN RAISE EXCEPTION 'Wrong expiration priority'; END IF;
  PERFORM public.settle_campaign_credit(r,false); PERFORM public.settle_campaign_credit(r,false);
  IF (SELECT remaining FROM public.user_campaign_credits WHERE user_id=u AND campaign_id=early)<>2 THEN RAISE EXCEPTION 'Refund was not exactly once'; END IF;
  r:=public.reserve_campaign_credit(u); PERFORM public.settle_campaign_credit(r,true); PERFORM public.settle_campaign_credit(r,false);
  IF (SELECT remaining FROM public.user_campaign_credits WHERE user_id=u AND campaign_id=early)<>1 THEN RAISE EXCEPTION 'Spent credit was refunded'; END IF;
  UPDATE public.credit_campaigns SET is_active=false WHERE id=early;
  r:=public.reserve_campaign_credit(u);
  IF (SELECT b.campaign_id FROM public.campaign_credit_reservations x JOIN public.user_campaign_credits b ON b.id=x.balance_id WHERE x.id=r)<>late THEN RAISE EXCEPTION 'Paused campaign consumed'; END IF;
  SELECT r.ambassador_id,r.referred_id INTO a,eligible FROM public.affiliate_referrals r JOIN public.profiles p ON p.id=r.referred_id LIMIT 1;
  IF a IS NOT NULL THEN
   INSERT INTO public.credit_campaigns(name,credits,starts_at,ends_at,ambassador_id) VALUES ('regression-target',7,now()-interval '1 hour',now()+interval '1 hour',a) RETURNING id INTO c;
   PERFORM public.get_campaign_credits(eligible);
   IF NOT EXISTS(SELECT 1 FROM public.user_campaign_credits WHERE user_id=eligible AND campaign_id=c) THEN RAISE EXCEPTION 'Missing ambassador grant'; END IF;
   SELECT p.id INTO ineligible FROM public.profiles p WHERE NOT EXISTS(SELECT 1 FROM public.affiliate_referrals r WHERE r.referred_id=p.id AND r.ambassador_id=a) LIMIT 1;
   IF ineligible IS NOT NULL THEN
    PERFORM public.get_campaign_credits(ineligible);
    IF EXISTS(SELECT 1 FROM public.user_campaign_credits WHERE user_id=ineligible AND campaign_id=c) THEN RAISE EXCEPTION 'Grant to wrong audience'; END IF;
   END IF;
  END IF;
  IF has_function_privilege('authenticated','public.reserve_campaign_credit(uuid)','EXECUTE') OR has_function_privilege('anon','public.get_campaign_credits(uuid)','EXECUTE') THEN RAISE EXCEPTION 'Exposed privileged function'; END IF;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback successful campaign tests';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'Campaign tests passed; all test rows rolled back'; END;
END $$;
