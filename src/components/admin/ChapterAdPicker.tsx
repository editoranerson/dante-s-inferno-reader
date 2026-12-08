import { useEffect, useState, type RefObject } from 'react';
import { CHAPTER_AD_PLACEMENTS, fetchActiveBanners, type AdPlacement } from '@/lib/showcase';

const PLACEMENT_LABEL: Record<AdPlacement, string> = {
  home: 'Home',
  html: 'Chat',
  infeed: 'In-feed',
};

type AdOption = { tag: string; placement: AdPlacement };

/** Insere [ANUNCIO:tag1,tag2] na posição do cursor do textarea. */
export function ChapterAdPicker({
  textareaRef,
  value,
  onChange,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<AdOption[]>([]);
  const [sel, setSel] = useState<AdOption[]>([]);

  useEffect(() => {
    if (!open) return;
    fetchActiveBanners(true).then((rows) => {
      const seen = new Set<string>();
      const list: AdOption[] = [];
      rows
        .filter((b) => CHAPTER_AD_PLACEMENTS.includes(b.placement))
        .forEach((b) => {
          const key = `${b.placement}:${b.nome_interno}`;
          if (seen.has(key)) return;
          seen.add(key);
          list.push({ tag: b.nome_interno, placement: b.placement });
        });
      setOptions(list);
    });
  }, [open]);

  const insert = () => {
    if (sel.length === 0) return;
    const el = textareaRef.current;
    const pos = el ? el.selectionStart : value.length;
    const marker = `\n\n[ANUNCIO:${sel.map((s) => s.tag).join(',')}]\n\n`;
    onChange(value.slice(0, pos) + marker + value.slice(pos));
    setSel([]);
    setOpen(false);
  };

  const toggle = (opt: AdOption) =>
    setSel((prev) =>
      prev.some((p) => p.tag === opt.tag && p.placement === opt.placement)
        ? prev.filter((p) => !(p.tag === opt.tag && p.placement === opt.placement))
        : [...prev, opt],
    );

  return (
    <div className="mb-2">
      <button type="button" className="btn-ghost text-xs" onClick={() => setOpen((o) => !o)}>
        + Inserir bloco de anúncio
      </button>
      {open && (
        <div className="mt-2 rounded-xl border border-white/10 p-3">
          <p className="mb-2 text-xs text-grape-200/70">
            Escolha os anúncios deste bloco (o bloco entra onde o cursor está):
          </p>
          {options.length === 0 ? (
            <p className="text-sm text-grape-200/60">
              Nenhum banner cadastrado. Cadastre em Perfil → Anúncios (aba Chat Dante e Chatstory ou
              In-feed).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {options.map((opt) => {
                const on = sel.some((p) => p.tag === opt.tag && p.placement === opt.placement);
                return (
                  <button
                    key={`${opt.placement}:${opt.tag}`}
                    type="button"
                    onClick={() => toggle(opt)}
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      on ? 'bg-white/15 text-grape-50' : 'border border-white/10 text-grape-200/70'
                    }`}
                  >
                    {opt.tag}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${
                        opt.placement === 'infeed'
                          ? 'bg-rose-500/20 text-rose-200'
                          : 'bg-sky-500/20 text-sky-200'
                      }`}
                    >
                      {PLACEMENT_LABEL[opt.placement]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <button type="button" onClick={insert} disabled={sel.length === 0} className="btn-primary mt-3 text-xs">
            Inserir
          </button>
        </div>
      )}
    </div>
  );
}
