import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Flag } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { acknowledgeDanteWarning } from '@/lib/danteReports.functions';

interface Warning { id: string; message: string; created_at: string }
export function DanteModerationWarnings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const acknowledge = useServerFn(acknowledgeDanteWarning);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.from('dante_warnings').select('id,message,created_at').eq('user_id', user.id)
      .is('acknowledged_at', null).order('created_at', { ascending: true }).limit(20)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) toast('Não foi possível carregar os avisos da moderação.', 'error');
        else setWarnings(data ?? []);
      });
    return () => { active = false; };
  }, [user?.id, toast]);
  const current = warnings[0];
  if (!current) return null;
  return <aside role="alert" className="border-b border-border bg-muted px-4 py-3 text-foreground">
    <p className="mb-1 flex items-center gap-2 text-sm font-semibold"><Flag size={16} />Aviso da moderação</p>
    <p className="max-h-32 overflow-auto whitespace-pre-wrap break-words text-sm">{current.message}</p>
    <Button size="sm" variant="outline" className="mt-2" disabled={busy} onClick={async () => {
      setBusy(true);
      try { await acknowledge({ data: { warningId: current.id } }); setWarnings(prev => prev.filter(w => w.id !== current.id)); }
      catch (e) { toast(e instanceof Error ? e.message : 'Não foi possível confirmar o aviso.', 'error'); }
      finally { setBusy(false); }
    }}>{busy ? 'Confirmando...' : 'Estou ciente'}</Button>
  </aside>;
}