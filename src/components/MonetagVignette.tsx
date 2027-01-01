import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from '@/lib/router';
import { getConsent } from '@/lib/consent';
import { resolveUserPlan } from '@/lib/showcase';
import { supabase } from '@/lib/supabase';
import { vignetteAllowed } from '@/lib/visitRewards';

// The provider runs in an isolated document: navigation/closing destroys its timers
// and injected content, so nothing survives onto checkout, login or chat surfaces.
const markup = `<!doctype html><html><head><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><script>(function(s){s.dataset.zone='12615073',s.src='https://n6wxm.com/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))<\/script></body></html>`;
export function MonetagVignette() {
  const { route } = useRouter();
  const { profile, isAdmin, loading, user, profileLoaded } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [consent, setConsentValue] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const sync = () => setConsentValue(getConsent()); sync();
    window.addEventListener('uqd-consent-change', sync);
    window.addEventListener('storage', sync);
    void supabase.from('monetag_settings').select('enabled').eq('id', true).maybeSingle().then(({ data }) => setEnabled(Boolean(data?.enabled)));
    return () => { window.removeEventListener('uqd-consent-change', sync); window.removeEventListener('storage', sync); };
  }, []);
  const allowed = !loading && (!user || (profileLoaded && !!profile)) && enabled && !closed && vignetteAllowed(route.name, resolveUserPlan(profile), isAdmin, consent);
  if (!allowed) return null;
  return <aside aria-label="Publicidade Monetag" className="fixed bottom-24 right-3 z-40 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/10 bg-ink-950 shadow-2xl">
    <div className="flex items-center justify-between px-3 py-2 text-xs text-grape-200/70"><span>Publicidade</span><button onClick={() => setClosed(true)} aria-label="Fechar publicidade" className="rounded-lg px-2 py-1 hover:bg-white/10">Fechar ×</button></div>
    <iframe key={route.name} title="Vignette Banner Monetag" srcDoc={markup} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" className="block h-[300px] w-full border-0" />
  </aside>;
}
