ALTER TABLE public.shop_items ADD COLUMN purchase_mode text NOT NULL DEFAULT 'dantes', ADD COLUMN price_cents integer NOT NULL DEFAULT 0, ADD COLUMN dantes_amount integer NOT NULL DEFAULT 0;
ALTER TABLE public.shop_items DROP CONSTRAINT shop_items_reward_type_check;
ALTER TABLE public.payment_orders ADD COLUMN shop_item_id uuid REFERENCES public.shop_items(id), ADD COLUMN shop_snapshot jsonb, ADD COLUMN stock_reserved boolean NOT NULL DEFAULT false;
CREATE INDEX payment_orders_shop_item_idx ON public.payment_orders(shop_item_id);
ALTER TABLE public.shop_redemptions ADD COLUMN payment_order_id uuid UNIQUE REFERENCES public.payment_orders(id);
DROP POLICY shop_item_insert_admin ON public.shop_items;
DROP POLICY shop_item_update_admin ON public.shop_items;
DROP POLICY shop_item_delete_admin ON public.shop_items;
CREATE POLICY shop_item_insert_admin ON public.shop_items FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin(auth.uid())));
CREATE POLICY shop_item_update_admin ON public.shop_items FOR UPDATE TO authenticated USING ((SELECT public.is_admin(auth.uid()))) WITH CHECK ((SELECT public.is_admin(auth.uid())));
CREATE POLICY shop_item_delete_admin ON public.shop_items FOR DELETE TO authenticated USING ((SELECT public.is_admin(auth.uid())));
CREATE OR REPLACE FUNCTION public.validate_shop_item() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.reward_type NOT IN ('giftcard','file','card','credits','dantes','combo') OR NEW.purchase_mode NOT IN ('dantes','money','both') THEN RAISE EXCEPTION 'Tipo ou pagamento inválido'; END IF;
 IF NEW.stock < -1 OR NEW.price_dantes < 0 OR NEW.price_cents < 0 OR NEW.dantes_amount < 0 OR coalesce(NEW.credits_amount,0) < 0 THEN RAISE EXCEPTION 'Valores inválidos'; END IF;
 IF NEW.purchase_mode IN ('dantes','both') AND NEW.price_dantes < 1 THEN RAISE EXCEPTION 'Informe o preço em Dantes'; END IF;
 IF NEW.purchase_mode IN ('money','both') AND NEW.price_cents < 100 THEN RAISE EXCEPTION 'Preço em dinheiro deve ser no mínimo R$ 1,00'; END IF;
 IF NEW.reward_type IN ('dantes','combo') AND NEW.dantes_amount < 1 THEN RAISE EXCEPTION 'Informe a quantidade de Dantes'; END IF;
 IF NEW.reward_type IN ('credits','combo') AND coalesce(NEW.credits_amount,0) < 1 THEN RAISE EXCEPTION 'Informe a quantidade de créditos'; END IF;
 IF NEW.reward_type='card' AND NEW.card_id IS NULL THEN RAISE EXCEPTION 'Selecione uma carta'; END IF;
 IF NEW.reward_type='file' AND coalesce(NEW.file_url,'')='' THEN RAISE EXCEPTION 'Informe o arquivo'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_shop_item BEFORE INSERT OR UPDATE ON public.shop_items FOR EACH ROW EXECUTE FUNCTION public.validate_shop_item();
