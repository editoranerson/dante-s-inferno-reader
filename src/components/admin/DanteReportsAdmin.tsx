import { useCallback, useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Ban, Check, ChevronLeft, ChevronRight, Flag, History, RefreshCw, Shield, ShieldOff, Trash2, Undo2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { manageDanteReport } from '@/lib/danteReports.functions';
import { canPenalizeReport, formatModerationBlock, SUSPENSION_OPTIONS, type ReportAction, type ReporterType, type SuspensionDuration } from '@/lib/danteReports';

interface ReportProfile {
  full_name: string; email: string | null; dante_immunity: boolean | null; dante_blocked_until: string | null;
}
interface AuditAction { id: string; action: string; note: string; created_at: string; block_until: string | null }
interface DanteReport {
  id: string; user_id: string; user_message: string; dante_response: string | null;
  reason_type: string; severity: string; status: string; admin_notes: string | null; created_at: string;
  reporter_type: ReporterType; reported_message_id: string | null; automatic_block_until: string | null;
  profiles: ReportProfile | ReportProfile[] | null; dante_report_actions: AuditAction[];
}
const REASONS: Record<string, string> = { insult: 'Ofensa', threat_violence: 'Ameaça', jailbreak: 'Tentativa de jailbreak', other: 'Outro' };
const STATUS: Record<string, string> = { pending: 'Pendente', reviewed: 'Resolvida', ignored: 'Ignorada', banned: 'Suspensão aplicada' };
const SEVERITY: Record<string, string> = { low: 'Baixa', medium: 'Média', high: 'Alta', critical: 'Crítica' };
const ACTIONS: Record<string, string> = { review: 'Resolvida', ignore: 'Ignorada', reopen: 'Reaberta', warn: 'Advertência enviada', suspend: 'Suspensão aplicada', unblock: 'Desbloqueio', immunity_on: 'Imunidade ativada', immunity_off: 'Imunidade removida', delete_message: 'Mensagem excluída' };
const ORIGINS = [ { value: 'all', label: 'Todas' }, { value: 'dante', label: 'Dante → usuário' }, { value: 'user', label: 'Usuário → Dante' }, { value: 'legacy', label: 'Antigas' } ];
const PAGE_SIZE = 25;

export function DanteReportsAdmin() {
  const { toast } = useToast();
  const manage = useServerFn(manageDanteReport);
  const [reports, setReports] = useState<DanteReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('pending');
  const [origin, setOrigin] = useState('all');
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [durations, setDurations] = useState<Record<string, SuspensionDuration>>({});
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      let query = supabase.from('dante_reports')
        .select('*, profiles(full_name, email, dante_immunity, dante_blocked_until), dante_report_actions(id, action, note, created_at, block_until)')
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
      if (filter !== 'all') query = query.eq('status', filter);
      if (origin !== 'all') query = query.eq('reporter_type', origin);
      const { data, error: queryError } = await query;
      if (queryError) throw queryError;
      setMore((data?.length ?? 0) > PAGE_SIZE);
      setReports(((data ?? []) as DanteReport[]).slice(0, PAGE_SIZE));
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível carregar as denúncias.'); }
    finally { setLoading(false); }
  }, [filter, origin, page]);
  useEffect(() => { void load(); }, [load]);

  const act = async (report: DanteReport, action: ReportAction) => {
    if (busy) return;
    const note = (notes[report.id] ?? report.admin_notes ?? '').trim();
    const duration = durations[report.id] ?? '24h';
    if (action === 'warn' && !note) return toast('Escreva a advertência antes de enviar.', 'error');
    const prompt = action === 'suspend' ? `Suspender este usuário ${duration === 'permanent' ? 'permanentemente' : `por ${SUSPENSION_OPTIONS.find(o => o.value === duration)?.label}`}?`
      : action === 'delete_message' ? 'Excluir somente a mensagem denunciada? O texto continuará preservado nesta denúncia.'
      : action === 'warn' ? `Enviar esta advertência ao usuário?\n\n${note}` : null;
    if (prompt && !window.confirm(prompt)) return;
    setBusy(report.id);
    try {
      await manage({ data: { reportId: report.id, action, note, duration } });
      toast(ACTIONS[action] ?? 'Denúncia atualizada.', 'success');
      setNotes(prev => { const next = { ...prev }; delete next[report.id]; return next; });
      await load();
    } catch (e) { toast(e instanceof Error ? e.message : 'Não foi possível aplicar a ação.', 'error'); }
    finally { setBusy(''); }
  };

  return <section className="text-foreground">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-xl font-semibold">Denúncias e moderação</h2>
      <div className="flex items-center gap-2">
        <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }} aria-label="Status das denúncias">
          <option value="pending">Pendentes</option><option value="reviewed">Resolvidas</option><option value="ignored">Ignoradas</option><option value="banned">Com suspensão</option><option value="all">Todos os status</option>
        </select>
        <Button variant="outline" size="icon" disabled={loading || !!busy} onClick={() => void load()} title="Atualizar denúncias" aria-label="Atualizar denúncias"><RefreshCw className={loading ? 'animate-spin' : ''} /></Button>
      </div>
    </div>
    <div className="mb-5 flex flex-wrap gap-2" aria-label="Origem da denúncia">
      {ORIGINS.map(o => <Button key={o.value} size="sm" variant={origin === o.value ? 'default' : 'outline'} aria-pressed={origin === o.value} onClick={() => { setOrigin(o.value); setPage(0); }}>{o.label}</Button>)}
    </div>
    {error ? <div role="alert" className="py-8 text-destructive">{error}<Button className="ml-2" variant="outline" onClick={() => void load()}>Tentar novamente</Button></div>
      : loading ? <p role="status" className="py-12 text-center text-muted-foreground">Carregando denúncias...</p>
      : reports.length === 0 ? <div className="py-12 text-center text-muted-foreground"><Flag className="mx-auto mb-3" /><p>Nenhuma denúncia neste filtro.</p></div>
      : <div className="space-y-4">{reports.map(report => {
        const profile = Array.isArray(report.profiles) ? report.profiles[0] : report.profiles;
        const blocked = !!profile?.dante_blocked_until && new Date(profile.dante_blocked_until).getTime() > Date.now();
        const canPunish = canPenalizeReport(report.reporter_type);
        const disabled = !!busy;
        const audit = [...(report.dante_report_actions ?? [])].sort((a,b) => b.created_at.localeCompare(a.created_at));
        return <article key={report.id} className="rounded-lg border border-border bg-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className={`text-sm font-semibold ${canPunish ? 'text-destructive' : 'text-primary'}`}>{canPunish ? 'Dante denunciou o usuário' : report.reporter_type === 'user' ? 'Usuário denunciou o Dante' : 'Denúncia antiga · origem não informada'}</span>
            <span className="rounded-md bg-muted px-2 py-1 text-xs">{STATUS[report.status] ?? report.status}</span>
          </div>
          <h3 className="break-words font-semibold">{profile?.full_name || 'Usuário removido'}</h3>
          <p className="break-all text-xs text-muted-foreground">{profile?.email || report.user_id}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{REASONS[report.reason_type] ?? report.reason_type}</span><span>Gravidade: {SEVERITY[report.severity] ?? report.severity}</span><time>{new Date(report.created_at).toLocaleString('pt-BR')}</time></div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className={blocked ? 'text-destructive' : 'text-muted-foreground'}>{formatModerationBlock(profile?.dante_blocked_until ?? null)}</span>
            {profile?.dante_immunity && <span className="text-primary">Imune a bloqueios automáticos</span>}
            {report.automatic_block_until && <span className="text-muted-foreground">Dante aplicou: {formatModerationBlock(report.automatic_block_until)}</span>}
          </div>
          <div className="mt-4 grid gap-4 border-y border-border py-4 lg:grid-cols-2">
            <div className="min-w-0"><p className={`mb-2 text-xs font-semibold ${canPunish ? 'text-destructive' : 'text-muted-foreground'}`}>Mensagem do usuário{canPunish ? ' · denunciada' : ''}</p><p className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">{report.user_message}</p></div>
            <div className="min-w-0"><p className={`mb-2 text-xs font-semibold ${!canPunish ? 'text-primary' : 'text-muted-foreground'}`}>Resposta do Dante{report.reporter_type === 'user' ? ' · denunciada' : ''}</p><p className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">{report.dante_response || 'Sem resposta registrada.'}</p></div>
          </div>
          <label className="mt-4 block text-xs font-medium" htmlFor={`note-${report.id}`}>{canPunish ? 'Nota interna / texto da advertência' : 'Nota interna'}</label>
          <textarea id={`note-${report.id}`} className="mt-2 w-full rounded-md border border-input bg-background p-3 text-sm" rows={2} maxLength={2000} disabled={disabled} value={notes[report.id] ?? report.admin_notes ?? ''} onChange={e => setNotes(prev => ({ ...prev, [report.id]: e.target.value }))} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={disabled} onClick={() => void act(report, 'review')}><Check />Resolver</Button>
            <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void act(report, 'ignore')}><X />Ignorar</Button>
            {report.status !== 'pending' && <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void act(report, 'reopen')}><Undo2 />Reabrir</Button>}
            <Button size="sm" variant="outline" disabled={disabled || !report.reported_message_id} title={report.reported_message_id ? 'Excluir a mensagem denunciada' : 'Sem mensagem exata vinculada; exclusão indisponível'} onClick={() => void act(report, 'delete_message')}><Trash2 />Excluir mensagem</Button>
            {canPunish && <Button size="sm" variant="outline" disabled={disabled} onClick={() => void act(report, 'warn')}><Flag />Advertir</Button>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {canPunish && <><select aria-label="Duração da suspensão" className="h-8 rounded-md border border-input bg-background px-2 text-xs" disabled={disabled} value={durations[report.id] ?? '24h'} onChange={e => setDurations(prev => ({ ...prev, [report.id]: e.target.value as SuspensionDuration }))}>{SUSPENSION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><Button size="sm" variant="destructive" disabled={disabled} onClick={() => void act(report, 'suspend')}><Ban />Suspender</Button></>}
            {blocked && <Button size="sm" variant="outline" disabled={disabled} onClick={() => void act(report, 'unblock')}><Undo2 />Desbloquear</Button>}
            <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void act(report, profile?.dante_immunity ? 'immunity_off' : 'immunity_on')}>{profile?.dante_immunity ? <ShieldOff /> : <Shield />}{profile?.dante_immunity ? 'Remover imunidade' : 'Imunizar'}</Button>
          </div>
          {audit.length > 0 && <details className="mt-4 border-t border-border pt-3"><summary className="cursor-pointer text-xs text-muted-foreground"><History className="mr-1 inline h-3.5 w-3.5" />Histórico de decisões ({audit.length})</summary><ol className="mt-3 space-y-3">{audit.map(a => <li key={a.id} className="text-xs"><p className="font-semibold">{ACTIONS[a.action] ?? a.action} · {new Date(a.created_at).toLocaleString('pt-BR')}</p>{a.note && <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{a.note}</p>}{a.block_until && <p>{formatModerationBlock(a.block_until)}</p>}</li>)}</ol></details>}
          {busy === report.id && <p role="status" className="mt-3 text-xs text-muted-foreground">Aplicando decisão...</p>}
        </article>;
      })}</div>}
    <div className="mt-5 flex items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={page === 0 || loading || !!busy} onClick={() => setPage(p => p - 1)}><ChevronLeft />Anterior</Button><span className="text-xs text-muted-foreground">Página {page + 1}</span><Button variant="outline" size="sm" disabled={!more || loading || !!busy} onClick={() => setPage(p => p + 1)}>Próxima<ChevronRight /></Button></div>
  </section>;
}
