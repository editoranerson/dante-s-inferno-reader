import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { type PlanType } from '@/lib/supabase';
import { getPlanInfo } from '@/lib/plans';
import { useServerFn } from '@tanstack/react-start';
import { createInfinitepayCheckout } from '@/lib/infinitepay.functions';
import { paidPlanSchema } from '@/lib/infinitepay';
import { Button } from '@/components/ui/button';

interface SubscribeModalProps {
  open: boolean;
  plan: PlanType | null;
  onClose: () => void;
}

export function SubscribeModal({ open, plan, onClose }: SubscribeModalProps) {
  const checkout = useServerFn(createInfinitepayCheckout);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planInfo = useMemo(() => (plan ? getPlanInfo(plan) : null), [plan]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);
  }, [open]);

  const goToCheckout = async () => {
    if (!plan || !planInfo || submitting) return;

    setError(null);
    setSubmitting(true);
    try {
      const paidPlan = paidPlanSchema.safeParse(plan);
      if (!paidPlan.success) return;
      const data = await checkout({ data: { plan: paidPlan.data } });
      if (!data.url) {
        setError(data.error || 'Não foi possível iniciar o pagamento.');
        return;
      }

      // Checkout hospedado: nenhum dado de cartão passa pelo aplicativo.
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Não foi possível iniciar o pagamento. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={planInfo ? `Comprar ${planInfo.name}` : 'Comprar plano'}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border bg-muted px-4 py-3">
          <span className="text-sm text-muted-foreground">Benefícios por 30 dias</span>
          <span className="font-display text-lg font-bold text-foreground">
            {planInfo?.priceLabel}
          </span>
        </div>

        <p className="text-sm text-muted-foreground">
          Pagamento único pela InfinitePay com Pix ou cartão. Sem renovação automática.
          Na renovação do mesmo plano, os 30 dias são somados ao período já pago.
        </p>

        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <Button
          type="button"
          onClick={goToCheckout}
          disabled={submitting}
          className="w-full" size="lg"
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Gerando link de pagamento...
            </>
          ) : (
            <>
              <ExternalLink size={16} /> Ir para o pagamento
            </>
          )}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
          <ShieldCheck size={13} className="shrink-0" /> Pagamento seguro processado pela InfinitePay. Seu plano é liberado
          automaticamente após a confirmação.
        </p>
      </div>
    </Modal>
  );
}
