import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyCampaignCredits } from "@/lib/creditCampaigns.functions";
import { activeCampaignBalance } from "@/lib/creditCampaigns";
import { useState, useRef, useEffect, useCallback } from "react";
import danteAvatar from "@/assets/dante-avatar.webp";
import {
  X,
  Rocket,
  LogIn,
  UserPlus,
  Coins,
  Zap,
  Moon,
  Power,
  Copy,
  Check,
  Coffee,
  Clock,
  Flag,
  Menu,
  Archive,
  ArchiveRestore,
  LoaderCircle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";
import { navigateTo } from "@/lib/router";
import { supabase, SUPABASE_URL } from "@/lib/supabase";
import type { ChatMessage } from "@/lib/supabase";
import { fetchDanteBreaks, findActiveBreak, type DanteBreak } from "@/lib/danteBreaks";
import { fetchDantePower, type DantePowerState } from "@/lib/dantePower";
import { DanteProfileModal } from "@/components/DanteProfileModal";
import { CoffeeReceiptCard } from "@/components/CoffeeReceiptCard";
import { DanteReportDialog, type DanteReportTarget } from "@/components/DanteReportDialog";
import { findReportUserMessage, isPersistedMessageId } from "@/lib/danteReports";
import { DanteModerationWarnings } from "@/components/DanteModerationWarnings";
import { Button } from "@/components/ui/button";
import { ChatSessionsDrawer } from "@/components/ChatSessionsDrawer";
import { canSendToSession, fetchChatSessions, fetchSessionLimit, mutateChatSession, sessionHistoryScope, type ChatSession } from "@/lib/chatSessions";
import { getSelectedWallpaper } from "@/lib/wallpapers";
import { getMessageQuotaState } from "@/lib/messageQuota";
import {
  formatBlockCountdown,
  getActiveDanteBlock,
  parseCoffeeReceipt,
  type CoffeeDonationEvent,
  type CoffeeReceipt,
  type DanteBlock,
} from "@/lib/danteCoffee";
import { EmbedFrame } from "@/components/showcase/EmbedFrame";
import {
  CHAT_AD_INTERVAL,
  drawBanner,
  fetchActiveBanners,
  getLastShown,
  resolveUserPlan,
  setLastShown,
  type AdBanner,
} from "@/lib/showcase";

interface UIMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  receipt?: CoffeeReceipt;
}

const DANTE_GRADIENT = "linear-gradient(135deg, #7F00FF, #FF007F)";

function createClientDateTime(now = new Date()) {
  const date = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);
  const time = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(now);
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(now);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return {
    context: `Hoje é ${date} (${weekday}), horário local: ${time} (fuso ${timezone}).`,
  };
}

