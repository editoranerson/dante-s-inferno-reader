import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, RefreshCw, Coins, Zap, Download } from 'lucide-react';
import { navigateTo } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useServerFn } from '@tanstack/react-start';
import { checkInfinitepayPayment } from '@/lib/infinitepay.functions';
import { paymentReferenceSchema } from '@/lib/infinitepay';
import { Button } from '@/components/ui/button';

export function PaymentSuccessPage() {
  const { user, loading, refreshProfile } = useAuth();
  const check = useServerFn(checkInfinitepayPayment);
  const [status, setStatus] = useState<'checking' | 'pending' | 'paid' | 'error'>('pending');
  const [error, setError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof checkInfinitepayPayment>>['receipt']>(null);

  useEffect(() => {
    if (loading || !user) return;
    let canceled = false;
    const params = new URLSearchParams(window.location.search);
    const reference = paymentReferenceSchema.safeParse({
      orderId: params.get('order_nsu'), transactionNsu: params.get('transaction_nsu'), slug: params.get('slug'),
    });
    if (!reference.success) {
      setStatus('error');
      setError('O link não contém os dados da compra. Consulte seu saldo no perfil.');
      return;
    }
    setStatus('checking');
    setError(null);
    void check({ data: reference.data }).then(async (result) => {
      if (canceled) return;
      setStatus(result.status);
      setExpiresAt(result.expiresAt);
      setReceipt(result.receipt);
      setError(result.error);
      if (result.status === 'paid') await refreshProfile();
    }).catch(() => {
      if (!canceled) { setStatus('error'); setError('Não foi possível confirmar agora. Tente novamente.'); }
    });
    return () => { canceled = true; };
  }, [user?.id, loading, attempt]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        {status === 'checking' ? <Loader2 className="mx-auto mb-6 h-14 w-14 animate-spin text-primary" /> :
          status === 'paid' ? <CheckCircle2 className="mx-auto mb-6 h-14 w-14 text-primary" /> :
          <Clock className="mx-auto mb-6 h-14 w-14 text-muted-foreground" />}
        <h1 className="font-display text-3xl font-bold text-foreground">
          {status === 'paid' ? 'Pagamento confirmado' : status === 'checking' ? 'Confirmando pagamento' : 'Aguardando confirmação'}
        </h1>
        <p role="status" className="mt-3 text-muted-foreground">
          {!user && !loading ? 'Faça login na conta usada na compra para consultar seu pedido.' :
            error ?? (status === 'paid' ? 'Sua compra foi liberada.' : 'Sua compra será liberada após a confirmação da InfinitePay.')}
        </p>
        {receipt && <div className="mt-5 space-y-2 text-foreground">
          <p className="font-semibold">{receipt.name}</p>
          {receipt.dantes > 0 && <p className="flex items-center justify-center gap-2"><Coins size={18} />{receipt.dantes} Dantes adicionados</p>}
          {receipt.credits > 0 && <p className="flex items-center justify-center gap-2"><Zap size={18} />{receipt.credits} créditos de IA adicionados</p>}
          {receipt.fileUrl && <Button asChild><a href={receipt.fileUrl} download><Download />Baixar arquivo</a></Button>}
        </div>}
        {expiresAt && receipt?.hasPlan && <p className="mt-3 text-sm text-muted-foreground">Válido até {new Date(expiresAt).toLocaleDateString('pt-BR')}.</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {!user ? <Button onClick={() => navigateTo({ name: 'login' })}>Fazer login</Button> :
            status !== 'paid' && <Button disabled={status === 'checking'} onClick={() => setAttempt((n) => n + 1)}><RefreshCw /> Verificar pagamento</Button>}
          <Button variant="outline" onClick={() => navigateTo({ name: user ? 'profile' : 'home' })}>{user ? 'Ir para meu perfil' : 'Voltar para o início'}</Button>
          {receipt?.isShop && <Button variant="outline" onClick={() => navigateTo({ name: 'loja' })}>Voltar à loja</Button>}
        </div>
      </div>
    </div>
  );
}
