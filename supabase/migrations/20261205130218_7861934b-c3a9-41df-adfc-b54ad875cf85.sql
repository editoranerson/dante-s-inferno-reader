CREATE TABLE public.payment_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id),
 plan text NOT NULL,
 amount_cents integer NOT NULL,
 status text NOT NULL DEFAULT 'pending',
 checkout_url text,
 invoice_slug text,
 transaction_nsu text UNIQUE,
 paid_at timestamptz,
 benefit_expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_orders TO authenticated;
GRANT ALL ON public.payment_orders TO service_role;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY payment_orders_read_own ON public.payment_orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));
CREATE TRIGGER payment_orders_updated BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX payment_orders_user_created ON public.payment_orders(user_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.fulfill_infinitepay_order(p_order_id uuid, p_transaction_nsu text, p_invoice_slug text, p_amount_cents integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.payment_orders; p public.profiles; v_expires timestamptz; v_result jsonb;
BEGIN
 IF coalesce(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF p_transaction_nsu IS NULL OR length(p_transaction_nsu) NOT BETWEEN 1 AND 200 OR p_invoice_slug IS NULL OR length(p_invoice_slug) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid payment identifiers'; END IF;
 SELECT * INTO o FROM public.payment_orders WHERE id = p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF o.amount_cents <> p_amount_cents THEN RAISE EXCEPTION 'Amount mismatch'; END IF;
 IF o.status = 'paid' THEN
  IF o.transaction_nsu <> p_transaction_nsu OR o.invoice_slug <> p_invoice_slug THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
  RETURN jsonb_build_object('ok',true,'already_paid',true,'expires_at',o.benefit_expires_at);
 END IF;
 IF o.status <> 'pending' OR o.plan NOT IN ('dante_plus','dante_premium','dante_premium_plus') THEN RAISE EXCEPTION 'Invalid order'; END IF;
 SELECT * INTO p FROM public.profiles WHERE id = o.user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
 IF p.plan = o.plan AND p.plan_expires_at > now() THEN
  v_expires := p.plan_expires_at + interval '720 hours';
  UPDATE public.profiles SET plan_expires_at = v_expires WHERE id = o.user_id;
 ELSE
  v_expires := now() + interval '720 hours';
  v_result := public.activate_subscription_plan(o.user_id, o.plan, v_expires);
  IF NOT coalesce((v_result->>'ok')::boolean,false) THEN RAISE EXCEPTION 'Activation failed'; END IF;
 END IF;
 PERFORM public.award_referral_subscription(o.user_id, o.plan);
 UPDATE public.payment_orders SET status = 'paid', transaction_nsu = p_transaction_nsu, invoice_slug = p_invoice_slug, paid_at = now(), benefit_expires_at = v_expires WHERE id = o.id;
 RETURN jsonb_build_object('ok',true,'already_paid',false,'expires_at',v_expires);
END; $$;
REVOKE ALL ON FUNCTION public.fulfill_infinitepay_order(uuid,text,text,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_infinitepay_order(uuid,text,text,integer) TO service_role;