function Sarcasmometer({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const gradient = "linear-gradient(to right, #38BDF8, #B5E853, #FFC226, #FF8C42, #EF4444)";
  return (
    <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
      <div
        className="relative h-2 flex-1 overflow-hidden rounded-full"
        style={{ background: gradient }}
      >
        <div
          className="absolute top-1/2 -translate-y-1/2 text-xs leading-none transition-all duration-500 ease-out"
          style={{ left: `calc(${clamped}% - 8px)` }}
        >
          ⚡
        </div>
      </div>
    </div>
  );
}

export function DanteChat() {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [wallpaper, setWallpaper] = useState("");
  useEffect(() => {
    const sync = () => setWallpaper(getSelectedWallpaper());
    sync();
    window.addEventListener("dante-wallpaper", sync);
    return () => window.removeEventListener("dante-wallpaper", sync);
  }, []);
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [credits, setCredits] = useState<number>(0);
  const [breaks, setBreaks] = useState<DanteBreak[]>([]);
  const [activeBreak, setActiveBreak] = useState<DanteBreak | null>(null);
  const [powerState, setPowerState] = useState<DantePowerState>({ enabled: true, message: "" });
  const [sarcasmScore, setSarcasmScore] = useState<number | null>(null);
  const [danteBlock, setDanteBlock] = useState<DanteBlock | null>(null);
  const [blockNow, setBlockNow] = useState(Date.now());
  const fetchCampaignCredits = useServerFn(getMyCampaignCredits);
  const campaignCredits = useQuery({ queryKey: ["campaign-credits", user?.id], queryFn: () => fetchCampaignCredits(), enabled: !!user, refetchInterval: open ? 30000 : false });
  const bonus = activeCampaignBalance(campaignCredits.data ?? [], blockNow);
  const [chatInserts, setChatInserts] = useState<Record<string, AdBanner>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<DanteReportTarget | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [legacySelected, setLegacySelected] = useState(false);
  const [hasLegacy, setHasLegacy] = useState(false);
  const [showSessions, setShowSessions] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState("");
  const [sessionLimit, setSessionLimit] = useState<number | null>(null);
  const [pendingSessionIds, setPendingSessionIds] = useState<Set<string>>(new Set());
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyLimit, setHistoryLimit] = useState(100);
  const [hasOlder, setHasOlder] = useState(false);
  const selectedSession = sessions.find((item) => item.id === selectedSessionId) ?? null;
  const sessionWritable = canSendToSession(selectedSession) && !legacySelected;
  const historyRequestRef = useRef(0);
  const interactionsRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast("Mensagem copiada para a área de transferência!", "info");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast("Não foi possível copiar a mensagem.", "error");
    }
  };

  const openReportDialog = (message: UIMessage) => {
    if (!isPersistedMessageId(message.id)) {
      toast("Reabra a conversa para denunciar a resposta salva no histórico.", "info");
      return;
    }
    setReportTarget({
      id: message.id,
      userMessage: findReportUserMessage(messages, message.id),
      danteResponse: message.content,
      sessionId: selectedSessionId,
    });
  };

  const handleCoffeeDonated = async ({ receipt }: CoffeeDonationEvent) => {
    setShowProfile(false);
    const receiptId = `coffee-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: receiptId,
        role: "user",
        content: "",
        receipt,
      },
    ]);
    setLoading(true);
    setSarcasmScore(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        toast(
          "Sessão expirada. O recibo foi salvo; faça login novamente para ouvir o Dante.",
          "error",
        );
        return;
      }

      const res = await fetch(`${SUPABASE_URL}/functions/v1/chat-dante`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.session.access_token}`,
        },
        body: JSON.stringify({
          event_type: "coffee_donation",
          session_id: selectedSessionId,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
        error?: string;
        coffee_receipt?: CoffeeReceipt;
        assistant_message_id?: string;
      } | null;

      if (!res.ok || !data || data.error || typeof data.reply !== "string") {
        console.error(
          "[DanteChat] Coffee donation acknowledgement error:",
          res.status,
          data?.error,
        );
        toast("Café entregue e recibo salvo, mas o Dante não conseguiu agradecer agora.", "error");
        return;
      }

      const confirmedReply = data.reply;
      const confirmedReceipt = data.coffee_receipt ?? receipt;
      setMessages((prev) => [
        ...prev.map((message) => message.id === receiptId ? { ...message, receipt: confirmedReceipt } : message),
        {
          id: typeof data.assistant_message_id === "string" ? data.assistant_message_id : `coffee-ai-${Date.now()}`,
          role: "assistant",
          content: confirmedReply,
        },
      ]);
    } catch (error) {
      console.error("[DanteChat] Coffee donation connection error:", error);
      toast("Café entregue e recibo salvo, mas a conexão caiu antes do agradecimento.", "error");
    } finally {
      setLoading(false);
      setSarcasmScore(null);
      await refreshProfile();
    }
  };

  const loadSessions = useCallback(async () => {
    if (!user) return;
    setSessionsLoading(true);
    setSessionsError("");
    try {
      const [rows, limit, legacy, reports] = await Promise.all([
        fetchChatSessions(user.id),
        fetchSessionLimit(user.id),
        supabase.from("chat_messages").select("id").eq("user_id", user.id).is("session_id", null).limit(1),
        supabase.rpc("my_pending_report_sessions"),
      ]);
      setSessions(rows);
      setSessionLimit(limit);
      setHasLegacy(!!legacy.data?.length);
      setPendingSessionIds(new Set((reports.data ?? []).flatMap((report: { session_id: unknown }) => typeof report.session_id === "string" ? [report.session_id] : [])));
      return rows;
    } catch (error) {
      setSessionsError(error instanceof Error ? error.message : "Não foi possível carregar suas sessões.");
    } finally {
      setSessionsLoading(false);
    }
  }, [user?.id]);

  const selectSession = (id: string | null) => {
    if (loading) return;
    historyRequestRef.current += 1;
    setSelectedSessionId(id);
    setLegacySelected(id === null);
    setMessages([]);
    setInput("");
    setSarcasmScore(null);
    setChatInserts({});
    interactionsRef.current = 0;
    setHistoryLimit(100);
    setShowSessions(false);
  };

  const sessionsChanged = async (newId?: string) => {
    const rows = await loadSessions();
    if (newId) selectSession(newId);
    else if (selectedSessionId && rows && !rows.some((row) => row.id === selectedSessionId)) {
      setSelectedSessionId(null);
      setLegacySelected(false);
      setMessages([]);
      setShowSessions(true);
    }
  };

  const loadHistory = useCallback(async () => {
    if (!user || (!selectedSessionId && !legacySelected)) return;
    const request = ++historyRequestRef.current;
    setHistoryLoading(true);
    setHistoryError("");
    let query = supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", user.id);
    const scope = sessionHistoryScope(selectedSessionId);
    query = scope ? query.eq(scope.column, scope.value) : query.is("session_id", null);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(historyLimit);
    if (request !== historyRequestRef.current) return;
    setHistoryLoading(false);
    if (error) {
      setHistoryError("Não foi possível carregar esta conversa. Tente novamente.");
      return;
    }
    setHasOlder((data?.length ?? 0) === historyLimit);
    if (data) {
      const rows = (data as ChatMessage[]).reverse();
      rows.sort((a, b) => {
        const ta = new Date(a.created_at).getTime();
        const tb = new Date(b.created_at).getTime();
        if (ta !== tb) return ta - tb;
        return a.role === "user" ? -1 : 1;
      });
      setMessages(
        rows.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          receipt: parseCoffeeReceipt(m.content) ?? undefined,
        })),
      );
    }
  }, [user?.id, selectedSessionId, legacySelected, historyLimit]);

  useEffect(() => {
    if (open && user) {
      if (profile) setCredits(profile.credits ?? 0);
    }
  }, [open, user, profile]);

  useEffect(() => {
    if (open && user) void loadSessions();
  }, [open, user?.id, loadSessions]);

  useEffect(() => {
    if (open && !showSessions) void loadHistory();
    return () => { historyRequestRef.current += 1; };
  }, [open, showSessions, loadHistory]);

  useEffect(() => {
    setSelectedSessionId(null);
    setLegacySelected(false);
    setSessions([]);
    setMessages([]);
    setShowSessions(true);
  }, [user?.id]);

  useEffect(() => {
    if (!open) return;
    setDanteBlock(isAdmin ? null : getActiveDanteBlock(profile));
    setBlockNow(Date.now());
  }, [open, profile, isAdmin]);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      const now = Date.now();
      setBlockNow(now);
      if (danteBlock && new Date(danteBlock.until).getTime() <= now) setDanteBlock(null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [open, danteBlock]);

  useEffect(() => {
    if (!open || isAdmin) return;
    let cancelled = false;
    const refreshPower = async () => {
      const state = await fetchDantePower();
      if (!cancelled) setPowerState(state);
    };
    fetchDanteBreaks(true).then((rows) => {
      if (!cancelled) setBreaks(rows);
    });
    void refreshPower();
    const id = setInterval(() => void refreshPower(), 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [open, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      setActiveBreak(null);
      return;
    }
    const update = () => setActiveBreak(findActiveBreak(breaks));
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [breaks, isAdmin]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const powerOff = !isAdmin && !powerState.enabled;
  const quota = getMessageQuotaState(profile, isAdmin);
  const quotaExhaustion = !profile || isAdmin || bonus.total > 0
    ? null
    : quota.exhaustion === "monthly"
      ? "monthly"
      : credits <= 0
        ? "daily"
        : quota.exhaustion;
  const quotaRenewalLabel = quota.renewalAt
    ? new Date(quota.renewalAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "o próximo ciclo";

  const maybeShowChatAd = async (anchorId: string) => {
    interactionsRef.current += 1;
    const plan = resolveUserPlan(profile);
    const interval = CHAT_AD_INTERVAL[plan] ?? 2;
    if (interactionsRef.current % interval !== 0) return;
    const rows = await fetchActiveBanners();
    const pool = rows.filter((b) => b.placement === "html");
    const banner = drawBanner(pool, plan, "chat", getLastShown("dante-conversa"));
    if (!banner) return;
    setLastShown("dante-conversa", banner.id);
    setChatInserts((prev) => ({ ...prev, [anchorId]: banner }));
  };

  const sendMessage = async () => {
    if (!input.trim() || loading || historyLoading || !sessionWritable || !user || activeBreak || powerOff || danteBlock || quotaExhaustion) return;

    const userMsg: UIMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: input.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setSarcasmScore(null);

    try {
      if (!isAdmin) {
        const latestPower = await fetchDantePower();
        setPowerState(latestPower);
        if (!latestPower.enabled) {
          setMessages((prev) => prev.filter((message) => message.id !== userMsg.id));
          setInput(userMsg.content);
          return;
        }
      }

      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        toast("Sessão expirada. Faça login novamente.", "error");
        return;
      }

      const res = await fetch(`${SUPABASE_URL}/functions/v1/chat-dante`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.session.access_token}`,
        },
        body: JSON.stringify({
          message: userMsg.content,
          client_datetime: createClientDateTime(),
          session_id: selectedSessionId,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("[DanteChat] Edge function error:", res.status, errText);
        if (res.status === 403 && errText.includes("dante_offline")) {
          let offlineMessage = "O Dante está offline no momento.";
          try {
            const offline = JSON.parse(errText) as { message?: unknown };
            if (typeof offline.message === "string" && offline.message.trim()) offlineMessage = offline.message;
          } catch {
            // Mantém o aviso padrão se a resposta não trouxer JSON válido.
          }
          setPowerState((previous) => ({ ...previous, enabled: false, message: offlineMessage }));
          setMessages((prev) => prev.filter((message) => message.id !== userMsg.id));
          setInput(userMsg.content);
          return;
        }
        let friendly: string;
        if (res.status === 401) {
          friendly =
            errText.includes("inválida") || errText.includes("invalid")
              ? "[D-097] Alguém aí? Acho que você precisa logar de novo 🔍"
              : "[D-096] Quem é você? Faça login por favor 🤨";
        } else if (res.status === 404) {
          friendly =
            "[D-098] Eu existo (eu acho) e você? Será que existe? Não te encontrei aqui nos registros 🗃️";
        } else if (res.status === 429) {
          friendly =
            "[D-E-S-C-A-N-Ç-O] Cansei, vou dormir um pouco, volto algum dia 😴 ou não. Isso não é um erro, é saúde 😉";
        } else if (res.status === 504) {
          friendly =
            "[D-101] Ops, tô devagar, vou tomar um cafezinho virtual, tente de novo em 1 minuto ☕";
        } else if (res.status === 502) {
          if (errText.includes("Limite de uso")) {
            friendly =
              "[D-103] Sei que sou incrível, mas sou um só. Tô recebendo uma chuva de mensagem agora, tente já já 🕖";
          } else if (errText.includes("Resposta vazia")) {
            friendly = "[D-105] Acho que desaprendi a escrever 😅 tenta de novo.";
          } else if (errText.includes("Falha ao conectar")) {
            friendly = "[D-102] Acho que a mensagem se perdeu no caminho, pode tentar de novo? 📩";
          } else {
            friendly = "[D-104] Erro desconhecido... Será que tô vivo? 😵";
          }
        } else if (res.status === 500 && errText.includes("GEMINI_API_KEY")) {
          friendly = "[D-201] Me perdi 😁 por favor, pode avisar ao meu criador 🥹";
        } else {
          friendly = "[D-500] Minha casa tá uma bagunça, vou limpar, tente de novo em 5 minutos 🧹";
        }
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== userMsg.id),
          { id: `err-${Date.now()}`, role: "assistant", content: friendly },
        ]);
        return;
      }

      const data = await res.json();

      if (data.blocked && data.blocked_until && !data.reply?.includes("[DOAÇÃO]")) {
        setDanteBlock({
          until: data.blocked_until,
          reason:
            data.reason === "violation" || data.block_reason === "violation"
              ? "violation"
              : "tired",
        });
        setBlockNow(Date.now());
        if (data.credits === undefined) {
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== userMsg.id),
            { id: `blocked-${Date.now()}`, role: "assistant", content: data.reply },
          ]);
          return;
        }
      }

      if (data.error === "monthly_limit" || data.error === "no_credits") {
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        if (typeof data.credits === "number") setCredits(data.credits);
        if (data.error === "no_credits") setCredits(0);
        await refreshProfile();
        return;
      }

      if (data.error) {
        console.error("[DanteChat] API error:", data.error);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== userMsg.id),
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: "[D-201] Fui pego no flagra, revisa essa mensagem aí 😅",
          },
        ]);
        return;
      }

      const aiMsg: UIMessage = {
        id: typeof data.assistant_message_id === "string" ? data.assistant_message_id : `ai-${Date.now()}`,
        role: "assistant",
        content: data.reply,
      };
      setMessages((prev) => [...prev, aiMsg]);
      void maybeShowChatAd(aiMsg.id);

      if (typeof data.sarcasm_score === "number" && !Number.isNaN(data.sarcasm_score)) {
        setSarcasmScore(Math.max(0, Math.min(100, Math.round(data.sarcasm_score))));
      } else {
        setSarcasmScore(0);
      }

      if (typeof data.credits === "number") {
        setCredits(data.credits);
        await campaignCredits.refetch();
        await refreshProfile();
      }
    } catch (error) {
      console.error("[DanteChat] Connection error:", error);
      const errMsg = error instanceof Error ? error.message : String(error);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== userMsg.id),
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "[D-NET] Nossa conexão caiu, verifique sua internet 🛜",
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleButtonClick = () => {
    if (user) {
      setShowSessions(true);
      setOpen(true);
    } else {
      setShowLoginPrompt(true);
    }
  };

  const creditsLabel = isAdmin
    ? "Ilimitado (Admin)"
    : `${credits} Crédito${credits === 1 ? "" : "s"}`;

  return (
    <>
      {!open && (
        <button
          onClick={handleButtonClick}
          className="group fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-xl transition-transform hover:scale-110 active:scale-95"
          aria-label="Conversar com o Dante"
        >
          <span className="absolute inset-0 rounded-full dante-avatar-ring" />
          <img
            src={danteAvatar}
            alt="Dante"
            className="relative z-10 h-[calc(100%-6px)] w-[calc(100%-6px)] rounded-full object-cover"
          />
          <span className="dante-wreath" aria-hidden="true">
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-berry" />
            <span className="dante-wreath-bow" />
          </span>
        </button>
      )}

      {showLoginPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setShowLoginPrompt(false)}
          />
          <div className="relative z-10 w-full max-w-sm card bg-ink-800/95 p-6 animate-scale-in text-center">
            <img
              src={danteAvatar}
              alt="Dante"
              className="mx-auto mb-4 h-16 w-16 rounded-full object-cover flex-shrink-0"
            />
            <h3 className="mb-2 font-display text-xl font-semibold text-grape-50">
              Converse com o Dante
            </h3>
            <p className="mb-6 text-sm text-grape-200/70">
              O Dante está esperando para conversar com você! Faça login ou crie uma conta para
              começar.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  setShowLoginPrompt(false);
                  navigateTo({ name: "login" });
                }}
                className="btn-primary w-full"
              >
                <LogIn size={18} /> Fazer Login
              </button>
              <button
                onClick={() => {
                  setShowLoginPrompt(false);
                  navigateTo({ name: "signup" });
                }}
                className="btn-ghost w-full"
              >
                <UserPlus size={18} /> Criar Conta
              </button>
              <button
                onClick={() => setShowLoginPrompt(false)}
                className="text-sm text-grape-200/50 hover:text-grape-200"
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end p-0 sm:p-6 sm:items-end">
          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm sm:hidden"
            onClick={() => setOpen(false)}
          />
          <div className="dante-chat-window relative z-10 flex h-[100dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-ink-900/95 shadow-2xl animate-slide-up sm:h-[min(760px,calc(100dvh-48px))] sm:rounded-2xl">
            {showSessions && <ChatSessionsDrawer
              sessions={sessions} limit={sessionLimit} loading={sessionsLoading} error={sessionsError}
              selectedId={selectedSessionId} pendingIds={pendingSessionIds} hasLegacy={hasLegacy}
              canClose={!!selectedSessionId || legacySelected}
              onClose={() => { if (selectedSessionId || legacySelected) setShowSessions(false); else setOpen(false); }}
              onRetry={() => void loadSessions()} onSelect={selectSession} onChanged={sessionsChanged}
            />}
            {showProfile && (
              <DanteProfileModal
                onClose={() => setShowProfile(false)}
                onCoffeeDonated={handleCoffeeDonated}
              />
            )}
            <DanteReportDialog target={reportTarget} onClose={() => { setReportTarget(null); void loadSessions(); }} />
            <DanteModerationWarnings />
            {/* Header */}
            <div className="dante-chat-bar flex items-center justify-between border-b border-white/10 bg-ink-800/80 px-4 py-3">
              <Button variant="ghost" size="icon" aria-label="Abrir sessões" title="Sessões de conversa" disabled={loading} onClick={() => { setShowSessions(true); void loadSessions(); }}><Menu /></Button>
              <button
                type="button"
                onClick={() => { if (sessionWritable && !loading) setShowProfile(true); else toast("Abra uma sessão ativa para visitar o perfil e doar café.", "info"); }}
                className="flex items-center gap-3 text-left"
                aria-label="Abrir perfil do Dante"
              >
                <img
                  src={danteAvatar}
                  alt="Dante"
                  className="h-10 w-10 rounded-full object-cover flex-shrink-0"
                />
                <div>
                  <h3 className="flex items-center gap-2 font-dante text-lg font-semibold text-grape-50">
                    Dante
                    <span
                      title="Dante 3.5"
                      className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-200"
                    >
                      <Zap size={11} className="text-fuchsia-300" /> 3.5
                    </span>
                  </h3>
                  <p className="flex items-center gap-1 text-xs text-grape-200/60">
                    <Coins size={12} className="text-gold-400" />
                    {creditsLabel}
                  </p>
                </div>
              </button>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-grape-200/70 hover:bg-white/10 hover:text-grape-50"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex min-h-10 items-center gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
              {(selectedSession?.is_archived || legacySelected) && <Archive size={14} className="shrink-0" />}
              <span className="min-w-0 flex-1 truncate">{legacySelected ? "Conversa anterior" : selectedSession?.title ?? "Suas conversas"}</span>
              {(selectedSession?.is_archived || legacySelected) && <span className="shrink-0">Só leitura</span>}
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-cover bg-center"
              style={wallpaper ? { backgroundImage: `url(${wallpaper})` } : undefined}
            >
              {historyLoading && <div className="flex justify-center py-3" role="status" aria-label="Carregando conversa"><LoaderCircle className="animate-spin text-muted-foreground" /></div>}
              {historyError && <div className="text-center"><p role="alert" className="text-sm text-destructive">{historyError}</p><Button variant="ghost" onClick={() => void loadHistory()}>Tentar novamente</Button></div>}
              {hasOlder && !historyLoading && <div className="text-center"><Button variant="ghost" size="sm" onClick={() => setHistoryLimit((value) => value + 100)}>Mensagens anteriores</Button></div>}
              {danteBlock && (
                <div
                  className={`mb-2 flex flex-col items-center rounded-2xl border px-4 py-5 text-center ${danteBlock.reason === "tired" ? "border-gold-400/20 bg-gold-400/5" : "border-rose-400/20 bg-rose-500/10"}`}
                >
                  {danteBlock.reason === "tired" ? (
                    <Coffee size={22} className="mb-2 text-gold-400" />
                  ) : (
                    <Clock size={22} className="mb-2 text-rose-300" />
                  )}
                  <p className="text-sm font-semibold text-grape-50">
                    {danteBlock.reason === "tired"
                      ? "Dante tirou uma folga"
                      : "Conversa temporariamente suspensa"}
                  </p>
                  <p className="mt-1 text-xs text-grape-200/70">
                    {danteBlock.reason === "tired"
                      ? "Ele foi esfriar os circuitos e olhar para o teto. A cafeteira continua aberta no perfil."
                      : "O Dante exigiu respeito. Você ainda pode visitar o perfil e doar um café."}
                  </p>
                  <p className="mt-3 font-dante text-2xl font-semibold text-grape-50" role="timer">
                    {formatBlockCountdown(danteBlock.until, blockNow)}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-grape-200/50">
                    para liberar a conversa
                  </p>
                </div>
              )}
              {activeBreak && (
                <div className="mb-2 flex flex-col items-center rounded-2xl border border-white/10 bg-ink-700/50 px-4 py-5 text-center">
                  <Moon size={22} className="mb-2 text-grape-300" />
                  <p className="text-sm text-grape-200/80">{activeBreak.message}</p>
                </div>
              )}
              {powerOff && (
                <div className="mb-2 flex flex-col items-center rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-5 text-center">
                  {powerState.image_url ? (
                    <img
                      src={powerState.image_url}
                      alt="Dante indisponível"
                      className={`mb-3 w-full max-w-[320px] rounded-xl object-cover ${powerState.image_ratio === "1:1" ? "aspect-square" : "aspect-[4/5]"}`}
                    />
                  ) : (
                    <Power size={22} className="mb-2 text-rose-300" />
                  )}
                  {powerState.message ? (
                    <ReactMarkdown
                      components={{
                        p: ({ node, ...props }) => (
                          <p className="m-0 text-sm text-rose-100/90" {...props} />
                        ),
                      }}
                    >
                      {powerState.message}
                    </ReactMarkdown>
                  ) : (
                    <p className="text-sm text-rose-100/90">O Dante está offline no momento.</p>
                  )}
                </div>
              )}

              {messages.length === 0 && !loading && !historyLoading && !historyError && !activeBreak && !danteBlock && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <img
                    src={danteAvatar}
                    alt="Dante"
                    className="mb-3 h-14 w-14 mx-auto rounded-full object-cover flex-shrink-0"
                  />
                  <p className="text-sm text-grape-200/60">
                    Dante
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                if (msg.receipt) {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <CoffeeReceiptCard receipt={msg.receipt} />
                    </div>
                  );
                }
                if (msg.role === "system") {
                  return (
                    <div key={msg.id} className="flex justify-center" role="status">
                      <div className="flex max-w-[92%] items-start gap-2 rounded-xl border border-gold-400/20 bg-gold-400/5 px-3 py-2 text-xs text-gold-400">
                        <Coffee size={15} className="mt-0.5 flex-shrink-0" />
                        <span>{msg.content}</span>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={`w-${msg.id}`}>
                    <div
                      className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.role === "assistant" && (
                        <img
                          src={danteAvatar}
                          alt="Dante"
                          className="h-8 w-8 rounded-full object-cover flex-shrink-0"
                        />
                      )}
                      <div
                        className={`max-w-[75%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-gradient-to-r from-grape-500 to-rose-500 text-white"
                            : "dante-chat-bubble dante-bubble-border bg-ink-700/60 text-grape-50"
                        }`}
                      >
                        {msg.role === "assistant" ? (
                          <>
                            <ReactMarkdown
                              components={{
                                p: ({ node, ...props }) => (
                                  <p className="mb-2 last:mb-0 whitespace-pre-wrap" {...props} />
                                ),
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>

                            <div className="mt-1.5 flex justify-end">
                              {isAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(msg.id, msg.content)}
                                  title="Copiar mensagem do Dante (Admin)"
                                  className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-grape-300/60 hover:bg-ink-600/40 hover:text-grape-100 transition-colors"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      <span className="text-emerald-400 font-medium">Copiado!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>Copiar</span>
                                    </>
                                  )}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openReportDialog(msg)}
                                  title="Denunciar resposta do Dante"
                                  aria-label="Denunciar resposta do Dante"
                                  className="rounded-md p-1 text-grape-300/45 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                                >
                                  <Flag className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          msg.content
                        )}
                      </div>
                    </div>
                    {chatInserts[msg.id] && (
                      <div className="my-3 w-full">
                        <p className="mb-1 text-center">
                          <span className="inline-block rounded-full bg-background/80 px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-foreground/80 shadow-sm backdrop-blur-sm">
                            Publicidade
                          </span>
                        </p>
                        <EmbedFrame html={chatInserts[msg.id].codigo_html_mobile} />
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex gap-2.5 justify-start">
                  <img
                    src={danteAvatar}
                    alt="Dante"
                    className="h-8 w-8 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="dante-bubble-border flex flex-col gap-1 rounded-2xl bg-ink-700/60 px-4 py-2.5">
                    <div className="flex items-center">
                      <span className="text-sm text-grape-200/60">Dante está pensando</span>
                      <span className="ml-1 flex gap-0.5">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-grape-300 [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-grape-300 [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-grape-300 [animation-delay:300ms]" />
                      </span>
                    </div>
                    {sarcasmScore !== null && <Sarcasmometer score={sarcasmScore} />}
                  </div>
                </div>
              )}

              {!loading &&
                sarcasmScore !== null &&
                messages.length > 0 &&
                messages[messages.length - 1]?.role === "assistant" && (
                  <div className="flex gap-2.5 justify-start">
                    <div className="w-8 flex-shrink-0" />
                    <div className="max-w-[75%] flex-1">
                      <Sarcasmometer score={sarcasmScore} />
                    </div>
                  </div>
                )}
            </div>

            {/* Input */}
            <div className="dante-chat-bar border-t border-white/10 bg-ink-800/80 p-3">
              {!sessionWritable ? (
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{legacySelected ? "Conversa anterior · somente leitura" : "Sessão arquivada"}</span>
                  {selectedSession?.is_archived && <Button variant="outline" size="sm" disabled={loading} onClick={async () => {
                    try { await mutateChatSession('unarchive', selectedSession.id); await sessionsChanged(); }
                    catch (error) { toast(error instanceof Error ? error.message : "Não foi possível reativar.", "error"); }
                  }}><ArchiveRestore />Reativar</Button>}
                </div>
              ) : <>
              {activeBreak && (
                <div className="mb-2 flex items-start gap-2 rounded-xl border border-white/10 bg-ink-700/50 px-3 py-2 text-xs text-grape-200/70">
                  <Moon size={14} className="mt-0.5 flex-shrink-0" />
                  <span>{activeBreak.message}</span>
                </div>
              )}
              {powerOff && (
                <div className="mb-2 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200/80">
                  <Power size={14} className="mt-0.5 flex-shrink-0" />
                  <span>
                    {powerState.message
                      ? powerState.message
                          .replace(/\*\*(.+?)\*\*/g, "$1")
                          .replace(/\[(.+?)\]\((.+?)\)/g, "$1")
                      : "O Dante está offline no momento."}
                  </span>
                </div>
              )}
              {danteBlock && (
                <div className="mb-2 flex items-start gap-2 rounded-xl border border-gold-400/20 bg-gold-400/5 px-3 py-2 text-xs text-grape-200/70">
                  <Clock size={14} className="mt-0.5 flex-shrink-0 text-gold-400" />
                  <span>
                    {danteBlock.reason === "tired"
                      ? "Descanso espontâneo do Dante"
                      : "Suspensão por violação"}{" "}
                    · libera em {formatBlockCountdown(danteBlock.until, blockNow)}. O perfil e as
                    doações continuam abertos.
                  </span>
                </div>
              )}
              {bonus.total > 0 && <div role="status" className="mb-3 rounded-xl border border-gold-400/20 bg-gold-400/10 p-3 text-sm text-grape-100">🎁 {bonus.total} créditos temporários · usados primeiro<br /><span className="text-xs text-grape-200/70">Próximo vencimento: {new Date(bonus.nextExpiry!).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} (Brasília)</span></div>}
              {campaignCredits.isError && <p role="alert" className="mb-2 text-xs text-grape-200/70">Não foi possível consultar seu bônus. Tente reabrir o chat.</p>}
              {quotaExhaustion && (
                <div className="mb-3 rounded-xl border border-gold-400/25 bg-gold-400/5 p-3" role="status">
                  <p className="text-sm font-semibold text-grape-50">
                    {quotaExhaustion === "monthly" ? "Teto mensal atingido" : "Cota de hoje esgotada"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-grape-200/70">
                    {quotaExhaustion === "monthly"
                      ? `Você usou ${quota.monthlyUsed}/${quota.monthlyLimit} mensagens do ciclo. Renova em ${quotaRenewalLabel}.`
                      : `Você usou seus ${quota.dailyLimit} créditos de hoje. Eles renovam à meia-noite.`}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => { setOpen(false); navigateTo({ name: "planos" }); }}>
                      <Rocket /> Fazer upgrade
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { setOpen(false); navigateTo({ name: "loja" }); }}>
                      <Coins /> Comprar créditos
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    const isTouch =
                      typeof window !== "undefined" &&
                      window.matchMedia("(pointer: coarse)").matches;
                    if (e.key === "Enter" && !e.shiftKey && !isTouch) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  disabled={loading || historyLoading || !!historyError || !!activeBreak || powerOff || !!danteBlock || !!quotaExhaustion}
                  placeholder={
                    quotaExhaustion
                      ? "Limite atingido · faça upgrade ou compre créditos..."
                      : danteBlock
                      ? `Conversa liberada em ${formatBlockCountdown(danteBlock.until, blockNow)}...`
                      : activeBreak || powerOff
                        ? "Dante indisponível no momento..."
                        : "Escreva sua mensagem..."
                  }
                  rows={1}
                  className={`dante-chat-input flex-1 resize-none rounded-2xl border border-white/10 bg-ink-700/60 px-4 py-2.5 text-sm text-grape-50 placeholder:text-grape-200/40 outline-none transition ${activeBreak || powerOff || danteBlock || quotaExhaustion ? "cursor-not-allowed opacity-50" : ""}`}
                  style={{ maxHeight: "120px" }}
                />
                <button
                  onClick={sendMessage}
                  disabled={loading || historyLoading || !!historyError || !input.trim() || !!activeBreak || powerOff || !!danteBlock || !!quotaExhaustion}
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-50"
                  style={{ background: DANTE_GRADIENT }}
                  aria-label="Enviar"
                >
                  <Rocket size={18} />
                </button>
              </div>
              </>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
