import { useEffect, useState } from "react";
import { Flag, LoaderCircle } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { submitDanteReport } from "@/lib/danteReports.functions";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DANTE_REPORT_REASON_OPTIONS,
  type DanteReportReason,
} from "@/lib/danteReports";

export interface DanteReportTarget {
  id: string;
  userMessage: string;
  danteResponse: string;
  sessionId: string | null;
}

export function DanteReportDialog({
  target,
  onClose,
}: {
  target: DanteReportTarget | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const submitReport = useServerFn(submitDanteReport);
  const [reason, setReason] = useState<DanteReportReason | "">("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReason("");
    setBusy(false);
  }, [target?.id]);

  const submit = async () => {
    if (!target || !user || !reason || busy) return;
    setBusy(true);
    try {
      await submitReport({ data: { messageId: target.id, reason } });
      toast("Denúncia enviada com sucesso.", "success");
      onClose();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível enviar a denúncia.", "error");
    } finally { setBusy(false); }
  };

  return (
    <Dialog
      open={!!target}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Flag size={18} className="text-rose-300" /> Denunciar resposta do Dante
          </DialogTitle>
          <DialogDescription className="text-grape-200/60">
            Escolha o motivo. A denúncia será enviada para revisão do administrador.
          </DialogDescription>
        </DialogHeader>

        <blockquote className="max-h-28 overflow-auto border-l-2 border-primary pl-3 text-sm text-muted-foreground whitespace-pre-wrap break-words">{target?.danteResponse}</blockquote>

        <fieldset className="space-y-2" disabled={busy}>
          <legend className="sr-only">Motivo da denúncia</legend>
          {DANTE_REPORT_REASON_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${reason === option.value ? "border-rose-400/50 bg-rose-500/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
            >
              <input
                type="radio"
                name="dante-report-reason"
                value={option.value}
                checked={reason === option.value}
                onChange={() => setReason(option.value)}
                className="mt-1 accent-rose-400"
              />
              <span>
                <span className="block text-sm font-semibold">{option.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-grape-200/55">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="outline"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </Button>
          <Button variant="destructive"
            type="button"
            onClick={submit}
            disabled={!reason || busy || !user}
          >
            {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Flag size={15} />}
            {busy ? "Enviando..." : "Enviar denúncia"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