CREATE OR REPLACE FUNCTION public.redeem_shop_item(p_item_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_item public.shop_items; v_points integer; v_id uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login'; END IF;
 SELECT * INTO v_item FROM public.shop_items WHERE id=p_item_id AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Item não encontrado ou inativo'; END IF;
 IF v_item.purchase_mode NOT IN ('dantes','both') THEN RAISE EXCEPTION 'Este item aceita somente dinheiro'; END IF;
 IF v_item.stock=0 THEN RAISE EXCEPTION 'Item sem estoque'; END IF;
 SELECT points INTO v_points FROM public.profiles WHERE id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado'; END IF;
 IF v_points<v_item.price_dantes THEN RAISE EXCEPTION 'Dantes insuficientes'; END IF;
 UPDATE public.profiles SET points=coalesce(points,0)-v_item.price_dantes+CASE WHEN v_item.reward_type IN ('dantes','combo') THEN v_item.dantes_amount ELSE 0 END,
 credits=coalesce(credits,0)+CASE WHEN v_item.reward_type IN ('credits','combo') THEN v_item.credits_amount ELSE 0 END WHERE id=auth.uid();
 IF v_item.stock>0 THEN UPDATE public.shop_items SET stock=stock-1 WHERE id=p_item_id; END IF;
 INSERT INTO public.shop_redemptions(user_id,item_id,status) VALUES(auth.uid(),p_item_id,CASE WHEN v_item.reward_type='giftcard' THEN 'pendente' ELSE 'pago' END) RETURNING id INTO v_id;
 IF v_item.reward_type='card' THEN INSERT INTO public.user_cards(user_id,card_id) VALUES(auth.uid(),v_item.card_id) ON CONFLICT(user_id,card_id) DO UPDATE SET quantity=public.user_cards.quantity+1; END IF;
 RETURN jsonb_build_object('success',true,'redemption_id',v_id,'reward_type',v_item.reward_type,'file_url',v_item.file_url,'credits_amount',v_item.credits_amount,'dantes_amount',v_item.dantes_amount);
END; $$;
REVOKE ALL ON FUNCTION public.redeem_shop_item(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.redeem_shop_item(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.create_shop_payment_order(p_user_id uuid,p_item_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE i public.shop_items; o public.payment_orders; v_amb uuid; v_pct numeric; v_final integer;
BEGIN
 IF coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT * INTO i FROM public.shop_items WHERE id=p_item_id AND is_active FOR UPDATE;
 IF NOT FOUND OR i.purchase_mode NOT IN ('money','both') THEN RAISE EXCEPTION 'Compra em dinheiro indisponível'; END IF;
 IF i.stock=0 THEN RAISE EXCEPTION 'Item sem estoque'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_user_id) THEN RAISE EXCEPTION 'Perfil não encontrado'; END IF;
 SELECT ambassador_id INTO v_amb FROM public.affiliate_referrals WHERE referred_id=p_user_id ORDER BY created_at DESC LIMIT 1;
 SELECT discount_percent INTO v_pct FROM public.affiliate_custom_rules WHERE ambassador_id=v_amb;
 v_final:=greatest(100,round(i.price_cents*(100-least(90,greatest(0,floor(coalesce(v_pct,0)))))/100)::integer);
 INSERT INTO public.payment_orders(user_id,shop_item_id,shop_snapshot,stock_reserved,amount_cents,original_amount_cents,discount_cents,dantes_amount,credits_amount,ambassador_id)
 VALUES(p_user_id,i.id,jsonb_build_object('name',i.name,'reward_type',i.reward_type,'file_url',i.file_url,'card_id',i.card_id),i.stock>0,v_final,i.price_cents,i.price_cents-v_final,CASE WHEN i.reward_type IN ('dantes','combo') THEN i.dantes_amount ELSE 0 END,CASE WHEN i.reward_type IN ('credits','combo') THEN i.credits_amount ELSE 0 END,v_amb) RETURNING * INTO o;
 IF i.stock>0 THEN UPDATE public.shop_items SET stock=stock-1 WHERE id=i.id; END IF;
 RETURN jsonb_build_object('id',o.id,'amount_cents',o.amount_cents,'name',i.name);
END; $$;
REVOKE ALL ON FUNCTION public.create_shop_payment_order(uuid,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_shop_payment_order(uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.cancel_unlinked_shop_order(p_order_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.payment_orders;
BEGIN
 IF coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT * INTO o FROM public.payment_orders WHERE id=p_order_id FOR UPDATE;
 IF FOUND AND o.status='pending' AND o.checkout_url IS NULL AND o.shop_item_id IS NOT NULL THEN
  IF o.stock_reserved THEN UPDATE public.shop_items SET stock=stock+1 WHERE id=o.shop_item_id AND stock>=0; END IF;
  UPDATE public.payment_orders SET status='cancelled',stock_reserved=false,updated_at=now() WHERE id=o.id;
 END IF;
END; $$;
REVOKE ALL ON FUNCTION public.cancel_unlinked_shop_order(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_unlinked_shop_order(uuid) TO service_role;
ALTER FUNCTION public.fulfill_infinitepay_order(uuid,text,text,integer) RENAME TO fulfill_infinitepay_order_core;
REVOKE ALL ON FUNCTION public.fulfill_infinitepay_order_core(uuid,text,text,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_infinitepay_order_core(uuid,text,text,integer) TO service_role;
CREATE OR REPLACE FUNCTION public.fulfill_infinitepay_order(p_order_id uuid,p_transaction_nsu text,p_invoice_slug text,p_amount_cents integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.payment_orders; result jsonb; kind text;
BEGIN
 IF coalesce(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT * INTO o FROM public.payment_orders WHERE id=p_order_id FOR UPDATE;
 result:=public.fulfill_infinitepay_order_core(p_order_id,p_transaction_nsu,p_invoice_slug,p_amount_cents);
 IF o.shop_item_id IS NOT NULL AND o.status<>'paid' THEN
  kind:=o.shop_snapshot->>'reward_type';
  IF kind='card' THEN INSERT INTO public.user_cards(user_id,card_id) VALUES(o.user_id,(o.shop_snapshot->>'card_id')::uuid) ON CONFLICT(user_id,card_id) DO UPDATE SET quantity=public.user_cards.quantity+1; END IF;
  INSERT INTO public.shop_redemptions(user_id,item_id,status,payment_order_id) VALUES(o.user_id,o.shop_item_id,CASE WHEN kind='giftcard' THEN 'pendente' ELSE 'pago' END,o.id);
  UPDATE public.payment_orders SET stock_reserved=false WHERE id=o.id;
 END IF;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.fulfill_infinitepay_order(uuid,text,text,integer) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_infinitepay_order(uuid,text,text,integer) TO service_role;